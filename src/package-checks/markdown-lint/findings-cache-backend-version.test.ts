import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const expectedFindings = [{ lineNumber: 1, range: [1, 2], rule: "no-missing-space-atx" }];

describe("Markdown lint cache backend version", () => {
  it("computes then reuses findings with the installed backend in Node", () => {
    const root = mkdtempSync(join(tmpdir(), "vibe-check-markdown-lint-version-"));
    try {
      const cacheDirectory = join(root, "node-cache");
      const observation = observeVersionCache("installed", cacheDirectory);
      assert.deepEqual(observation, {
        first: { source: "computed", findings: expectedFindings },
        second: { source: "cache", findings: expectedFindings }
      });
      assert.equal(existsSync(cacheDirectory), true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("continues fresh lint without caching when the backend version is unavailable", () => {
    const root = mkdtempSync(join(tmpdir(), "vibe-check-markdown-lint-version-"));
    try {
      for (const mode of ["throws", "empty"] as const) {
        const cacheDirectory = join(root, `version-${mode}`);
        const observation = observeVersionCache(mode, cacheDirectory);
        assert.deepEqual(observation, {
          first: { source: "uncached", findings: expectedFindings },
          second: { source: "uncached", findings: expectedFindings }
        });
        assert.equal(existsSync(cacheDirectory), false);
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

function observeVersionCache(
  mode: "installed" | "throws" | "empty",
  cacheDirectory: string
): unknown {
  const probe = fileURLToPath(
    new URL("./findings-cache-backend-version.test-support.ts", import.meta.url)
  );
  const command = mode === "installed" ? "node" : process.execPath;
  const child = spawnSync(command, [probe, mode, cacheDirectory], {
    cwd: dirname(cacheDirectory),
    // Resolve the host's Node, without inheriting package loaders or preload flags.
    env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot },
    encoding: "utf8",
    killSignal: "SIGKILL",
    timeout: 10_000
  });
  assert.equal(child.error, undefined, child.error?.message);
  assert.equal(child.status, 0, `${mode} probe: ${child.signal ?? child.status}\n${child.stderr}`);
  return JSON.parse(child.stdout);
}
