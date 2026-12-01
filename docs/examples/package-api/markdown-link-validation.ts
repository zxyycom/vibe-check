// #region package-api-example:markdown-link-validation
import { fileURLToPath } from "node:url";
import { defineConfig, markdownLinkValidation, run } from "@zxyycom/vibe-check";

// 选择调用方可删除的目录；缓存可能保存从文档解析出的链接和标题。
const cacheDirectory = fileURLToPath(
  new URL(".vibe-check/markdown-link-parse-cache", import.meta.url)
);
const check = markdownLinkValidation({
  cache: { enabled: true, directory: cacheDirectory },
  targetPathGroups: {
    readme: {
      files: { patterns: ["README.md"] },
      rules: {
        build: {
          targetPattern: "^build(?:/|$)",
          message: ({ targetPath }) => `请用随项目保存的材料替代 ${targetPath}。`
        }
      }
    }
  }
});
const definition = defineConfig({
  checks: [check],
  outputs: {
    diagnosticLogging: { enabled: false },
    machinePublication: { enabled: false },
    progressRendering: { enabled: false }
  }
});

const result = await run(definition);
if (result.kind !== "completed") throw new Error(`Run did not complete: ${result.kind}`);
// 默认 non-blocking：即使 Check 通过，也要读取包含修复建议的警告。
for (const { checkId, level, message } of result.checkMessages) {
  if (checkId === check.checkId && level === "warning") console.warn(message);
}
const outcome = result.snapshot.checks.find(({ checkId }) => checkId === check.checkId)?.outcome;
if (outcome?.status === "not-applicable") {
  console.warn("没有选中的 Markdown，未验证链接。");
} else if (outcome?.status !== "passed") {
  throw new Error(`链接检查未通过：${outcome?.status ?? "无结果"}`);
}
// #endregion package-api-example:markdown-link-validation
