import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { assertJsonValueEqual } from "../../data-boundary/json-value-equality.test-support.ts";
import { executeCheck, prepareCheckOptions } from "../check-execution.test-support.ts";
import { markdownLinkValidation } from "./constructor.ts";

describe("Markdown Link path-policy options", () => {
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

  it("binds callbacks by group and rule while honoring replacement data", async () => {
    const root = mkdtempSync(join(tmpdir(), "markdown-replacement-policy-"));
    try {
      writeFileSync(join(root, "guide.md"), "[live](live.txt)\n");
      writeFileSync(join(root, "live.txt"), "");
      const files = { patterns: ["guide.md"] };
      const calls: string[] = [];
      const group = (name: string) => ({
        files,
        rules: {
          shared: {
            targetPattern: "^before$",
            message: () => {
              calls.push(name);
              return name + " callback";
            }
          }
        }
      });
      const check = markdownLinkValidation({ targetPathGroups: { A: group("A"), B: group("B") } });
      // The functions belong to this Check; they do not become declarative option data.
      assertJsonValueEqual(check.options.targetPathGroups?.A?.rules.shared, {
        targetPattern: "^before$"
      });
      const targetPattern = "^live[.]txt$";
      for (const overrideB of [false, true]) {
        calls.length = 0;
        const replacement = {
          ...check.options,
          targetPathGroups: {
            A: { files, rules: { shared: { targetPattern } } },
            B: {
              files,
              rules: {
                shared: { targetPattern, ...(overrideB ? { message: "replacement text" } : {}) }
              }
            }
          }
        };
        const prepared = await prepareCheckOptions(
          check.prepare!,
          replacement,
          new AbortController().signal
        );
        assert.equal(prepared.status, "success");
        const { result, records } = await executeCheck(
          check.execute,
          prepared.preparedOptions,
          root
        );
        assert.equal(result.status, "passed");
        assert.equal(records.length, 1);
        assert.deepEqual(calls, overrideB ? ["A"] : ["A", "B"]);
        const detail =
          result.messages?.find(({ code }) => code === "finding-detail")?.message ?? "";
        assert.match(
          detail,
          overrideB ? /A callback.*replacement text/su : /A callback.*B callback/su
        );
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
