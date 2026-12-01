# Vibe Check

Vibe Check 是通用 TypeScript 质量门禁工具，提供可组合 Check、类型安全 API 和结构化结果。你可以直接使用随包提供的代码、JSON、Schema、Markdown 和维护检查，也可以把项目自己的规则写成 Check，然后在项目脚本、测试或 CI 中运行它们。

所有公开能力都从 `@zxyycom/vibe-check` package root 导入。Vibe Check 不要求额外的配置文件，也不提供 CLI：检查内容、组合方式和运行时机都由你的 TypeScript 代码决定。

## 安装

```sh
npm install @zxyycom/vibe-check
```

npm 负责安装 package；应用代码和质量脚本的最低运行要求是 **Node `>=24.18`**。安装完成后，可以用 `node <file>` 运行下面的示例。

升级前查看随包的[变更日志](./docs/changelog.md)，确认对应版本的变化与必要调整。

## 首次接入项目 Gate

从[构建项目 Gate](./docs/guides/building-project-gate.md)开始：将项目质量目标转成可判定的证据，设计检查与执行关系，再用真实 JSON 校验建立本地和 CI 共用的入口，并按实际成本演进。

## 随包提供的 Check

如果项目需要的是常见质量检查，可以先从以下函数开始，而不必自己实现 `execute`。除 `maintenanceReminders(entries)` 与 `secretDetection({ files })` 有必填输入外，其余函数都可以无参调用；每份指南都包含最小用法、options、默认值、结果和安全边界。

| 你想检查什么 | 使用的导出 | 额外环境准备 |
| --- | --- | --- |
| 重复代码 | [`duplicateDetection(options?)`](./docs/checks/duplicate-detection.md) | 无需另装分析器。 |
| 文件代码行指标 | [`fileMetrics(options?)`](./docs/checks/file-metrics.md) | 环境中有兼容精确 SCC 4.0.0 输出契约的 `scc` command。 |
| 函数规模、复杂度、最大嵌套和参数数量 | [`functionMetrics(options?)`](./docs/checks/function-metrics.md) | 无需另装分析器。 |
| JSON 语法和输入范围 | [`jsonValidation(options?)`](./docs/checks/json-validation.md) | 无。 |
| JSON 与 Schema 的匹配关系 | [`jsonSchemaValidation(options?)`](./docs/checks/json-schema-validation.md) | 使用远程 Schema 时，需显式允许对应 HTTPS source 并具备网络访问条件。 |
| Markdown 结构与明确内容缺陷 | [`markdownLint(options?)`](./docs/checks/markdown-lint.md) | 无。 |
| Markdown 本地链接与锚点是否有效，来源文档是否引用了禁用路径 | [`markdownLinkValidation(options?)`](./docs/checks/markdown-link-validation.md) | 宿主须允许创建 Node.js Worker，无需另装分析器。 |
| 基于 Git 历史的维护提醒 | [`maintenanceReminders(entries)`](./docs/checks/maintenance-reminders.md) | 项目根目录是 Git repository，且环境可以执行 `git`。 |
| 高置信 PEM private key | [`secretDetection({ files })`](./docs/checks/secret-detection.md) | 无需另装分析器。 |

