import { extname } from "node:path";

import {
  collectProjectFiles,
  defineContextCallback,
  markdownLinkValidation,
  type MarkdownLinkValidationOptions,
  type ProjectFileSelection,
  type ResolvedMarkdownLinkValidationOptions
} from "@zxyycom/vibe-check";

import { processFailed, runProcessSync } from "../../../process-execution/execution.ts";
import { exactFilePattern } from "./exact-file-pattern.ts";

/** Acquire the Git inventory only after the repository's Markdown Link Check is admitted. */
export function createRepositoryMarkdownLinkCheck(options: MarkdownLinkValidationOptions) {
  return {
    ...markdownLinkValidation({ ...options, displayName: "Repository scan: Markdown links" }),
    prepare: defineContextCallback("check.prepare", {
      contextNeeds: ["project"],
      callback: (authored: ResolvedMarkdownLinkValidationOptions, { project }) =>
        prepareMarkdownLinkSources(project.root, authored)
    })
  };
}

function prepareMarkdownLinkSources(
  projectRoot: string,
  options: ResolvedMarkdownLinkValidationOptions
) {
  try {
    const git = runProcessSync({
      command: "git",
      cwd: projectRoot,
      args: ["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--"]
    });
    if (processFailed(git)) {
      return sourceUnavailable(
        git.status === null
          ? "Could not run git ls-files; check Git availability and worktree access."
          : `git ls-files exited with status ${git.status}; check worktree access.`
      );
    }
    // Git may warn about an unreadable directory but still exit zero with an incomplete inventory.
    if (git.stderr !== "")
      return sourceUnavailable(
        "git ls-files reported a diagnostic; verify the worktree inventory before retrying."
      );
    const gitMarkdownPaths = git.stdout.split("\0").filter((path) => {
      const suffix = extname(path).toLowerCase();
      return suffix === ".md" || suffix === ".markdown";
    });
    const files = repositoryMarkdownLinkFiles(projectRoot, options.files, gitMarkdownPaths);
    return { status: "success", preparedOptions: { ...options, files } } as const;
  } catch {
    return sourceUnavailable(
      "Could not read the repository Markdown sources; verify the worktree and its directory permissions."
    );
  }
}

function sourceUnavailable(message: string) {
  const code = "repository-markdown-source-unavailable";
  return {
    status: "failure",
    action: "block",
    reason: { code },
    messages: [{ code, level: "error", message }]
  } as const;
}

function repositoryMarkdownLinkFiles(
  projectRoot: string,
  documentSelection: ProjectFileSelection,
  gitPaths: readonly string[]
): ProjectFileSelection {
  const documents = collectProjectFiles({ projectRoot, selection: documentSelection });
  // The index may still name deleted files, symlinks or files below a replaced directory.
  const worktreeMarkdown = collectProjectFiles({
    projectRoot,
    selection: { patterns: gitPaths.map(exactFilePattern), useDefaultExcludes: false }
  });
  return {
    patterns: [...new Set([...documents, ...worktreeMarkdown])].sort().map(exactFilePattern),
    useDefaultExcludes: false
  };
}
