# Proposal

为 `markdownLinkValidation` 增加可选的目标路径规则；本仓库用它阻止文档依赖会被删除的材料。

## Why

缓存文件今天存在，断链检查就可能通过；读者清理缓存或在另一份工作区打开链接时，证据却已消失。具体 Change 目录也会在结项时删除。能否引用一个目标，与它现在能否打开，是两个问题。

## Outcome

项目按来源文件分组，为每条目标路径规则配置修复提示。同一引用既违规又断链时，读者能分别看到两个原因。本仓库所有维护的 Markdown 均受约束，包括调查报告和 Change 文档。

## Scope

### Intended Change

随包 Check 负责识别引用、匹配项目配置并报告问题；仓库 Gate 负责文档范围和禁用目标。产品默认不附带仓库目录策略。

### Resulting Impacts

公开结果需容纳一次引用产生两条 Finding。仓库导航以 Change 名称和查询入口替代指向活动目录的链接。

## Success Criteria

- 不配置路径规则时，现有检查结果和 Record 身份不变；配置后，文件存在也能报告路径违规。
- 两个组命中同一引用时保留各自命中依据；提示可为固定文字或同步函数，不改变匹配结果。
- 对全仓维护文档核验：禁用目标没有来源豁免，引用稳定材料及同页锚点仍可用。

## Affected Owners

- [Markdown Link 指南](../../docs/checks/markdown-link-validation.md)：公开配置、Records、计数与兼容性；[解析与授权](../../docs/development/markdown-link-resolution.md)：逐引用判定和 I/O 边界。
- [Gate 仓库质量配置](../../docs/tooling/gate-repository-quality.md)：本仓库启用的规则和来源集合；[Change 协调](../../docs/governance/change-coordination.md)：活动计划的查找方式。
