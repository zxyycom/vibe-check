import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";

import { isRecord } from "../../../value-guards.ts";
import {
  gitFixtureEnvironment,
  readGitFixturePair
} from "./repository-quality-git.test-support.ts";

const observedRun = new URL("./repository-markdown-link-run.test-support.ts", import.meta.url);

describe("repository Markdown Link policy", () => {
  it("blocks ephemeral targets in the exact union of retained and Git-maintained sources", () => {
    const root = mkdtempSync(join(tmpdir(), "gate-markdown-paths-"));
    try {
      const git = (args: string[]) =>
        execFileSync("git", args, { cwd: root, env: gitFixtureEnvironment(root) });
      git(["init", "-q"]);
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
      git(["add", "-f", "--", "generated/tracked.md", "deleted.md"]);
      rmSync(join(root, "deleted.md"));
      symlinkSync("tracked.md", join(root, "generated", "linked.md"));
      git(["add", "-f", "--", "generated/linked.md"]);

      const [evidence, pathOnly] = readGitFixturePair(observedRun, root, "paths");
      assert.equal(evidence.aggregate, "failed");
      assert.ok(
        isRecord(evidence.link) && evidence.link.status === "failed" && isRecord(evidence.link.data)
      );
      assert.equal(evidence.link.data.sourceFileCount, Object.keys(sources).length);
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
      // Every selected source has a distinct observation; canonical snapshot order is immaterial.
      assert.ok(Array.isArray(evidence.records));
      assert.deepEqual(new Set(evidence.records), new Set(expected));

      // Eliminate the only broken link: the repository must still block solely on its path policy.
      assert.equal(pathOnly.aggregate, "failed");
      assert.ok(isRecord(pathOnly.link) && pathOnly.link.status === "failed");
      assert.ok(Array.isArray(pathOnly.records));
      assert.deepEqual(
        new Set(pathOnly.records),
        new Set(expected.filter(([, reason]) => reason === "forbidden-target-path"))
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("limits failed Git enumeration to a selected Markdown Link Check", () => {
    const root = mkdtempSync(join(tmpdir(), "gate-markdown-no-git-"));
    try {
      put(root, "README.md", "# Existing input\n");
      // A bad repository pointer produces a real Git diagnostic with a known private marker.
      const privateMarker = "private-unusable-git-dir";
      put(root, ".git", "gitdir: " + join(root, privateMarker) + "\n");
      const brokenGit = spawnSync("git", ["ls-files"], {
        cwd: root,
        env: gitFixtureEnvironment(root),
        encoding: "utf8"
      });
      assert.notEqual(brokenGit.status, 0);
      assert.ok(
        brokenGit.stderr.includes(privateMarker),
        "fixture must emit the disclosure canary"
      );
      const [skipped, selected] = readGitFixturePair(observedRun, root, "selection");
      assert.equal(skipped.aggregate, "passed");
      assert.equal(skipped.lintStatus, "passed");
      assert.ok(isRecord(skipped.link));
      assert.equal(skipped.link.status, "not-applicable");
      assert.equal(selected.aggregate, "failed");
      assert.equal(selected.lintStatus, "passed");
      assert.ok(isRecord(selected.link));
      assert.deepEqual(selected.link, {
        status: "unavailable",
        reason: { code: "repository-markdown-source-unavailable" }
      });
      assert.ok(Array.isArray(selected.messages));
      assert.ok(
        selected.messages.some(
          (message: unknown) =>
            isRecord(message) &&
            message.code === "repository-markdown-source-unavailable" &&
            message.level === "error"
        )
      );
      const published = JSON.stringify(selected);
      assert.ok(!published.includes(root), "Git failure disclosed the host root");
      assert.ok(!published.includes(privateMarker), "Git stderr was copied to evidence");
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
