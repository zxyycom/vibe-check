---
title: "Rust 函数指标修复的十样本与包消费验证"
id: "261201-verify-rust-function-metrics"
formedAt: "2026-12-01T08:35:34Z"
question: "本地 Rust 修正是否解决原补丁的十样本问题，并在来源与实际构建包中保留预期边界？"
tags:
  - "bug"
  - "function-metrics"
  - "rust"
  - "source-alignment"
relations:
  - type: "复查"
    target: "261107-assess-rust-analyzer-user-patch"
    summary: "用实际实现、回归与包消费检验原补丁的采用条件"
---

## 形成时背景

[11 月 7 日补丁调查](261107-assess-rust-analyzer-user-patch.md)用十个可编译片段发现：候选补丁既修复了错计，也引入了漏报和起始行漂移。前序只在内存中比较补丁；本轮要检验的是仓库实际采用的局部修正，而不是证明该候选可原样应用。

## 调查目的

核实 Rust 的参数、函数身份、字符串外控制流、错误传播和短路指标是否符合各自期望；区分源码中的函数事实、上游来源核对与构建包中用户可见的结果。

## 调查范围与依据

实施起点是 `main` 的 `300a672e1e8a5aeb7dac0ac9a75d10c97ed4042c`。在 Rust 源码改动前，以 Node 26.8.2 运行前序报告所附驱动的 `baseline` 模式（读取工作树源码，不打内存补丁）；十个输入、函数名、行、CCN、ND、参数和贡献与旧报告保存的基线结果逐项相同。源码修正后再以相同模式读取工作树，得到下表结果。`baseline` 是该驱动的入口名，不能视作“始终读取旧 revision”。

十个片段的完整输入和前序对照由[前序报告](261107-assess-rust-analyzer-user-patch.md#随附资源)保留，本轮不复制；[直接回归](../../src/package-checks/function-metrics/analyzer/rust-metrics.test.ts)另用跨行贡献、真假函数及嵌套分隔等输入检验具体机制。

## 调查结果与边界

源码十项均符合本轮预期。不能直接套用旧候选：它把 Rust 短路运算的 ND 贡献一并移除，本轮只排除 Rust 错误传播的嵌套贡献。

| 片段 | 实施前 → 修正后（未标示变化的保留项单列） |
| --- | --- |
| `nestedParameters` | 顶层参数 5 → 3，泛型、元组、函数指针类型里的逗号不拆分参数。 |
| `constComparison` | 顶层参数仍为 2；数组长度中的比较不污染顶层分隔。 |
| `traitDeclaration` | 将正文记给 `required` → 只记给 `defaulted`。 |
| `functionPointer` | 空名函数与 CCN 2 的 `outer` → 只有 CCN 3 的 `outer`，含两项 `if` 贡献。 |
| `rawString` | CCN/ND 从 1/0 → 2/1；字面量外的 `if` 成为贡献。 |
| `errorPropagation` | CCN/ND 从 4/3 → 4/0；三个 `?` 的 CCN 贡献都保留。 |
| `shortCircuit` | `a && b` 仍为 CCN 2、ND 1。 |
| `unicodeName`、`splitDeclaration` | `计算` 仍被识别；`actual` 仍从第 1 行的 `fn` 到第 2 行，贡献在第 2 行。 |
| `rawIdentifier` | 无结果 → 报告 `r#type`。这是同一标识符修正的额外收益，而非完整 Rust 语法支持。 |

### 十个样本通过后仍发现的回归

独立审查另用 rustc 核对了泛型关联类型相等约束的合法紧凑写法：在 `G<A<'a>=&'a str>` 中，第一个 `>` 关闭类型参数，后面紧跟等号。首版修正的签名状态只认独立的 `>` token，遇到组合 token `>=` 后无法退出；同一输入的当前函数与紧随的函数在源码分析和首版安装包中都从两条变成了空结果。十个原始样本全部符合预期，并不足以通过验收。

第二版只在签名状态确实等待泛型闭合时消费 token 开头所需数目的 `>`，不把 `->` 或 const 块里的比较作为闭合符。直接回归分别覆盖参数和返回类型中的 `>=`、`>>=`、后续函数及比较/箭头对照。

在第二版包中，紧凑写法与带空格的对照报告同样的函数及正文贡献。带高阶生命周期约束 `for<'a>` 的对照说明 CCN 仍可能计入签名 token：第 3 行的 `f` 为 CCN 3（`for`、`if`），第 4 行的 `g` 为 CCN 2（`if`）。从 `300a672e` 单独取出的基线源码也在两种写法上给出这组值。本轮修正的是函数丢失，保留了此处 `for` 的既有计量。

### 来源、持续证据与包消费

- 实施前，四项直接回归在旧实现上均失败；首版与 GoLike、扩展 oracle 的定向组合为 14/14，但未覆盖上述紧凑写法。补入反例后，该轮 Rust、共享 reader 与 ND 定向组合 20/20 通过；当时的类型检查、lint、只读来源映射及测试账本检查也通过（812 个实体、198 个 Case、17 个 Topic）。
- 上游仍为 Lizard 1.24.1 原 revision。Rust reader、GoLike 参数处理与 ND 扩展在来源 ledger 中说明相对上游的差异，更新对应派生 pin；可映射的上游符号和原始 oracle 不变。当前维护入口见 [scanner 说明](../development/scanner-dependencies.md#verification)，用户可观察的口径见[函数指标指南](../checks/function-metrics.md#指标计量与函数边界)。
- 12 月 1 日 08:41 UTC 核对的是第二版修正生成的本地候选 `0.0.0-local.199e57b2c1e9`，tarball SHA-256 为 `efc9c6a608588803c78aeac9a87ffd3f18919572bccc2bd3b822370d601a1dde`。Node 24.18.0 从该安装包的公开入口分析 15 个 Rust 文件（十个调查样本、两个 ND 对照、三个关联类型约束样本），核对 25 个非阻断 Finding。独立安装的外部消费者对同一 tarball 的运行验收 1/1 通过。

上述结果支持当时样本的计量修正、来源可追溯和该 tarball 的公开消费，不证明后续构建；本次没有进行全仓 Gate、正式发布或性能验收。
