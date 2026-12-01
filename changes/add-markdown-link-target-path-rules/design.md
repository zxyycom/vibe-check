# Design

在现有 Markdown 引用上分别判断目标完整性和路径违规。项目定义规则，Check 拥有匹配、诊断与结算。

## Context

[现有解析器](../../docs/development/markdown-link-resolution.md)保留每处引用的位置，同一目标的观察可以复用。目前逐引用最多结算一个普通 Finding，[公开结果](../../docs/checks/markdown-link-validation.md#效果与结果)及其 parser 都使用这个上界。

## Goals / Non-Goals

覆盖现有解析器识别的本地链接和图片，包括引用式写法。策略检查的是文档写下的逻辑路径，不是文件访问控制；沿用现有解析语法和根外目标授权，不新增网络访问或 Markdown lint 规则。

## Decisions

### Intended Change

**配置**：新增可选 `targetPathGroups`，结构为组 ID → `{ files, rules }`；组内的规则 ID → `{ targetPattern, message? }`。例如：

```ts
const check = markdownLinkValidation({
  targetPathGroups: {
    guides: {
      files: { patterns: ["docs/guides/**/*.md"] },
      rules: {
        cache: { targetPattern: "^\\.cache(?:/|$)", message: "请改链到随文档保存的材料。" },
        internal: {
          targetPattern: "^internal/",
          message: ({ targetPath }) => `请用公开指南代替 ${targetPath}。`
        }
      }
    }
  }
});
```

- 顶层 `files` 决定接受检查的来源。组的 `files` 在其中按[共享文件选择](../../docs/guides/collecting-project-files.md#共享的-files-选择语义)取子集，显式提供 `patterns`，不扩大检查范围。组和规则 ID 是区分大小写的非空字符串；省略分组或空组映射表示关闭策略，每个声明的组至少有一条规则。
- `targetPattern` 是非空正则源字符串，按 JavaScript `u` 模式、区分大小写编译。无效正则或非法字段走现有 options 错误边界。配置容器取冻结快照；函数保留引用，不送入只接受 JSON 的规范化、Worker 或持久缓存。
- 对含显式文件或目录路径的引用，按现有解析和授权取得安全的仓库相对逻辑路径，再执行正则；统一用 `/`，不含查询串和片段。纯同页锚点照旧检查标题；没有可公开项目路径的目标照旧处理，不向配置函数交付原始地址或宿主路径。

**本仓库策略**：Gate 使用一个覆盖全部维护文档的阻断组。三类禁用目标是根目录 `tmp/`、`.cache/` 和 `changes/<name>` 本身及其后代，最后一类按 Change 的 kebab-case 名称匹配，是否仍存在不影响判定。`changes/` 根目录、随报告保存的稳定证据、正文以代码标明的操作路径不属于这些违规引用。活动计划用名称定位：`bun run change-plan -- show changes/<name>`。这些目录不是包的默认值。

Gate 在 Markdown Link 获准执行后收集来源：保留原范围，并补齐当前工作树中 Git 跟踪或未忽略的新 Markdown 普通文件（后缀与 Check 一致），包括归档及常规文档目录外的文件。两份清单取并集去重，转义为顶层 `files` 的精确路径，设 `useDefaultExcludes: false`。全仓组在这份已选清单内用 `{ patterns: ["**/*"], useDefaultExcludes: false }` 匹配。Git 或文件取得失败仅使这一项不可用；未选择 Markdown Link 时不读取这份清单。其他 Gate Checks 的来源不变。

### Resulting Impacts

**结果**：每处引用先保留原完整性结果，再追加至多一条 `forbidden-target-path` Finding；新 Record 在现有 link data 上增加 `matchedRules: [{ groupId, ruleId }]`，按组 ID、规则 ID 的稳定字典序排列。既有 Record 的 ID 和字段保持原样。正常结算时普通 Finding 上界变为引用数的两倍，拒绝输入另计；同一引用不重复计入 `occurrenceCount` 或 `targetReadCount`。取消或 I/O 不可用仍不发布部分普通结果。

**提示**：`message` 是非空文字或同步函数；函数只在呈现该 Finding 明细时调用，接收只读的 `{ groupId, ruleId, sourcePath, targetPath }`。在同一明细内按命中顺序呈现建议；省略、函数抛错或返回无效值时使用含规则标识的通用提示。断链的提示与级别保持原样。[现有明细上限](../../docs/guides/presenting-findings.md)按 Finding 而非规则条数计算；被省略的明细不调用函数，全部命中标识仍可从 Record 读取。

## Risks / Trade-offs

旧版 final-data parser 会拒绝部分多原因结果。保持五个计数字段，更新 parser 的上界，并在公开指南说明混用版本时的限制。正则和回调由可信项目配置提供；文案可能随检查输出发布。匹配与提示均不得触发额外目标读取或改变原授权结果。

## Open Questions

无阻塞实施的待决事项。
