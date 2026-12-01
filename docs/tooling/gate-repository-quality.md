# Gate repository quality

本文拥有 Project Gate 对五项直接仓库质量 Check 的私有配置；整体组合、调用和结果见 [Project Gate](project-gate.md)。

## Direct repository-quality Checks

`checks/repository-quality.ts` 拥有 `duplicate-detection`、`file-metrics`、`function-metrics`、`markdown-lint` 与
`markdown-link-validation` 的 repository-private options，并向 `definition.ts` 返回一个具名对象组。它们是同一 Project Definition 中可逐项审阅和选择的普通 package Checks，没有独立 quality command 或嵌套 Run。

### Finding 与状态

Gate 对 duplicate/file/function/Markdown Link 四项显式使用 `blocking` finding policy：

- 未被 owning Check 既有 waiver 或 selection exclusion 消除的 normal Finding 保留完整 final data / Records，并令 owning Check `failed`。
- zero Finding 仍令 Check `passed`。
- external-command、source、parse、内置分析或资源上限 failure 仍结算为 `unavailable`。

安全摘要由 owning Check 有上限地输出，超过摘要上限时只追加精确 omitted count。完整 Finding facts 以 machine Records 为准。

这四项按 changed 输入选择，也属于 `quality` preset，故其未豁免 normal Finding 会由 owning Check 结算为 failed，并通过默认 strict-all aggregate 阻断已选择它们的 invocation；`markdown-link-validation` 还是 `materials` preset 成员，因此同样阻断 `--materials`。Gate 不从 Finding、message 或 Record 重算这个结果。此处的 repository-private blocking policy 不改变 package constructor：duplicate detection、file metrics、function metrics 与 Markdown Link 在 consumer 省略 `findingPolicy` 时继续使用 `non-blocking` advisory default。

`markdown-lint` 是第五个、独立的文档 Check，在默认基础中固定选择，在 changed 中按文档输入选择，并属于 `materials` 与 `quality`。它固定八项默认规则而不启用 `link-fragments`，并显式保持 `non-blocking`：lint Finding 以 owning Check 的 Records、消息和 final data 输出，不使 owning Check 或 aggregate failed。空输入和 source/backend failure 仍按 package 的 `not-applicable` / `unavailable` 语义结算。

将 `markdown-lint` 改为 blocking 前，须按届时的仓库 Markdown corpus 审查其 Finding 与 rejected input；当前配置保持 non-blocking。

同一 `blocking` policy 适用于 changed、`--all` 和正式 release receipt 验证；它不新增 release-only reducer 或 waiver，既有 waiver/exclusion 仍只由 owning Check 解释。external-command/source/parse/analysis unavailable、其它 failed Check、candidate 不一致或发布授权缺失不属于普通质量 Finding，仍按各自 owner 阻断。

### 精确 Finding waiver

**Gate manifest 的函数行数。**

`createProjectGateEntries` 保持一份顺序完整的声明清单，使 Check 顺序、selection metadata 和资源声明可以沿同一阅读路径恢复。该函数的 `function-code-density` Finding 来自清单行数，而非条件分支或失败恢复；把清单拆成组装函数会遮蔽这些关系。

`scripts/project/gate/checks/repository-quality.ts` 为这一 Finding 配置精确 waiver，identity 限定路径、函数名、起始行和指标。`functionMetrics` 仍发布原 Finding Record，并标记为非阻断；其它函数和指标继续按 `blocking` policy 结算。起始行变化或 Finding 消失时，Check 会发布 unused-waiver audit Record 和 warning，维护者据此重审 identity 与理由；该 audit 本身不使 Check 失败。

### 仓库选择范围

#### Markdown lint

lint 检查 `docs/**/*.md`、`changes/**/*.md` 及根 `README.md`、`AGENTS.md`，使用默认排除和 non-blocking policy。逐文件 findings 缓存位于可删除的 `.cache/vibe-check/markdown-lint-findings/`；每次仍核对当前 bytes、选择与终态。

#### Markdown Link：来源与禁用目标

只有 Markdown Link 被选中且获准执行时，Gate 才在该项的 `prepare` 中合并两份来源：

1. 磁盘文档：`docs/**/*.md`、`changes/**/*.md`、根 `README.md` 和 `AGENTS.md`，应用 Product 默认排除和仓库排除。这一来源包含符合选择的 Git 忽略文件。
2. 工作树中 Git 已跟踪或未忽略的新 Markdown 普通文件：后缀为 `.md` 或 `.markdown`，不区分大小写。此来源可补入归档、点目录和生成目录中的维护文档；不纳入已从磁盘删除的文件或符号链接。

Gate 取并集、去重，把每个路径分量中的 glob 特殊字符编码为字面值，得到精确的 `files.patterns`。顶层和全仓规则组都设置 `useDefaultExcludes: false`，因此已跟踪的生成文档也既查断链又查路径。Git 枚举或工作树清单读取失败时，该项结算为 `unavailable / repository-markdown-source-unavailable`；不改用不完整清单，也不阻止其它已选项按其自身生命周期执行。

