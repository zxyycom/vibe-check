import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";

import { canonicalJsonText, collectProjectFiles, defineConfig, run } from "@zxyycom/vibe-check";
import { createProjectGateDefinition } from "../definition.ts";
import { selectionFlags } from "../runtime/controls.ts";
import { defineProjectGateEntries } from "../runtime/entries.ts";
import { repositoryMarkdownLinkFiles } from "./repository-markdown-link-files.ts";
import {
  createRepositoryQualityChecks,
  createRepositoryQualityOptions
} from "./repository-quality.ts";

const quietOutputs = {
  diagnosticLogging: { enabled: false },
  machinePublication: { enabled: false },
  progressRendering: { enabled: false }
} as const;

describe("repository Markdown Link policy", () => {
  it("blocks ephemeral targets in the exact union of retained and Git-maintained sources", async () => {
    const root = mkdtempSync(join(tmpdir(), "gate-markdown-paths-"));
    try {
      execFileSync("git", ["init", "-q"], { cwd: root });
      const sources: Record<string, string> = {
        "docs/investigations/report.md": [
          "# Report",
          "[tmp](../../tmp/)",
          "[same page](#report)",
          "[stable](evidence.txt)",
          "[nested tmp](../../other/tmp/keep)",
          "[changes root](../../changes/)",
          "[nearby](../../changes/Not-Kebab/)"
        ].join("\n"),
        "docs/archive/old.md": "[deleted change](../../changes/removed-plan)",
        ".config/help.MARKDOWN": "[cache](../.cache/)",
        "changes/active-one/proposal.md": "[active](../active-one/proposal.md)",
        "other/[new].Md": "[tmp child](../tmp/keep)",
        'review/"draft"/guide.md': "[tmp](../../tmp/)",
        "review/!++()/guide.md": "[cache](../../.cache/)",
        "generated/tracked.md": "[cache entry](../.cache/keep)",
        "docs/retained.md": "[tmp](../tmp/)"
      };
      for (const [path, content] of Object.entries(sources)) put(root, path, content);
      for (const path of [
        "docs/investigations/evidence.txt",
        "tmp/keep",
        ".cache/keep",
        "other/tmp/keep",
        "changes/Not-Kebab/keep"
      ])
        put(root, path, "");
      put(
        root,
        ".gitignore",
        "generated/\nother/n.Md\ndocs/retained.md\nreview/draft/\nreview/other/\n"
      );
      put(root, "review/draft/guide.md", "[must not be selected](absent)");
      put(root, "review/other/guide.md", "[must not be selected](absent)");
      put(root, "other/n.Md", "[must not be selected](absent)");
      put(root, "deleted.md", "");
      execFileSync("git", ["add", "-f", "--", "generated/tracked.md", "deleted.md"], { cwd: root });
      rmSync(join(root, "deleted.md"));
      symlinkSync("tracked.md", join(root, "generated", "linked.md"));
      execFileSync("git", ["add", "-f", "--", "generated/linked.md"], { cwd: root });

      const options = createRepositoryQualityOptions(root);
      const check = createRepositoryQualityChecks(options).markdownLinkValidation;
      // Force literal Git pathspec handling without changing process state across an await.
      const previous = process.env.GIT_LITERAL_PATHSPECS;
      try {
        process.env.GIT_LITERAL_PATHSPECS = "1";
        const selection = repositoryMarkdownLinkFiles(root, check.options.files);
        assert.deepEqual(
          collectProjectFiles({ projectRoot: root, selection }),
          Object.keys(sources).sort()
        );
      } finally {
        if (previous === undefined) delete process.env.GIT_LITERAL_PATHSPECS;
        else process.env.GIT_LITERAL_PATHSPECS = previous;
      }
      const result = await run(defineConfig({ checks: [check] }), {
        projectRoot: root,
        outputs: quietOutputs
      });
      assert.equal(result.kind, "completed");
      if (result.kind !== "completed") return;
      assert.equal(result.aggregate, "failed");
      const outcomes = result.snapshot.checks.map(({ outcome }) => outcome);
      assert.deepEqual(
        outcomes.map(({ status }) => status),
        ["failed"]
      );
      const evidence = result.snapshot.records.map(({ data }) => [
        data.sourcePath,
        data.reason,
        data.reason === "forbidden-target-path" ? data.matchedRules : null
      ]);
      const forbidden = (sourcePath: string, ruleId: string) => [
        sourcePath,
        "forbidden-target-path",
        [{ groupId: "repository-markdown", ruleId }]
      ];
      const expected = [
        forbidden(".config/help.MARKDOWN", "cache"),
        forbidden("changes/active-one/proposal.md", "change"),
        forbidden("docs/archive/old.md", "change"),
        ["docs/archive/old.md", "missing-target", null],
        forbidden("docs/investigations/report.md", "tmp"),
        forbidden("docs/retained.md", "tmp"),
        forbidden("generated/tracked.md", "cache"),
        forbidden("other/[new].Md", "tmp"),
        forbidden('review/"draft"/guide.md', "tmp"),
        forbidden("review/!++()/guide.md", "cache")
      ];
      // Snapshot sorting is not part of the Gate policy; the complete multiset is.
      assert.deepEqual(
        evidence.map(canonicalJsonText).sort(),
        expected.map(canonicalJsonText).sort()
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("limits failed Git enumeration to a selected Markdown Link Check", async () => {
    const root = mkdtempSync(join(tmpdir(), "gate-markdown-no-git-"));
    try {
      put(root, "README.md", "# Existing input\n");
      const { markdownLint, markdownLinkValidation } = createRepositoryQualityChecks(
        createRepositoryQualityOptions(root)
      );
      const definition = createProjectGateDefinition(
        defineProjectGateEntries([
          { check: markdownLint, presets: ["lint", "quality"], fast: false },
          { check: markdownLinkValidation, presets: ["quality"], fast: false }
        ])
      );
      for (const preset of ["lint", "quality"] as const) {
        const result = await run(definition, {
          projectRoot: root,
          outputs: quietOutputs,
          flags: selectionFlags({ kind: "focused", presets: [preset] })
        });
        assert.equal(result.kind, "completed");
        if (result.kind !== "completed") continue;
        assert.equal(
          result.snapshot.checks.find(({ checkId }) => checkId === markdownLint.checkId)?.outcome
            .status,
          "passed"
        );
        const outcome = result.snapshot.checks.find(
          ({ checkId }) => checkId === markdownLinkValidation.checkId
        )?.outcome;
        if (preset === "lint") {
          assert.equal(result.aggregate, "passed");
          assert.equal(outcome?.status, "not-applicable");
        } else {
          assert.notEqual(result.aggregate, "passed");
          assert.ok(outcome?.status === "unavailable");
          assert.equal(outcome.reason.code, "repository-markdown-source-unavailable");
        }
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

function put(root: string, path: string, content: string): void {
  const absolutePath = join(root, path);
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, content);
}
