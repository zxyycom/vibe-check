import assert from "node:assert/strict";
import { isAbsolute } from "node:path";

const [mode, cacheDirectory] = process.argv.slice(2);
if (
  (mode !== "installed" && mode !== "throws" && mode !== "empty") ||
  cacheDirectory === undefined ||
  !isAbsolute(cacheDirectory)
) {
  throw new Error("expected <installed|throws|empty> <absolute-cache>");
}

if (mode === "installed") {
  // Bun also supplies process.versions.node, but has different package exports resolution.
  assert.equal(process.release.name, "node");
  assert.equal(process.versions.bun, undefined, "expected a real Node child");
} else {
  // Replace only the version observation in this process; keep the real lint backend.
  const bunTest: unknown = await import("bun:test");
  if (typeof bunTest !== "object" || bunTest === null || !("mock" in bunTest))
    throw new Error("expected the Bun test module");
  const { mock } = bunTest;
  if (typeof mock !== "function") throw new Error("Bun mock unavailable");
  const mockModule: unknown = Reflect.get(mock, "module");
  if (typeof mockModule !== "function") throw new Error("Bun module mock unavailable");
  Reflect.apply(mockModule, mock, [
    "markdownlint",
    () => ({
      getVersion: () => {
        if (mode === "throws") throw new Error("version unavailable");
        return "";
      }
    })
  ]);
}

const { lintMarkdownWithCache } = await import("./findings-cache.ts");
const input = {
  sourcePath: "source.md",
  sourceText: "#missing\n",
  rules: ["no-missing-space-atx"] as const,
  cache: { enabled: true, directory: cacheDirectory } as const,
  signal: new AbortController().signal
};
const first = await lintMarkdownWithCache(input);
const second = await lintMarkdownWithCache(input);
process.stdout.write(JSON.stringify({ first, second }));
