import { extname } from "node:path";
import {
  collectProjectFiles,
  defineContextCallback,
  type markdownLinkValidation,
  type ProjectFileSelection,
  type ResolvedMarkdownLinkValidationOptions
} from "@zxyycom/vibe-check";

import { processFailureFromResult, runProcessSync } from "../../../process-execution/execution.ts";
import { errorMessage } from "../../../error-message.ts";

type LinkCheck = ReturnType<typeof markdownLinkValidation>;

/** Only an admitted Markdown Link Check needs its current worktree and Git inventory. */
export function withRepositoryMarkdownLinkFiles(check: LinkCheck): LinkCheck {
  return {
    ...check,
    prepare: defineContextCallback("check.prepare", {
      contextNeeds: ["project"],
      callback: (options: ResolvedMarkdownLinkValidationOptions, { project }) => {
        try {
          const files = repositoryMarkdownLinkFiles(project.root, options.files);
          return { status: "success", preparedOptions: { ...options, files } } as const;
        } catch (cause) {
          const code = "repository-markdown-source-unavailable";
          return {
            status: "failure",
            action: "block",
            reason: { code },
            messages: [{ code, level: "error", message: errorMessage(cause) }]
          } as const;
        }
      }
    })
  };
}

/** Retains the previous disk selection, including ignored sources, and adds Git-maintained Markdown. */
export function repositoryMarkdownLinkFiles(
  projectRoot: string,
  retainedSelection: ProjectFileSelection
): ProjectFileSelection {
  const retained = collectProjectFiles({ projectRoot, selection: retainedSelection });
  const gitPaths = gitMarkdownPaths(projectRoot);
  // The index can still name deleted files, symlinks or files below a replaced directory.
  // Apply the package's ordinary, non-symlink disk selection to the exact Git names.
  const current = collectProjectFiles({
    projectRoot,
    selection: { patterns: gitPaths.map(exactPattern), useDefaultExcludes: false }
  });
  return {
    patterns: [...new Set([...retained, ...current])].sort().map(exactPattern),
    useDefaultExcludes: false
  };
}

function gitMarkdownPaths(projectRoot: string): readonly string[] {
  const result = runProcessSync({
    command: "git",
    cwd: projectRoot,
    args: ["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--"]
  });
  const failure = processFailureFromResult(result);
  // ls-files may report an unreadable untracked directory on stderr yet exit zero.
  if (failure !== null || result.stderr !== "") {
    throw new Error(
      `Could not enumerate Markdown sources with git ls-files in ${projectRoot}: ${result.stderr.trim() || failure?.message}`,
      { cause: failure }
    );
  }
  return result.stdout.split("\0").filter((path) => {
    const suffix = extname(path).toLowerCase();
    return suffix === ".md" || suffix === ".markdown";
  });
}

function exactPattern(path: string): string {
  // An escaped static directory base is not unescaped consistently by fast-glob. Make each
  // metacharacter-bearing segment a one-alternative extglob, with every operator literal.
  return path
    .split("/")
    .map((part) => {
      const escaped = part.replace(/[\\()[\]{}|*?!+@"^$,]/gu, "\\$&");
      return escaped === part ? part : `@(${escaped})`;
    })
    .join("/");
}
