# `markdownLinkValidation`

## 用途

`markdownLinkValidation(options?)` 离线验证所选 Markdown 中的本地链接、图片目标与标题锚点。还可[按来源文档禁用目标路径](#按来源文档禁用目标路径)：即使目标存在，也能报告不应建立的引用。默认不禁用任何目标路径。

运行宿主须允许创建 `node:worker_threads` Worker。Check 在首次需要本地路径或正文 I/O 时惰性启动一个私有 Worker，
并在本次调用结束前关闭它；禁止 Worker 的宿主不受支持，创建失败不会回退到主线程 I/O。

## 最小用法

示例保留终端进度，不写 machine files。

```ts
import { defineConfig, markdownLinkValidation, run } from "@zxyycom/vibe-check";

const check = markdownLinkValidation({ findingPolicy: "blocking" });
const result = await run(defineConfig({
  checks: [check],
  outputs: { machinePublication: { enabled: false } }
}));
const outcome = result.kind === "completed"
  ? result.snapshot.checks.find(({ checkId }) => checkId === check.checkId)?.outcome
  : undefined;
if (result.kind !== "completed" || outcome?.status !== "passed") {
  console.error(`Markdown link validation did not pass: ${result.kind} / ${outcome?.status ?? "no outcome"}`);
  process.exitCode = 1;
}
```

示例显式使用 `findingPolicy: "blocking"`，让普通链接 Finding 导致失败；默认 `non-blocking` 只警告，不因 Finding 退出非零。

本例只接受 `completed` Run 中的 `passed` Check，否则退出非零。多个有效 Check 的调用级结论可读取默认严格 `aggregate`；需要不同领域解释时，提供同步 [`checkAggregation`](../api-mechanics.md#runcontrols-与-check-aggregation) 函数。`run(...)` 返回本身不表示通过。

## 构造器项目声明

默认 `checkId` 是 `markdown-link-validation`，默认 `displayName` 是 `Markdown link validation`；`files`、
`findingPolicy`、target policy、`cache` 与 `limits` 仍是本 Check 的领域 options。

例如，让文档链接检查观察生成文档并使用独立 identity：

```ts
const docsLinks = markdownLinkValidation({
  checkId: "documentation-links",
  observes: ["generate-docs"],
  files: { patterns: ["docs/**/*.md"] }
});
```

返回值仍是原生 typed Check。项目声明字段不会进入 `.options` 或执行时的业务 options 参数；
完整字段集合、投影和校验边界见[API 机制](../api-mechanics.md#随包-check-的构造器项目声明)。

## 参数与默认配置

```ts
{
  files: {
    useDefaultExcludes: true,
    patterns: ["**/*.[mM][dD]", "**/*.[mM][aA][rR][kK][dD][oO][wW][nN]"]
  },
  findingPolicy: "non-blocking",
  requireExistingTargets: true,
  validateSameDocumentAnchors: true,
  validateCrossDocumentAnchors: true,
  rootExternalTargetMode: "report",
  requireNonEmptyDirectories: false,
  cache: {
    enabled: false
  },
  limits: {
    maxMarkdownBytes: 1_048_576,
    maxOccurrences: 10_000,
    maxTargetReads: 1_000
  }
}
```

无参调用物化上述完整 options，默认启用固定排除。
所有顶层字段及 `files`、`limits` 子字段都可省略。

- `files` 遵循[共享 files 选择语义](../guides/collecting-project-files.md#共享的-files-选择语义)。只有大小写不敏感的
  `.md` / `.markdown` 成为 sources；其它 selected paths 发布拒绝 Finding。direct targets 仅供 resolution，不扩大 source selection。
- `targetPathGroups` 配置哪些来源文档不能引用哪些项目内路径。省略或传入空映射均不启用此策略。
- `findingPolicy` 为 `blocking | non-blocking`，默认 `non-blocking`，只决定本 Check 的普通链接 Finding 是否导致失败，不改写 Run、aggregation 或 Gate outcome；Records 与计数不随 policy 改变。
- `requireExistingTargets` 控制是否将缺失的本地目标报告为 `missing-target`；关闭它不会关闭路径规则。
- `validateSameDocumentAnchors` / `validateCrossDocumentAnchors` 分别控制当前文档与直接 Markdown target 的 heading
  lookup。
- `rootExternalTargetMode` 为 `ignore | report | validate`；只有显式 `validate` 才授权 bounded root-external target I/O。
- `requireNonEmptyDirectories` 启用时最多读取 direct directory 的一个 entry，不递归遍历。
- `cache` 默认 `{ enabled: false }`，不访问 cache filesystem，且不能带 `directory` 或 `warnAboveBytes`。启用 branch 为
  `{ enabled: true, directory, warnAboveBytes? }`；配置、容量提醒与安全边界见 [Parse-facts cache](#parse-facts-cache)。
- `limits` 限制单文档 bytes、全部 semantic occurrences 与 direct target reads；constructor 会补齐该 branch 中省略的
  fields。`maxMarkdownBytes` 保持正整数且不得超过 `16_777_216`。`maxOccurrences`、`maxTargetReads` 接受正安全整数或
  `false`，没有固定配置最大值；`false` 关闭对应总量预算，省略仍使用上述默认值。`true`、`null`、零、负数、
  非整数、非有限数和不安全整数均非法。关闭总量预算意味着调用方承担更大的总体资源消耗，不是进程资源隔离。

### 定制 authoring options

下面只扫描 `docs/**`、排除 `docs/fixtures/**`、忽略 project root 外目标，并保留其它 defaults：

```ts
import { defaultProjectFileSelection, markdownLinkValidation } from "@zxyycom/vibe-check";

const documentationLinks = markdownLinkValidation({
  files: {
    ...defaultProjectFileSelection,
    patterns: ["docs/**/*.md", "docs/**/*.markdown", "!docs/fixtures/**"]
  },
  rootExternalTargetMode: "ignore"
});
```

若要完整检查持续增长的文档，可显式关闭两项总量预算，保留默认单文件字节边界与其它配置：

```ts
const completeDocumentationLinks = markdownLinkValidation({
  findingPolicy: "blocking",
  limits: { maxOccurrences: false, maxTargetReads: false }
});
```

只关闭其中一项时，另一项仍使用其默认预算；`false` 与省略字段的含义不同。

### 按来源文档禁用目标路径

下例对 `docs/**/*.md` 检查链接完整性，并额外禁止 `docs/guides/**` 中的文档链接到项目根的 `build` 和 `drafts`。换成其它来源目录时，只需调整文件选择；禁用哪些目标由各组的 `rules` 决定。

```ts
import { markdownLinkValidation } from "@zxyycom/vibe-check";

const docsLinks = markdownLinkValidation({
  findingPolicy: "blocking",
  files: { patterns: ["docs/**/*.md"] },
  targetPathGroups: {
    guides: {
      files: { patterns: ["docs/guides/**"] },
      rules: {
        build: { targetPattern: "^build(?:/|$)", message: "请改链到随项目保存的材料。" },
        draft: {
          targetPattern: "^drafts(?:/|$)",
          message: ({ targetPath }) => `请用已发布文档替代 ${targetPath}。`
        }
      }
    }
  }
});
```

**选择来源。** 每组的 `files.patterns` 必填，使用[共享文件选择](../guides/collecting-project-files.md#共享的-files-选择语义)从顶层 `files` 已选中的来源取子集。组可以重叠；未落入任何组的文档仍检查链接完整性。要对受默认排除的文档施加规则，顶层和对应组都须设置 `useDefaultExcludes: false`。

**匹配目标。** 组 ID、组内规则 ID 都是区分大小写的非空字符串，每组至少一条规则。`targetPattern` 是非空的 JavaScript 正则源字符串（不带两端的 `/`），以 `u` 模式区分大小写匹配，不自动锚定。例中的 `^build(?:/|$)` 匹配项目根的 `build` 及其后代，不匹配 `docs/build` 或 `building`。非法配置使构造器抛出 `TypeError`。

对链接或图片（含已定义的引用式写法），正则检查的是显式路径相对来源文档解析后的**项目相对逻辑路径**，使用 `/` 分隔，不含查询串或片段。项目根本身对应空字符串。以 `docs/guides/setup.md` 为例：

| 文档写下的目标 | 路径规则检查什么 |
| --- | --- |
| `../../build/index.md?view=1#install` | `build/index.md`，即使文件不存在也能命中。 |
| `setup.md#install` | `docs/guides/setup.md`；显式写出的本页文件名也参与匹配。 |
| `#install` | 没有显式路径，只按锚点配置检查标题。 |

远程 URL、宿主绝对路径、`file:` URL 以及越出项目根的相对路径或符号链接均不参与路径匹配。即使 `rootExternalTargetMode: "validate"` 允许读取外部目标，也不会把宿主路径交给规则。

**给出修复提示。** `message` 可写非空白文字，也可用同步函数根据只读的 `{ groupId, ruleId, sourcePath, targetPath }` 返回文字。两条路径都相对于项目根。函数只在呈现对应 Finding 明细时调用；省略提示、函数抛错或未返回非空白字符串时，只把该条提示替换为含组与规则 ID 的通用提示。只使用可信的正则和函数，勿在提示中放入不宜发布的信息。

从包根可导入 `MarkdownLinkTargetPathGroup`、`MarkdownLinkTargetPathRule` 和 `MarkdownLinkTargetPathMessageContext` 类型。构造器把提示函数绑定到当前 Check 的组和规则 ID；`check.options` 只保存可序列化的数据。替换同一 Check 的 options 时，同 ID 的规则仍用原函数，除非提供静态提示；要为另一个 Check 复用函数，或换一个函数，请把函数传给构造器。

### Parse-facts cache

#### 启用与复用

启用后，cache 在调用方指定的 absolute directory 保存可删除的 Markdown parse facts；调用方负责目录容量与删除。
它不是输出目录，也不提供机密性或防篡改保护；不愿复制到本地状态的 Markdown 不应启用 cache。

`directory` 必须是非空、无 U+0000 的 host-absolute path。`warnAboveBytes` 可省略，默认
`16_777_216` bytes（16 MiB）；显式值必须是正安全整数。下面以调用方已选定的绝对路径启用 cache，
并把提醒阈值设为 32 MiB：

```ts
const cachedLinks = markdownLinkValidation({
  cache: { enabled: true, directory: cacheDirectory, warnAboveBytes: 33_554_432 }
});
```

命中只避免重复计算 parse facts；每次仍用当前 selection、Markdown bytes 与 target policy 形成 Finding、Record 和 outcome，
不改变 Check ID 或 finding policy。无法恢复 facts 时 fresh-parse；写入失败只影响后续复用，不改变本次结果或任何发布字段。

#### 容量提醒

首次实际需要 parse facts 并成功读取
`<directory>/markdown-link-parse-facts-v1.jsonl` 后，已读文件 bytes 严格超过 `warnAboveBytes` 才追加一条
`parse-facts-cache-capacity` warning。默认 16 MiB 只是维护提醒，不是性能安全线或容量限制。message 给出
大小、阈值及可删除的准确文件路径；删除后下次重新解析，不会自动清理、停用缓存或中止检查。
本次 append 跨阈值不二次读取；下一次 invocation 实际读取到超阈值文件才提醒。

每次 invocation 至多提醒一次，沿普通 Check messages 输出，不加入 Findings、Records、final data 或计数，也不改变
terminal status 或 finding policy。missing/read-failed cache 不提醒；已成功读到的超阈值无效内容仍可提醒并按原规则 fresh-parse。
容量判断只使用该次已读 bytes。未用到 cache（关闭、无输入、首个 parse 前错误/取消或源 bytes
非 UTF-8）不访问 cache 文件，也不提醒。read 返回时已经取消不提醒；已产生的提醒随后续正常返回的
`unavailable` result 保留，原错误优先级不变。

#### 取消与发布

publication 开始前取消不会启动写入；append 开始后会等待完成。cache 不缓存 settlement，也不保证跨进程协调、持久性或自动清理。

## 工作原理

Check 先验证 options，按本页 suffix 规则完整分类 selected paths，为 rejected paths 发布 Records，再解析 accepted sources。
对 file、directory 与 GitHub-priority heading anchor 按 policy 做 bounded validation；每个普通链接 Finding 另发 Record。

### 识别的引用

受支持 occurrence 包含 inline link/image、已定义的 full/collapsed/shortcut reference、explicit autolink 和选定的 GFM
autolink literal。YAML front matter、code/fenced code、HTML attribute、普通 prose URL 与 undefined reference 不进入本
Check 的 occurrence 集合。HTTP(S)、`mailto:` 与其它非本地 target 只分类后停止，不产生 remote reachability 结论。

### 执行阶段、计费与首错

Check 先读取全部选中的 Markdown 并登记 occurrences，再分类目的地、按首次引用顺序观察目标，最后按 source / occurrence 顺序判断每条引用。一次 invocation 内相同授权域的目标首次观察固定，包括缺失和目录结果；后续替换或创建留到下次观察，不构成全文件系统原子快照。纯目标的链接不扩展 source selection；不同逻辑别名与授权域独立观察。每条引用仍有独立位置、Finding 和计数。

`targetReadCount` 与 `maxTargetReads` 按进入 direct endpoint validation 的 logical occurrence 计费，即使复用目标事实也计费，不等于 physical read 或 syscall 数量；同文档、远程、外部 ignore/report 不计 target work。节点的计费引用整批预检，超限时不读取该节点额外内容，也不继续后续节点。occurrence 预算在源阶段登记时检查。

多故障首错顺序为 options / root / 输入分类 → 全部源读取及 occurrence 预算 → 目的地分类 → 按首次引用顺序的目标观察及节点批次预算 → 逐引用结算。取消在检查点优先；较晚源错误可能先于较早引用的目标错误，节点批次预算也可能先于该节点内容错误。授权、读取、解码或解析失败立即 unavailable，不形成部分正常结果。

### 协作取消与完整发布

执行过程中协作检查取消，不提供抢占式实时取消或固定延迟保证；已进入的系统调用须等待返回。取消时等待在途工作尝试关闭文件并退出，不强杀在途读取。收束与最后取消检查完成前，不发布普通链接 Records 或 final data；普通链接 Records 完整发布。已有 traversal unavailable 保留首错；只有收束失败时返回 `target-unavailable`，不发布原本的普通成功或 Finding 结果。

## 效果与结果

没有 normal link finding 时 outcome 为 `passed`；有 normal link finding 时，`findingPolicy: "blocking"` 为 `failed`，
`findingPolicy: "non-blocking"` 为 `passed`。input rejection 固定 non-blocking，不受该 policy 影响。
两种 policy 保留相同 final data 与每 Finding 一条 Record。正常 final data 恰为：

```ts
{
  sourceFileCount: number,
  occurrenceCount: number,
  targetReadCount: number,
  findingCount: number,
  rejectedInputCount: number
}
```

`occurrenceCount` 包含所有 parser-semantic occurrences，包括没有进入 local target validation 的项；
`targetReadCount` 统计进入 direct endpoint validation 的 logical occurrence（包括节点事实复用）。一处引用最多产生一条完整性 Finding 和一条路径违规 Finding；例如缺失且违规的目标产生两条 Record，但只计一次引用，不额外计目标读取。
`findingCount - rejectedInputCount` 是普通 Finding 数量，上界为 `2 * occurrenceCount`。

### 完整性、路径违规与拒绝输入的 Records

完整性 Finding 的 Record data 为：

```ts
{
  occurrenceKind: "link" | "image",
  range: {
    start: { line: number, column: number },
    end: { line: number, column: number }
  },
  reason:
    | "missing-target"
    | "target-outside-project-root"
    | "empty-directory"
    | "anchor-on-directory"
    | "anchor-target-not-markdown"
    | "missing-anchor"
    | "unsupported-target-type",
  sourcePath: string,
  target:
    | { kind: "same-document" | "project-file" | "project-directory" | "project-path", path: string, fragment: string | null }
    | { kind: "outside-project-root" }
}
```

`range` 使用 one-based、end-exclusive 的 decoded UTF-16 line/column。`outside-project-root` descriptor 不携带 target
path 或 fragment。

路径违规 Record 的 `reason` 是 `"forbidden-target-path"`，并增加非空的 `matchedRules: [{ groupId, ruleId }, …]`。其余字段是同一处引用的 `occurrenceKind`、`range`、`sourcePath` 和带项目相对路径的 `target`。即使多个组的规则同时命中，也只产生一条路径违规 Record；所有命中先按组 ID、再按规则 ID 的字典序列出。消费方可先按 `reason` 分支，再读取 `matchedRules`。

每个 rejected selected path 产生一条 ID 为 `/input-rejected/<path>` 的 Record：

```ts
{
  blocking: false,
  kind: "input-rejected",
  path: string,
  reason: "unsupported-file-type"
}
```

### 消息与明细顺序

有普通 Finding 时，`invalid-local-links` 汇总消息在 blocking 模式为 error，在 non-blocking 模式为 warning。有拒绝输入时还会先于明细给出 `input-rejected` 数量 warning。

明细按来源文档和引用顺序呈现。同一引用先给出完整性问题，再给出路径违规；后者按 `matchedRules` 的顺序附上每条提示。普通明细给出来源路径、起始行列、引用种类和原因；拒绝输入的明细排在最后，只给出所选项目相对路径。

[明细上限](../guides/presenting-findings.md)按 Finding 而非规则数计算；被省略的明细不会调用提示函数，Record 仍保留完整范围、安全目标和命中规则。不要用消息位置去索引机器记录：[机器输出](../output.md#字段与完整集合验证)中的 `records.ndjson` 按 `{ checkId, id }` 排序，不是明细呈现顺序。

`unavailable` 使用对应 `reason.code` 提供可操作的 error message；无 Finding 的 `passed` 与 `not-applicable` 不额外生成 Finding 提示。

### 读取 final data

用返回 Check 的 `check.parseData(value)` 或 package root 的 `parseMarkdownLinkValidationData(value)` 验证 final data。两者返回
`MarkdownLinkValidationFinalData`；Records 与原因可用 `MarkdownLinkValidationRecordData`、
`MarkdownLinkFindingReason` 和 `MarkdownLinkValidationUnavailableReason` 标注，authoring / resolved options types 是
`MarkdownLinkValidationOptions` 与 `ResolvedMarkdownLinkValidationOptions`。parser 验证字段与计数上界，不匹配时抛出
`TypeError`。新版 parser 也接受旧的五字段结果。不配置规则时结果和 Record 身份不变；旧版 parser 仍以每处引用最多一条普通 Finding 校验，若生产端启用规则后普通 Finding 数超过引用数，须升级消费端 parser。

## `not-applicable` 与 `unavailable`

selected path 数量为零时结算为 `not-applicable / no-eligible-input`。selected 非空但全部 rejected 时，不解析 source，直接以
带 final data、Records 与 warning 的 `passed` 结算。`unavailable.reason.code` 使用以下受控值：

| `reason.code`                | 触发边界与调用方检查项                                                                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `invalid-options`            | constructor 返回后形成的 replacement options 不是完整 closed resolved shape；重新调用 `markdownLinkValidation(options)` 或恢复完整字段。 |
| `project-root-unavailable`   | project root 无法 canonicalize；检查路径存在性与访问权限。                                                                               |
| `source-unavailable`         | source collection、读取、decode 或 containment 失败（含该阶段 Worker 不可用）；检查 source、file-selection 来源及 Worker 权限。                                                |
| `source-too-large`           | 某个 selected Markdown source 超过 `maxMarkdownBytes`。                                                                                  |
| `markdown-parse-failed`      | selected source 无法形成完整 parser facts。                                                                                              |
| `invalid-local-destination`  | local destination 无法按受支持的 path/URI grammar 安全解析。                                                                             |
| `target-unavailable`         | target containment probe、I/O、decode、parse、directory read 或 Worker 收束失败；Markdown anchor target 超过 `maxMarkdownBytes` 也属于此分支。       |
| `occurrence-limit-exceeded`  | semantic occurrence 总数超过 `maxOccurrences`。                                                                                          |
| `target-read-limit-exceeded` | direct endpoint validation work 超过 `maxTargetReads`。                                                                                  |
| `cancelled`                  | invocation signal 取消本 Check；不要把结果解释为 clean validation。                                                                      |

这些边界不发布 partial link-finding Records，也不提供 final data；若 selected classification 已完成，已发布的
rejected-input Records 与对应 warning 仍保留。通用 preparation 语法见
[options preparation 与 execution](../api-mechanics.md#options-preparation-与-execution)。

## I/O 与安全边界

source I/O scope 只包含通过 `.md` / `.markdown` eligibility 的 accepted paths；rejected path 不读取内容。resolver I/O scope
是本地 filesystem，HTTP、DNS、TLS 与 redirect request 数为零。默认 `report` mode 对 root-external target 形成 finding，显式
`validate` mode 授权 bounded read。published facts 排除 raw external absolute path、target bytes 与 remote credentials。

启用 `cache` 会额外访问调用方指定 directory，并可能写入上文所列 source-derived parse facts；它不改变 published facts，
也不把 cache directory 当作 security boundary。调用方应仅传入自己信任、可删除的 absolute directory。

## 适用边界

该 Check 不评估 remote URL reachability 或 HTML attribute links；需要时另配拥有明确网络或 HTML parsing policy 的 Check。
