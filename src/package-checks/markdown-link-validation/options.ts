import type { PackageCheckAuthoringOptions } from "../check-authoring.ts";
import type {
  ProjectFileSelection,
  ProjectFileSelectionOptions
} from "../project-files/configuration.ts";
import type { FindingPolicy } from "../code-quality-findings/policy.ts";

export type MarkdownRootExternalTargetMode = "ignore" | "report" | "validate";

/** 调用方显式拥有的 Link-private parse-facts local cache policy。 */
type MarkdownLinkValidationCacheOptions =
  | Readonly<{ readonly enabled: false }>
  | Readonly<{
      readonly enabled: true;
      readonly directory: string;
      /** 首次读取的 cache 文件超过此字节数时提醒；省略为 16 MiB，不是容量限制。 */
      readonly warnAboveBytes?: number;
    }>;

/** 可省略的 Markdown validation work limits。 */
export interface MarkdownLinkValidationLimitOptions {
  readonly maxMarkdownBytes?: number;
  /** 全部引用数预算；false 关闭，省略为 10,000，数字须为正安全整数。 */
  readonly maxOccurrences?: number | false;
  /** 逻辑目标引用预算（含节点复用）；false 关闭，省略为 1,000。 */
  readonly maxTargetReads?: number | false;
}

/** 一条命中规则的提示上下文；路径均为可公开的项目相对路径。 */
export interface MarkdownLinkTargetPathMessageContext {
  readonly groupId: string;
  readonly ruleId: string;
  readonly sourcePath: string;
  readonly targetPath: string;
}

/** 对显式本地目标逻辑路径使用区分大小写的 Unicode 正则。 */
export interface MarkdownLinkTargetPathRule {
  readonly targetPattern: string;
  /** 仅在呈现本条 Finding 明细时求值；省略或回调失败时使用通用建议。 */
  readonly message?: string | ((context: MarkdownLinkTargetPathMessageContext) => string);
}

/** 在已选来源的子集内启用一组目标路径规则，不额外收集文件。 */
export interface MarkdownLinkTargetPathGroup {
  readonly files: ProjectFileSelection;
  readonly rules: Readonly<Record<string, MarkdownLinkTargetPathRule>>;
}

export interface ResolvedMarkdownLinkTargetPathGroup {
  readonly files: ProjectFileSelection;
  readonly rules: Readonly<Record<string, Readonly<{ targetPattern: string; message?: string }>>>;
}

/** `markdownLinkValidation(options?)` 接受的可省略 authoring policy。 */
export interface MarkdownLinkValidationOptions<
  Id extends string = string
> extends PackageCheckAuthoringOptions<Id> {
  /** 参与本 Check 的 Markdown source selection；省略字段使用 package defaults。 */
  readonly files?: ProjectFileSelectionOptions;
  /** 按区分大小写的组 ID、规则 ID 声明路径约束；省略或空映射不限制目标路径。 */
  readonly targetPathGroups?: Readonly<Record<string, MarkdownLinkTargetPathGroup>>;
  /** local-reference finding 是否使本 Check failed；省略时为 non-blocking。 */
  readonly findingPolicy?: FindingPolicy;
  /** `false` 时不报告 `missing-target`；缺失目标仍可能违反目标路径规则。 */
  readonly requireExistingTargets?: boolean;
  /** 是否检查 `#anchor` 对当前 Markdown 文档标题的引用。 */
  readonly validateSameDocumentAnchors?: boolean;
  /** 是否检查直接指向的 Markdown 文件中的 `#anchor`。 */
  readonly validateCrossDocumentAnchors?: boolean;
  /** root 外本机目标的授权模式；不授权网络请求。 */
  readonly rootExternalTargetMode?: MarkdownRootExternalTargetMode;
  /** 是否将空目录目标视为 finding。 */
  readonly requireNonEmptyDirectories?: boolean;
  /** 每次运行的 Markdown 内容、occurrence 和 direct target work 上限。 */
  readonly limits?: MarkdownLinkValidationLimitOptions;
  /**
   * 显式启用的、调用方拥有的 Link parse-facts persistent cache。省略时关闭；enabled directory 必须 absolute、可信且可删除。
   * 本 Check 只在其中使用 `markdown-link-parse-facts-v1.jsonl` 保存 source-derived facts；调用方负责容量和删除，且不提供
   * confidentiality、automatic cleanup、concurrency 或 durability guarantees。cache 不可用时 fresh-parse；容量提醒只增加 warning message，不改变链接结算。
   */
  readonly cache?: MarkdownLinkValidationCacheOptions;
}

/** `markdown-link-validation` execution 消费的完整、冻结 options。 */
export interface ResolvedMarkdownLinkValidationOptions {
  readonly files: ProjectFileSelection;
  /** 仅保留规则与静态提示；构造时绑定的函数不进入 JSON options。 */
  readonly targetPathGroups?: Readonly<Record<string, ResolvedMarkdownLinkTargetPathGroup>>;
  readonly findingPolicy: FindingPolicy;
  readonly requireExistingTargets: boolean;
  readonly validateSameDocumentAnchors: boolean;
  readonly validateCrossDocumentAnchors: boolean;
  readonly rootExternalTargetMode: MarkdownRootExternalTargetMode;
  readonly requireNonEmptyDirectories: boolean;
  readonly cache: MarkdownLinkValidationCacheOptions;
  readonly limits: Readonly<{
    readonly maxMarkdownBytes: number;
    readonly maxOccurrences: number | false;
    readonly maxTargetReads: number | false;
  }>;
}
