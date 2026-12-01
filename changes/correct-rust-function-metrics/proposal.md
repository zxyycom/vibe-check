# Proposal

本计划以十个可复核片段为起点，修正 Rust 函数指标，并验证新识别逻辑不会漏掉后续函数。

## Why

[11 月 7 日调查](../../docs/investigations/261107-assess-rust-analyzer-user-patch.md)中的合法 Rust 输入产生错误的函数归属、参数数或复杂度。直接套用候选补丁还会漏报 Unicode 函数、移动起始行，并把 const 比较当作泛型。

## Outcome

使用 `functionMetrics` 检查这些 Rust 输入时，能按名称和 `fn` 起始行定位有正文的函数；参数数反映顶层签名，错误传播增加 CCN 而不增加嵌套深度。

## Scope

### Intended Change

修复 Rust reader 的签名、函数边界和原始字符串识别，将 Rust 的错误传播与三元运算分开；保留已有短路 ND。沿用现有产品私有分析器，不引入 Rust parser 或新的配置。

### Resulting Impacts

用户可观察到受影响函数的 Finding 数量、数值、位置或贡献变化。核对 waiver 所用身份、共享 GoLike 行为及其它语言的 ND；同步用户说明、本地来源偏差和测试映射，并验证真实构建与消费。

签名识别还须保留相邻函数：带紧凑泛型关联类型约束，或以普通 Rust 类型名 `interface` 作为返回类型时，当前函数与后续函数都应可定位。

## Success Criteria

- 十个历史样本逐项区分“修复、保留、既有缺口”，不以候选输出作统一期望；各样本预期见本计划 `design.md` 的对照表。
- 原始上游 oracle 与本地修正证据可分辨；来源 identity 可审计；实际 Node 消费构建包能观察到修正指标，而不只是在源码入口通过。
- 非实施者从实际 diff 反查计量、稳定说明和证据；未覆盖或未通过的边界在交接时列明。

## Affected Owners

[函数指标指南](../../docs/checks/function-metrics.md)、[scanner 实现](../../docs/development/scanner-dependencies.md)、[来源映射](../../docs/tooling/source-mapping.md)、[测试与 Case](../../docs/testing/strategy.md)、[候选包与外部消费](../../docs/tooling/package-lifecycle.md)。