全部来源共用一个阻断组，包括调查报告和 Change 文档。三条[目标路径规则](../checks/markdown-link-validation.md#按来源文档禁用目标路径)分别禁用项目根的 `tmp`、`.cache`、`changes/<name>` 本身及其后代。`<name>` 是由小写英文字母、数字组成、可用单个连字符分段的名称；按路径判定，不要求它是当前存在的 Change。例如，删除 `changes/old-plan` 后，该路径仍违规；`changes/` 根和嵌套的 `docs/tmp` 均不命中。

报告所需证据应随报告保存，或改链到其它稳定材料。需要提及活动计划时写 Change 名称，用 `bun run change-plan -- show changes/<name>` 查询。正文中的命令不是链接；仅写 `#heading` 的同页锚点仍按完整性规则检查。这三条禁令是本仓库的配置，不是包默认值。

Markdown Link 显式启用[parse-facts cache](../checks/markdown-link-validation.md#parse-facts-cache)，目录为
`.cache/vibe-check/markdown-link-parse-facts/`。每次仍读取当前源文件、核对内容 identity 并验证链接目标；
命中只省去重复解析。缓存可能保存链接地址、标题 slug 和位置，由本地维护者管理或删除，默认 16 MiB 容量提醒沿用 Product 配置。

Gate 显式将 `limits.maxOccurrences` 和 `limits.maxTargetReads` 设为 `false`，不以总量预算阻断增长的完整文档。
节点观察在本次引用图内复用，每条引用仍独立判断与计数；Product 默认总量预算与单文件字节边界不变。
关闭总量预算不提供进程级资源隔离，源/目标失败与协作取消仍 unavailable，不降级放行。

#### 重复检测与代码指标

repository-private scope 只让 TypeScript、current Schemas 和 examples 进入 `duplicate-detection`；Markdown 不进入重复检测。`docs/schemas/historical/**` 不进入 duplicate/file maintainability metrics，但仍由显式 documentation contract 严格验证。指标配置还排除 `**/archive/**`，不是 package 的公共默认值。

三个 metrics Check 的 `product-source` area 具有一个共同排除范围和一项差异：

- **共同排除：** `src/package-checks/function-metrics/analyzer/**` 由 source-aligned port owner 整体维护，不生成 repository duplicate、file 或 function-metric Finding。
- **Function metrics 额外排除：** Product `*.test.ts` 与 `*.test-support.ts`。这只移除测试函数的复杂度与密度 Finding；duplicate detection 和 file metrics 仍选择这些文件，保留重复代码和超长文件的证据。

配置测试必须同时证明上述差异、共同 analyzer exclusion，以及目录外 Product implementation 仍被三项选择。
该范围不从 provenance ledger 动态生成，也不改变 package Check 的公共默认 selection。

### 领域范围与局部指标

`runtime/scope-files.ts` 统一声明领域所属文件、Product Check owner 根与指标基础分组。测试 lane、变更依赖和质量配置引用该来源；领域本身不拥有指标阈值、Finding policy、waiver 或额外排除。

显式领域 scope 自动带入适用指标：源码领域使用三项指标；文档领域只用文件指标；JSON/schema 材料领域使用重复检测与文件指标。`material-examples-input` 仍是材料验证输入：其 artifact 目录受原指标排除规则限制，不自动追加永久空范围的指标。`checks/scoped-metrics.ts` 对当前工作树取得原 area 的文件集合，再按领域规则取并集交集，以转义后的 exact patterns 交给普通 Check。不能拼接多组正/负 patterns 假装取并集，也不能把依赖触发路径当作所属文件。空交集保留空输入，不回退全仓；Check 的 not-applicable 仍受严格 aggregate 约束。

原 `codeAreas` ID、比较边界、阈值和排除保持。例如 Markdown 与 JSON 两个 Product 领域同选时，仍在 `product-source` area 内比较重复，不按领域拆成互不比较的 area。局部选择不证明未选领域及与其之间的重复；`--changed`、`--all`、正式发布和 focused preset 均保留完整指标配置。显式指标 input scope 可强制该项完整扫描，具体调用见 [Project Gate](project-gate.md#按任务范围追加检查)。

Markdown lint 和两项链接检查属于默认基础，分别验证各自的完整范围；不随局部指标裁剪，避免丢失反向链接。lint 继续 non-blocking，不能将默认执行误称为 lint Finding 会阻断。

### 分析器与环境绑定

Gate 只接受 mise 提供的绝对 SCC path；缺失或相对 `VIBE_CHECK_SCC_CMD` 不回退 ambient `PATH`，而让 file-metrics owner 按 scanner failure 结算。
`functionMetrics` 直接使用内置 analyzer，不读取 scanner command 或环境 binding。

整目录 metrics 排除不影响 analyzer 的 lint、format、typecheck、source identity、oracle/parity、deviation、provenance/license、
import-boundary 或行为测试。边界见 [Check-owned scanner dependencies](../development/scanner-dependencies.md)。
