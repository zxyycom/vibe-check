import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { devNull } from "node:os";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { isRecord } from "../../../value-guards.ts";

/** Isolate both Git setup writes and Check reads from the caller's Git repository, index and ignores. */
export function gitFixtureEnvironment(root: string): NodeJS.ProcessEnv {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))
  );
  return {
    ...inherited,
    GIT_CEILING_DIRECTORIES: dirname(root),
    GIT_CONFIG_GLOBAL: devNull,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "core.excludesFile",
    GIT_CONFIG_VALUE_0: devNull,
    GIT_LITERAL_PATHSPECS: "1"
  };
}

/** The child reports its two related observations; keep mutable Git state out of runner and siblings. */
export function readGitFixturePair(entry: URL, root: string, argument: string) {
  const output = execFileSync(process.execPath, [fileURLToPath(entry), root, argument], {
    cwd: root,
    encoding: "utf8",
    env: gitFixtureEnvironment(root)
  });
  const pair: unknown = JSON.parse(output);
  assert.ok(Array.isArray(pair) && pair.length === 2);
  const observations: readonly unknown[] = pair;
  const [first, second] = observations;
  assert.ok(isRecord(first) && isRecord(second));
  return [first, second] as const;
}
