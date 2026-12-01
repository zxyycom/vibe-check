import { defineContextCallback } from "../../package-tools/context-callback/define-context-callback.ts";
import { defineCheck, type TypedCheckWithOptions } from "../../check/check.ts";
import {
  resolvePackageCheckAuthoringInput,
  type PackageCheckIdentityInput
} from "../check-authoring.ts";
import {
  MARKDOWN_LINK_VALIDATION_CHECK_DEFINITION,
  executeMarkdownLinkValidation
} from "./execution.ts";
import { parseMarkdownLinkValidationData } from "./final-data.ts";
import type {
  MarkdownLinkValidationOptions,
  ResolvedMarkdownLinkValidationOptions
} from "./options.ts";
import { resolveMarkdownLinkValidationOptions } from "./options-resolution.ts";
import { validMarkdownLinkValidationOptions } from "./options-validation.ts";

/**
 * 使用可省略的 source、target 与 work-limit policy 构造离线 Markdown 引用 Check。
 *
 * 同一轮先加载全部源，再按逻辑路径及授权域固定目标的首次观察（包括缺失），逐条引用结算。
 * 阶段、节点及边批次协作让步支持取消；不可用或取消不发布部分普通链接 Records。
 *
 * @param options - 省略字段由 package 补齐；`files.patterns` 数组完整替换默认值，limits 字段可分别省略。
 * `maxOccurrences` / `maxTargetReads` 可为 `false` 以关闭总量预算；`maxMarkdownBytes` 仍限制单文件。
 * @returns 使用默认 `markdown-link-validation` 或显式 `checkId` 的 Check，携带完整冻结 options、parser 与执行逻辑。
 * @throws {TypeError} input 含未知字段、非法 target policy、cache branch/directory 或非法 work limit 时抛出。
 * @remarks cache 默认关闭；启用时，调用方提供 absolute、可信且可删除的 directory，并负责容量和删除。
 * 本 Check 在该目录维护一个 source-derived JSONL local state；cache 不可用不改变 Check 结果。
 * @see [Markdown link 配置与执行](../../../docs/checks/markdown-link-validation.md)
 * @example 离线 Markdown 本地链接完整性
 * ```ts
 * import { fileURLToPath } from "node:url";
 * import { defineConfig, markdownLinkValidation, run } from "@zxyycom/vibe-check";
 *
 * // 选择调用方可删除的目录；缓存可能保存从文档解析出的链接和标题。
 * const cacheDirectory = fileURLToPath(
 *   new URL(".vibe-check/markdown-link-parse-cache", import.meta.url)
 * );
 * const check = markdownLinkValidation({
 *   cache: { enabled: true, directory: cacheDirectory },
 *   targetPathGroups: {
 *     readme: {
 *       files: { patterns: ["README.md"] },
 *       rules: {
 *         build: {
 *           targetPattern: "^build(?:/|$)",
 *           message: ({ targetPath }) => `请用随项目保存的材料替代 ${targetPath}。`
 *         }
 *       }
 *     }
 *   }
 * });
 * const definition = defineConfig({
 *   checks: [check],
 *   outputs: {
 *     diagnosticLogging: { enabled: false },
 *     machinePublication: { enabled: false },
 *     progressRendering: { enabled: false }
 *   }
 * });
 *
 * const result = await run(definition);
 * if (result.kind !== "completed") throw new Error(`Run did not complete: ${result.kind}`);
 * // 默认 non-blocking：即使 Check 通过，也要读取包含修复建议的警告。
 * for (const { checkId, level, message } of result.checkMessages) {
 *   if (checkId === check.checkId && level === "warning") console.warn(message);
 * }
 * const outcome = result.snapshot.checks.find(({ checkId }) => checkId === check.checkId)?.outcome;
 * if (outcome?.status === "not-applicable") {
 *   console.warn("没有选中的 Markdown，未验证链接。");
 * } else if (outcome?.status !== "passed") {
 *   throw new Error(`链接检查未通过：${outcome?.status ?? "无结果"}`);
 * }
 * ```
 */
export function markdownLinkValidation(
  options?: MarkdownLinkValidationOptions<"markdown-link-validation">
): TypedCheckWithOptions<
  "markdown-link-validation",
  ResolvedMarkdownLinkValidationOptions,
  typeof parseMarkdownLinkValidationData
>;
export function markdownLinkValidation<const Id extends string>(
  options: MarkdownLinkValidationOptions<Id> & PackageCheckIdentityInput<Id>
): TypedCheckWithOptions<
  Id,
  ResolvedMarkdownLinkValidationOptions,
  typeof parseMarkdownLinkValidationData
>;
export function markdownLinkValidation(
  options: MarkdownLinkValidationOptions
): TypedCheckWithOptions<
  string,
  ResolvedMarkdownLinkValidationOptions,
  typeof parseMarkdownLinkValidationData
>;
export function markdownLinkValidation(
  options: MarkdownLinkValidationOptions = {}
): TypedCheckWithOptions<
  string,
  ResolvedMarkdownLinkValidationOptions,
  typeof parseMarkdownLinkValidationData
> {
  const input = resolvePackageCheckAuthoringInput(
    options,
    [
      "files",
      "targetPathGroups",
      "findingPolicy",
      "requireExistingTargets",
      "validateSameDocumentAnchors",
      "validateCrossDocumentAnchors",
      "rootExternalTargetMode",
      "requireNonEmptyDirectories",
      "limits",
      "cache"
    ],
    MARKDOWN_LINK_VALIDATION_CHECK_DEFINITION
  );
  if (input === undefined) {
    throw new TypeError("markdownLinkValidation options must match the documented closed policy");
  }
  const resolvedOptions = resolveMarkdownLinkValidationOptions(input.domainOptions);
  if (resolvedOptions === undefined) {
    throw new TypeError("markdownLinkValidation options must match the documented closed policy");
  }
  return defineCheck({
    ...input.definition,
    execute: defineContextCallback("check.execute", {
      contextNeeds: ["project", "records", "signal"],
      callback: (preparedOptions: ResolvedMarkdownLinkValidationOptions, context) =>
        executeMarkdownLinkValidation(preparedOptions, context, resolvedOptions.callbacks)
    }),
    parseData: parseMarkdownLinkValidationData,
    prepare: (preparedOptions) =>
      validMarkdownLinkValidationOptions(preparedOptions)
        ? { status: "success", preparedOptions }
        : {
            status: "failure",
            action: "block",
            reason: { code: "invalid-options" },
            messages: [
              {
                code: "invalid-options",
                level: "error",
                message:
                  "markdownLinkValidation options are invalid; recreate the Check with markdownLinkValidation(options) or restore its complete resolved options."
              }
            ]
          },
    options: resolvedOptions.options
  });
}
