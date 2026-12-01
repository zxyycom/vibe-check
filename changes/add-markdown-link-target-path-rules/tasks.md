# Tasks

先核对实施依据，再完成随包能力和 Gate 接线；仓库导航可单独验证。

## Readiness

- [x] 0.1 已核对 options 的 JSON 边界、逐引用结算、Record 身份、公开 parser 和 Gate 配置入口；设计分别给出回调保存、双原因计数与来源选择的实施契约。
- [x] 0.2 已核对仓库输入：交接时原 Check 的 424 个来源均在 700 份维护文档中；对完整清单运行现有链接检查，零 Finding。三个禁区的根路径、后代及近似名称已用正反例区分。
- [x] 0.3 已按实际 diff 独立复核职责、示例、导航与验收范围；已纠正规则组默认排除可能漏检已跟踪文档的问题，见 2.2。

## Implementation

- [ ] 1.1 在 `src/package-checks/markdown-link-validation/` 完成分组 options、逐来源匹配与配置验证；保留函数引用及无规则用法。公开入口类型与 Check 指南同步。
- [ ] 1.2 扩展逐引用结算、Record、final-data parser 和有限明细呈现；同步解析与授权文档，保留既有 Record 和缓存边界。
- [ ] 1.3 在 `scripts/project/gate/` 接入全仓输入与三类禁用目标，沿用既有阻断策略和解析缓存；由 Gate 质量配置文档定义实际范围，同步[Gate 选择摘要](../../docs/tooling/project-gate.md#自动与显式义务)，区分 Markdown Link 和 lint 的来源。
- [x] 1.4 已迁移协调页 10 处、跨 Change 设计 2 处入链。10 个不同的名称均已通过 `change-plan show` 复核；全仓按目标路径独立复扫，三个禁区均为零命中。

## Verification

- [ ] 2.1 用 Check 的定向测试验收分组重叠与未命中、静态与函数提示、无效回退、超限省略、已有或缺失目标、同页锚点、根外目标及默认兼容。缺失且违规则为一次引用、两条不同原因的 Record；旧结果和新边界均由 parser 用例验证。
- [ ] 2.2 用 Gate 配置测试验收调查、归档、点目录、新文档、同名非禁区和已删除 Change；用受默认排除的已跟踪 Markdown 证明它既被选中，也会触发路径违规。对真实清单运行启用规则的 Check，核对来源、违规数及完整性结果；按[Case 流程](../../docs/testing/case-maintenance.md#修改流程)闭合受影响的测试证据。
- [ ] 2.3 验证公开类型与外部调用示例、文档链接、实际 Gate 接线；由非实施者按真实实现 diff 反查公开承诺及内部说明，记录实际通过范围。