同类 Check 需要多个实例时，可在 options 中提供不同 `checkId`；完整声明字段见 [API 机制](./docs/api-mechanics.md#随包-check-的构造器项目声明)。

`duplicateDetection`、`fileMetrics`、`functionMetrics`、`markdownLint` 和 `markdownLinkValidation` 默认把普通 Finding 作为 non-blocking 警告保留下来；需要让 Finding 直接使 Check 失败时，在对应 options 中设置 `findingPolicy: "blocking"`。文件选择、阈值、外部工具和具体结果字段以各 Check 指南为准。

## 自定义 Check 快速开始

下面的 `quality.ts` 展示一条完整的最小路径：定义 bundle 大小规则、运行它，并确认 Check 通过。为使示例能够独立运行，`actualBytes` 使用固定输入；接入项目时，把这部分替换为项目真实的测量逻辑即可。

示例保留默认的进度输出，但关闭 machine publication，因此第一次运行不会写入 `run.json` 或 `records.ndjson`：

```ts
import { defineCheck, defineConfig, run } from "@zxyycom/vibe-check";

const bundleSize = defineCheck({
  checkId: "bundle-size",
  displayName: "Bundle size",
  execute() {
    const actualBytes = 82_000;
    const maximumBytes = 100_000;
    const data = {
      actualBytes,
      maximumBytes
    };
    return actualBytes <= maximumBytes
      ? { status: "passed", data }
      : { status: "failed", data };
  }
});

const definition = defineConfig({
  checks: [bundleSize],
  outputs: {
    machinePublication: { enabled: false }
  }
});

const result = await run(definition);
if (result.kind !== "completed") throw new Error(`Run did not complete: ${result.kind}`);
const outcome = result.snapshot.checks.find(
  ({ checkId }) => checkId === bundleSize.checkId
)?.outcome;
if (outcome?.status !== "passed" || outcome.data.actualBytes !== 82_000) {
  throw new Error("Bundle-size Check did not produce the expected result");
}
```

运行它：

```sh
node quality.ts
```

在项目根目录执行；默认 `projectRoot` 是调用时的工作目录，不是 `quality.ts` 所在目录。从其它目录启动时，在 `run` 的第二个参数中显式设置 `projectRoot`。

`RunResult.kind === "completed"` 表示这次 Run 已经完整结算，不等于其中每项 Check 都通过。示例继续读取 `bundle-size` 的 `outcome.status`，并在结果不符合预期时让脚本失败。

## 运行、配置与读取结果

`defineConfig(...)` 定义可复用的 Checks、options、依赖、scheduler 和默认 outputs；`run(definition, controls?)` 的第二个参数只设置本次根目录、flags、取消、产物与日志目标、output overrides 和可选的本地 aggregation 函数。Controls 不能替换 Check 或 scheduler；字段位置和覆盖规则见 [API 机制](./docs/api-mechanics.md#参数应该放在哪里)。

默认最多并行运行四个 Check，显示进度并把 machine files 写入 `artifacts/vibe-check`；diagnostic logging 默认关闭。上例显式关闭 machine publication。配置方法见[输出指南](./docs/guides/run-outputs.md)与[调度指南](./docs/guides/scheduling.md)。

按以下顺序读取结果：

1. **判别 Run。** `completed` 和 `output` 才同时提供完整 facts 与 `aggregate`；执行阶段取消也有 snapshot，但没有 aggregate。其它分支按各自的 [RunResult](./docs/api-mechanics.md#runresult-分支) 契约处理。
2. **读取 Check facts。** 按 `checkId` 读取 `snapshot.checks[].outcome` 的 `passed`、`failed`、`not-applicable` 或 `unavailable`；`completed` 本身不代表质量通过。
3. **解释本次有效列表。** 默认 `aggregate` 仅在有效 Check 列表非空且全部 `passed` 时为 `passed`，否则为 `failed`。CI 可读取这个严格默认值，或提供同步 [`checkAggregation`](./docs/api-mechanics.md#runcontrols-与-check-aggregation) 函数解释同一列表，再决定退出码。
4. **决定入口是否成功。** 退出码由项目脚本设置。严格 Gate 只接受 `result.kind === "completed" && result.aggregate === "passed"`；`output` 即使汇总通过，也仍有输出失败。完整入口见[构建 Gate](./docs/guides/building-project-gate.md#建立项目入口)，输出失败与 Promise rejection 见[失败处理](./docs/guides/run-outputs.md#输出状态与失败处理)。

## 为随包 Check 声明项目行为

八个 object-policy 构造器都通过顶层 options 接受领域 policy 和项目声明。`maintenanceReminders` 支持
`maintenanceReminders(entries)` 和包含 `entries` 的 object input；为同类 Check 创建多个实例时，直接提供 `checkId`。

```ts
import { defineConfig, fileMetrics } from "@zxyycom/vibe-check";

const definition = defineConfig({
  checks: [
    fileMetrics({
      checkId: "source-file-metrics",
      enabledByFlags: { when: "source-changed" },
      codeAreas: { source: { files: { patterns: ["src/**/*.ts"] } } }
    }),
    fileMetrics({
      checkId: "test-file-metrics",
      codeAreas: { tests: { files: { patterns: ["test/**/*.ts"] } } }
    })
  ]
});
```

`PackageCheckAuthoringOptions` 可作为可复用的项目声明片段从 package root 导入。构造器返回原生 typed
Check：项目字段成为 Check 声明，领域字段才形成 `.options` 和 execution 的业务 options 参数。完整字段、默认、
关系与验证责任见 [API 机制](./docs/api-mechanics.md#随包-check-的构造器项目声明)；每个领域字段见对应 Check 指南。

## 按任务继续阅读

只读当前任务需要的专题；精确 overload、泛型推断和字段 JSDoc 以安装包中的 `types/**.d.ts` 为准。

- [从项目质量目标构建 Gate](./docs/guides/building-project-gate.md)：从质量目标和证据设计判决与执行图，建立项目入口，再按实测成本演进和验收。
- [API 机制](./docs/api-mechanics.md)：Run 生命周期、组合继承、结果与 aggregation。
- [按 Git 文件变化选择 Check](./docs/guides/selecting-checks-by-git-changes.md)：真实 Git evidence、change flags 与保守回退。
- [选择回调位置](./docs/guides/callbacks.md)：确定执行前、检查中、显示时或结束后的接入点。
- [声明 callback context](./docs/guides/callback-context.md)：声明框架字段、类型推导和精确交付。
- [自定义 Check](./docs/guides/extending-check-lifecycle.md)：options 准备、callback context、Records 与协作取消。
- [执行外部命令的 Check](./docs/guides/command-check.md)：以单一 executable 和独立 arguments 接入 exit-status command，配置 environment、输出与终态边界。
- [Check 依赖与类型化数据](./docs/guides/check-dependencies.md)：`dependsOn` / `observes`、读取授权与 provider parser。
- [Run 输出与诊断](./docs/guides/run-outputs.md)：输出配置、progress、日志与失败处理。
- [调度 Check](./docs/guides/scheduling.md)：并发资源、准入策略与终态观察。
- [机器输出契约](./docs/output.md)：供其他工具读取 `run.json`、`records.ndjson` 与 schemas。

以下可选工具由项目代码或自定义 Check 显式调用：

| 目的 | 工具与接入方式 | 详解 |
| --- | --- | --- |
| 按一份完整 selection 收集项目文件 path | `collectProjectFiles(...)` 在普通项目代码或 custom Check 内返回冻结的 relative path 快照 | [收集项目文件](./docs/guides/collecting-project-files.md) |
| 从多份值数据双向定位文件与区域 | `createProjectFileRegionIndex(...)` 无 I/O 构造只读关系，`appendSources(...)` 重建独立新视图 | [文件与区域索引](./docs/guides/file-region-index.md) |
| 查看当前所选文件的 change flags、零命中与重叠 | `debugChangeFlags(...)` 返回完整范围、双向查询和数量，`formatChangeFlagDebugReport(...)` 按需返回文本 | [调试 change flags](./docs/guides/debugging-change-flags.md) |
| 按完整语义 key 复用本地 JSON 计算 | `cacheJsonByKey(...)` 在普通项目代码或 Check 内返回一次调用的缓存结果 | [缓存计算结果](./docs/guides/cache-results.md) |
| 取得独立 JSON 副本、生成确定性表示，或检查含回调的配置结构 | 两组公开 Core 工具分别负责 JSON 规范化/序列化与外层结构快照，无需创建 Check 或 Run | [Core 数据工具](./docs/guides/data-boundaries.md) |
| 对账完整 Finding 集合与 waiver audit | `reconcileFindingWaivers(...)` 在 Finding 形成后返回 disposition 与 audit | [对账 Finding waiver](./docs/guides/finding-waivers.md) |
| 生成有限的 Finding 人读摘要 | `presentCheckFindings(...)` 返回 `CheckMessage[]`，由 producing Check 附到自己的 terminal result | [呈现 Check Finding](./docs/guides/presenting-findings.md) |
| 在不执行 Check 的前提下分析静态 admission 分支 | `createAdmissionGraph(...)` 独立创建 immutable simulation，不需要 `run(...)` 或 custom policy | [模拟 AdmissionGraph](./docs/guides/simulating-admission.md) |
| 为重复 Run 准备基于本地时长 history 的选择策略 | `createLearnedCriticalPathStrategy(...)` 的返回值接入 `scheduler.admissionPolicy` 的 custom strategy | [learned critical-path strategy](./docs/guides/learned-scheduling.md) |

各随包 Check 的 `parse…Data` 导出用于解析该 Check 的 final data；完整签名与类型见相应 Check 指南及 installed declarations。

## 包内结构与调试

业务代码始终从 `@zxyycom/vibe-check` 导入。安装包中的 `index.mjs` 是公开 runtime entry，`types/**.d.ts` 提供 TypeScript declarations；source maps、`src/**.ts` 和可读的 `dist/esm/**.mjs` 用于堆栈定位与实现检查，不是额外的 public import path。

## 分发与兼容范围

当前 public contract 只有 `@zxyycom/vibe-check` package root 的程序化 API。CLI、`bin`、plugin API、CommonJS/browser entry 和 subpath imports 都不在支持范围内。

`0.0.x` patch 之间不承诺 package-level 兼容。项目应提交 lockfile，并在升级前检查对应版本的变更。

随包法律材料包括根 `LICENSE` 中的 Vibe Check MIT 文本，以及 `licenses/` 中的分析器翻译归属说明、第三方许可原文与来源记录。npm 依赖作为独立包安装，其许可声明及随附法律材料由各依赖包提供。
