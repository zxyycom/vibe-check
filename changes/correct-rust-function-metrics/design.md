# Design

仅在能判定为 Rust 语义的位置修正识别和计量；直接验证函数事实，再验证其经过公开 Check 的呈现。

## Context

历史样本及候选结果见[实验依据](../../docs/investigations/_resources/261107-assess-rust-analyzer-user-patch/evidence-notes.md)；这是旧基线上的可复核输入，不是当前包的验证结果。
[私有扩展 Decision](../../docs/decisions/adopt-selected-lizard-extensions-in-product-owned-analyzer.md)要求保持来源可审计和受控偏差。Rust 既有短路行为以历史样本为对照；[空值合并 Decision](../../docs/decisions/align-nullish-coalescing-with-short-circuit-function-metrics.md)只适用于其指定的 readers。

## Goals / Non-Goals

以原十项及新发现的函数边界反例检验词法修正。沿用 Lizard 1.24.1 基线、阈值、公开 API 和 waiver identity 字段；完整 Rust 语法解析不在范围内。

## Decisions

### Intended Change

| 样本 | 本次应观察到的行为 |
| --- | --- |
| `nestedParameters`、`constComparison` | 顶层参数分别为 3、2；类型内部逗号不分隔参数，数组内 const 比较的 `<` 不吞掉后续顶层逗号。 |
| `traitDeclaration`、`functionPointer` | 前者只把正文计入 `defaulted`；后者只有 `outer`，CCN 3，函数指针类型与闭包不产生假函数。 |
| `rawString` | 原始字符串结束后的 `if` 仍可见：CCN 2、ND 1。 |
| `errorPropagation`、`shortCircuit` | 三个错误传播 `?` 各贡献 CCN，结果 CCN 4、ND 0；短路样本仍为 CCN 2、ND 1。 |
| `unicodeName`、`splitDeclaration` | 识别 `计算`；跨行声明从 `fn` 所在的第 1 行计起，而不是名称行。 |
| `rawIdentifier` | 历史两侧均漏报 `r#type`。用同一局部标识符机制识别并验证该样本，不扩展成完整 Rust 语法承诺。 |

### Resulting Impacts

Rust 专属分支承担计量变化；共享 GoLike 的默认函数边界以及其它 reader 的三元和短路行为保持原样。用本地期望证明修正，保留原始 oracle；随实际符号变动核对来源映射与派生 pin。

泛型关联类型约束可以写成 `G<A<'a>=&'a str>`：闭合类型的 `>` 紧邻等号。参数或返回类型遇到这种写法时，以约束所在函数及后续函数的实际名字、位置和参数数验收；const 比较与函数类型箭头作为对照。

Rust 中的 `interface` 可以是类型别名。例如 `fn first() -> interface {}` 的第一个顶层左大括号开启函数正文；它不是 Go 的匿名接口返回类型。用紧随其后的第二个具名函数检查两段正文是否分别归属。

用户口径归函数指标指南，内部来源差异归偏差说明。使用安装包中的公开 Run 验证相应 Record；从实际接口和 Record 变化判断声明、schema 与示例的影响。

## Risks / Trade-offs

分词或分隔识别错误会让整个函数消失。除单个函数的数值外，还需检查同一输入中报告了哪些函数，以及控制流贡献属于哪一行。原始 oracle、源码回归、安装后结果分别证明来源、实现与分发。

## Open Questions

两种签名边界均有明确期望。实现和验收进度见本计划的 `tasks.md`；`for<'a>` 中 `for` 的既有词法 CCN 不属于本轮修复。
