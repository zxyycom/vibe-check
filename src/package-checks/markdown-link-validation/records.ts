import type {
  MarkdownLinkIntegrityReason,
  SettledMarkdownLocalResolution,
  MarkdownSafeTargetDescriptor
} from "./local-resolution.ts";
import {
  matchTargetPathViolation,
  type CompiledTargetPathRule,
  type TargetPathViolation
} from "./target-path-rules.ts";
import type { MarkdownLinkOccurrence, MarkdownSourceRange } from "./markdown-parser.ts";

/** Markdown 引用 Finding 的完整原因集合。 */
export type MarkdownLinkFindingReason = LinkFinding["reason"];

type LinkFinding =
  | Readonly<{ reason: MarkdownLinkIntegrityReason; target: MarkdownSafeTargetDescriptor }>
  | TargetPathViolation;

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
  resolution: SettledMarkdownLocalResolution,
  rules: readonly CompiledTargetPathRule[] | undefined
): void {
  if (resolution.kind !== "finding" && resolution.kind !== "valid") return;
  const { target } = resolution;
  if (resolution.kind === "finding") {
    candidates.push(linkRecord(reference, { reason: resolution.reason, target }));
  }
  const violation = matchTargetPathViolation(rules, target, reference.occurrence.rawDestination);
  if (violation !== undefined) candidates.push(linkRecord(reference, violation));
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
