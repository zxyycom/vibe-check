import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { executeCheck, prepareCheckOptions } from "../check-execution.test-support.ts";
import { markdownLinkValidation } from "./constructor.ts";
import { parseMarkdownLinkValidationData } from "./final-data.ts";

describe("Markdown Link target path rules", () => {
  it("rejects malformed groups, source selections, patterns and messages", async () => {
    const files = { patterns: ["guide.md"] };
    const rule = { targetPattern: "^private/" };
    const group = { files, rules: { one: rule } };
    const check = markdownLinkValidation();
    for (const targetPathGroups of [
      [],
      { "": group },
      { group: { ...group, extra: true } },
      { group: { rules: group.rules } },
      { group: { ...group, files: { useDefaultExcludes: false } } },
      { group: { files, rules: {} } },
      { group: { files, rules: { "": rule } } },
      ...[
        { targetPattern: "" },
        { targetPattern: "[" },
        { targetPattern: "\\a" }, // Invalid in JavaScript Unicode mode.
        { targetPattern: /private/u },
        { ...rule, extra: true },
        { ...rule, message: "" },
        { ...rule, message: 42 }
      ].map((invalidRule) => ({ group: { files, rules: { one: invalidRule } } }))
    ]) {
      assert.throws(
        () => Reflect.apply(markdownLinkValidation, undefined, [{ targetPathGroups }]),
        TypeError
      );
      const prepared = await prepareCheckOptions<object, object>(
        check.prepare!,
        { ...check.options, targetPathGroups },
        new AbortController().signal
      );
      assert.equal(prepared.status, "failure");
      assert.equal(prepared.reason.code, "invalid-options");
    }
  });

  it("settles integrity and sorted overlapping path matches on selected occurrences", async () => {
    const root = mkdtempSync(join(tmpdir(), "markdown-path-rules-"));
    try {
      mkdirSync(join(root, "docs"));
      mkdirSync(join(root, "private"));
      writeFileSync(join(root, "private", "ok.png"), "");
      writeFileSync(
        join(root, "docs", "guide.md"),
        [
          "![existing][asset]",
          "[missing](../private/absent.png)",
          "",
          "[asset]: .././private/%6Fk.png?hide=query"
        ].join("\n")
      );
      writeFileSync(join(root, "docs", "unmatched.md"), "[ok](../private/ok.png)");
      writeFileSync(join(root, "docs", "note.generated.md"), "[ok](../private/ok.png)");
      writeFileSync(join(root, "unselected.md"), "[missing](private/absent.png)");
      const files = { patterns: ["docs/guide.md", "docs/note.generated.md", "unselected.md"] };
      const calls: object[] = [];
      const group = {
        files,
        rules: {
          secondary: { targetPattern: "^private/", message: "second suggestion" },
          first: {
            targetPattern: "^private/(?:ok|absent)\\.png$",
            message: (context: object) => {
              calls.push(context);
              return "first suggestion";
            }
          }
        }
      };
      const check = markdownLinkValidation({
        files: { patterns: ["docs/*.md"], useDefaultExcludes: false },
        findingPolicy: "blocking",
        limits: { maxOccurrences: 4, maxTargetReads: 4 },
        targetPathGroups: {
          a: {
            files,
            rules: { advice: { targetPattern: "^private/", message: "last suggestion" } }
          },
          Z: group,
          none: { files, rules: { upper: { targetPattern: "^PRIVATE/" } } }
        }
      });
      // Changes by the author after construction must not affect selection, match or callback.
      files.patterns.length = 0;
      group.rules.first.message = () => "changed";
      group.rules.secondary.targetPattern = "never";
      const { records, result } = await executeCheck(check.execute, check.options, root);
      assert.equal(result.status, "failed");
      assert.deepEqual(result.data, {
        sourceFileCount: 3,
        occurrenceCount: 4,
        targetReadCount: 4,
        findingCount: 3,
        rejectedInputCount: 0
      });
      const matchedRules = [
        { groupId: "Z", ruleId: "first" },
        { groupId: "Z", ruleId: "secondary" },
        { groupId: "a", ruleId: "advice" }
      ];
      const base = { sourcePath: "docs/guide.md" };
      const existing = {
        ...base,
        occurrenceKind: "image",
        range: { start: { line: 1, column: 1 }, end: { line: 1, column: 19 } },
        target: { kind: "project-file", path: "private/ok.png", fragment: null }
      };
      const missing = {
        ...base,
        occurrenceKind: "link",
        range: { start: { line: 2, column: 1 }, end: { line: 2, column: 33 } },
        target: { kind: "project-path", path: "private/absent.png", fragment: null }
      };
      assert.deepEqual(
        records.map(({ identity }) => identity.id),
        [
          "source:docs%2Fguide.md:occurrence:1:reason:forbidden-target-path",
          "source:docs%2Fguide.md:occurrence:2:reason:missing-target",
          "source:docs%2Fguide.md:occurrence:2:reason:forbidden-target-path"
        ]
      );
      assert.deepEqual(
        records.map(({ data }) => data),
        [
          { ...existing, reason: "forbidden-target-path", matchedRules },
          { ...missing, reason: "missing-target" },
          { ...missing, reason: "forbidden-target-path", matchedRules }
        ]
      );
      assert.deepEqual(
        calls.map((context) => ({ ...context })),
        ["private/ok.png", "private/absent.png"].map((targetPath) => ({
          ...base,
          targetPath,
          groupId: "Z",
          ruleId: "first"
        }))
      );
      assert.ok(calls.every(Object.isFrozen));
      const details = result.messages?.filter(({ code }) => code === "finding-detail") ?? [];
      assert.deepEqual(
        details.map(({ level }) => level),
        ["error", "error", "error"]
      );
      for (const index of [0, 2]) {
        assert.match(
          details.at(index)?.message ?? "",
          /first suggestion.*second suggestion.*last suggestion/su
        );
      }
      assert.equal(details.at(1)?.message, "docs/guide.md:2:1 link: missing-target.");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("checks explicit logical paths but never gives a rule remote, fragment-only or escaping targets", async () => {
    const parent = mkdtempSync(join(tmpdir(), "markdown-path-authorization-"));
    const root = join(parent, "project");
    try {
      mkdirSync(root);
      writeFileSync(join(parent, "outside.md"), "# Secret\n");
      symlinkSync(parent, join(root, "alias"), "dir");
      writeFileSync(join(root, "actual.txt"), "");
      symlinkSync("actual.txt", join(root, "logical.txt"));
      writeFileSync(
        join(root, "guide.md"),
        [
          "# Title",
          "[here](#title)",
          "[explicit](./guide.md#title)",
          "[project root](.)",
          "[internal alias](logical.txt)",
          "[query only](?view=plain)",
          "[bad anchor](#absent)",
          "[remote](https://example.test/private)",
          "[outside](../outside.md#secret)",
          "[alias](alias/outside.md#secret)"
        ].join("\n")
      );
      for (const mode of ["report", "ignore", "validate"] as const) {
        const paths: string[] = [];
        const check = markdownLinkValidation({
          files: { patterns: ["guide.md"] },
          rootExternalTargetMode: mode,
          targetPathGroups: {
            all: {
              files: { patterns: ["**/*"] },
              rules: {
                any: {
                  targetPattern: ".*",
                  message: ({ targetPath }) => {
                    paths.push(targetPath);
                    return "choose another file";
                  }
                }
              }
            }
          }
        });
        const { records, result } = await executeCheck(check.execute, check.options, root);
        assert.equal(result.status, "passed", `${mode}: ${JSON.stringify(result)}`);
        assert.deepEqual(paths, ["guide.md", "", "logical.txt"], mode);
        const reasons = records.map(({ data }) => ("reason" in data ? data.reason : undefined));
        const external =
          mode === "report" ? ["target-outside-project-root", "target-outside-project-root"] : [];
        assert.deepEqual(
          reasons,
          [...Array<string>(3).fill("forbidden-target-path"), "missing-anchor", ...external],
          mode
        );
      }
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  });

  it("falls back per matched rule and calls suggestions only for presented findings", async () => {
    const root = mkdtempSync(join(tmpdir(), "markdown-path-messages-"));
    try {
      writeFileSync(
        join(root, "guide.md"),
        Array.from({ length: 6 }, (_, i) => `[missing](absent-${i})`).join("\n")
      );
      const calls: string[] = [];
      const check = markdownLinkValidation({
        targetPathGroups: {
          team: {
            files: { patterns: ["**/*.md"] },
            rules: {
              none: { targetPattern: "^absent-" },
              invalid: { targetPattern: "^absent-", message: () => " " },
              throws: {
                targetPattern: "^absent-",
                message: ({ targetPath }) => {
                  calls.push(targetPath);
                  throw new Error("private failure");
                }
              }
            }
          }
        }
      });
      const { records, result } = await executeCheck(check.execute, check.options, root);
      assert.equal(result.status, "passed");
      assert.deepEqual(result.data, {
        sourceFileCount: 1,
        occurrenceCount: 6,
        targetReadCount: 6,
        findingCount: 12,
        rejectedInputCount: 0
      });
      const details = result.messages?.filter(({ code }) => code === "finding-detail") ?? [];
      assert.equal(details.length, 10);
      for (const { message, level } of details.filter((_, index) => index % 2 === 1)) {
        assert.equal(level, "warning");
        for (const id of ["team", "none", "invalid", "throws"])
          assert.ok(message.includes(id), message);
        assert.ok(!message.includes("private failure"));
      }
      assert.deepEqual(calls, ["absent-0", "absent-1", "absent-2", "absent-3", "absent-4"]);
      const omitted = result.messages?.find(({ code }) => code === "findings-omitted");
      assert.match(omitted?.message ?? "", /^2 additional/u);
      assert.equal(records.length, 12);
      const last = records.at(-1)?.data;
      assert.ok(last && "matchedRules" in last);
      assert.deepEqual(last.matchedRules, [
        { groupId: "team", ruleId: "invalid" },
        { groupId: "team", ruleId: "none" },
        { groupId: "team", ruleId: "throws" }
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("accepts at most two normal findings per occurrence in addition to rejected inputs", () => {
    const counts = {
      sourceFileCount: 1,
      occurrenceCount: 1,
      targetReadCount: 1,
      rejectedInputCount: 2
    };
    for (const findingCount of [2, 3, 4]) {
      const data = { ...counts, findingCount };
      assert.deepEqual(parseMarkdownLinkValidationData(data), data);
    }
    for (const findingCount of [1, 5]) {
      assert.throws(() => parseMarkdownLinkValidationData({ ...counts, findingCount }), TypeError);
    }
  });
});
