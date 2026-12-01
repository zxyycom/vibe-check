import {
  localPathComponent,
  type MarkdownLinkIntegrityReason,
  type MarkdownLocalResolution,
  type MarkdownSafeTargetDescriptor
} from "./local-resolution.ts";
import type { CompiledTargetPathRule, MatchedTargetPathRule } from "./target-path-rules.ts";
import type { MarkdownLinkOccurrence, MarkdownSourceRange } from "./markdown-parser.ts";

/** Markdown 引用 Finding 的完整原因集合。 */
export type MarkdownLinkFindingReason = MarkdownLinkIntegrityReason | "forbidden-target-path";

type ProjectTarget = Exclude<MarkdownSafeTargetDescriptor, { kind: "outside-project-root" }>;
type LinkFinding =
  | Readonly<{ reason: MarkdownLinkIntegrityReason; target: MarkdownSafeTargetDescriptor }>
  | Readonly<{
      reason: "forbidden-target-path";
      target: ProjectTarget;
      matchedRules: readonly MatchedTargetPathRule[];
    }>;

/** 一条本地 Markdown link finding supplemental Record 的 data。 */
export type MarkdownLinkFindingRecordData = LinkFinding &
  Readonly<{
    readonly occurrenceKind: "link" | "image";
    /**
     * 解码后文本的一基 line/column，end 为不包含的结束位置；column 按 UTF-16 code unit 计数。
     * @see [Markdown link 效果与结果](../../../docs/checks/markdown-link-validation.md#效果与结果)
     */
    readonly range: Readonly<{
      readonly end: Readonly<{ readonly column: number; readonly line: number }>;
      readonly start: Readonly<{ readonly column: number; readonly line: number }>;
    }>;
    readonly sourcePath: string;
  }>;

/** 一条 files policy 已选中但不受 Markdown Link 支持的输入 Finding。 */
export type MarkdownLinkInputRejectedRecordData = Readonly<{
  readonly blocking: false;
  readonly kind: "input-rejected";
  readonly path: string;
  readonly reason: "unsupported-file-type";
}>;

/** Markdown Link 发布的 link 或 input-rejection Record data。 */
export type MarkdownLinkValidationRecordData =
  | MarkdownLinkFindingRecordData
  | MarkdownLinkInputRejectedRecordData;

export interface MarkdownLinkRecordCandidate {
  readonly data: MarkdownLinkFindingRecordData;
  readonly id: string;
}

export interface MarkdownSourceReference {
  readonly sourcePath: string;
  readonly occurrenceIndex: number;
  readonly occurrence: MarkdownLinkOccurrence;
}

/** Keep integrity first; multiple path rules form just one additional Finding per occurrence. */
export function appendMarkdownLinkRecords(
  candidates: MarkdownLinkRecordCandidate[],
  reference: MarkdownSourceReference,
  resolution: MarkdownLocalResolution,
  rules: readonly CompiledTargetPathRule[] | undefined
): void {
  if (resolution.kind !== "finding" && resolution.kind !== "valid") return;
  const { target } = resolution;
  if (resolution.kind === "finding") {
    candidates.push(linkRecord(reference, { reason: resolution.reason, target }));
  }
  if (rules === undefined || target.kind === "outside-project-root") return;
  if (
    target.kind === "same-document" &&
    localPathComponent(reference.occurrence.rawDestination) === ""
  )
    return;
  const matchedRules = rules.filter(({ pattern }) => pattern.test(target.path)).map(({ id }) => id);
  if (matchedRules.length > 0) {
    candidates.push(
      linkRecord(reference, {
        reason: "forbidden-target-path",
        target,
        matchedRules: Object.freeze(matchedRules)
      })
    );
  }
}

function linkRecord(
  { sourcePath, occurrenceIndex, occurrence }: MarkdownSourceReference,
  finding: LinkFinding
): MarkdownLinkRecordCandidate {
  return Object.freeze({
    id: `source:${encodeURIComponent(sourcePath)}:occurrence:${occurrenceIndex + 1}:reason:${finding.reason}`,
    data: Object.freeze({
      ...finding,
      occurrenceKind: occurrence.kind,
      sourcePath,
      range: publicRange(occurrence.range)
    })
  });
}

export function buildMarkdownInputRejectedRecord(path: string): Readonly<{
  readonly data: MarkdownLinkInputRejectedRecordData;
  readonly id: string;
}> {
  return Object.freeze({
    data: Object.freeze({
      blocking: false,
      kind: "input-rejected",
      path,
      reason: "unsupported-file-type"
    }),
    id: `/input-rejected/${path}`
  });
}

function publicRange(range: MarkdownSourceRange): MarkdownLinkFindingRecordData["range"] {
  return Object.freeze({
    start: Object.freeze({ line: range.start.line, column: range.start.column }),
    end: Object.freeze({ line: range.end.line, column: range.end.column })
  });
}
