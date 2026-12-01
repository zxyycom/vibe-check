import { types } from "node:util";
import type { CheckMessage } from "../../check/check.ts";
import { presentCheckFindings } from "../../package-tools/finding-presentation/finding-presentation.ts";
import type {
  MarkdownLinkTargetPathMessageContext,
  ResolvedMarkdownLinkValidationOptions
} from "./options.ts";
import { isTargetPathMessage, type TargetPathMessageCallbacks } from "./target-path-options.ts";
import type { MarkdownLinkRecordCandidate } from "./records.ts";

const PRESENTED_FINDING_LIMIT = 10;

type PresentedMarkdownFinding =
  | Readonly<{ readonly kind: "link"; readonly candidate: MarkdownLinkRecordCandidate }>
  | Readonly<{ readonly kind: "input-rejected"; readonly path: string }>;

/** Projects completed Link findings without copying raw destinations into presentation. */
export function markdownFindingMessages(
  candidates: readonly MarkdownLinkRecordCandidate[],
  rejectedPaths: readonly string[],
  blocking: boolean,
  groups: ResolvedMarkdownLinkValidationOptions["targetPathGroups"],
  callbacks?: TargetPathMessageCallbacks
): readonly CheckMessage[] {
  const findings: PresentedMarkdownFinding[] = [
    ...candidates.map((candidate) => Object.freeze({ kind: "link" as const, candidate })),
    ...rejectedPaths.map((path) => Object.freeze({ kind: "input-rejected" as const, path }))
  ];
  return presentCheckFindings({
    findings,
    limit: PRESENTED_FINDING_LIMIT,
    message: (finding) => {
      if (finding.kind === "input-rejected") {
        return Object.freeze({
          code: "finding-detail",
          level: "warning" as const,
          message: `${finding.path}: selected input is not a supported Markdown source.`
        });
      }
      const data = finding.candidate.data;
      const { occurrenceKind, range, reason, sourcePath } = data;
      const detail = `${sourcePath}:${range.start.line}:${range.start.column} ${occurrenceKind}: ${reason}.`;
      const suggestions =
        reason === "forbidden-target-path"
          ? data.matchedRules.map(({ groupId, ruleId }) =>
              targetPathSuggestion(
                Object.freeze({ groupId, ruleId, sourcePath, targetPath: data.target.path }),
                groups,
                callbacks
              )
            )
          : [];
      return Object.freeze({
        code: "finding-detail",
        level: blocking ? ("error" as const) : ("warning" as const),
        message: [detail, ...suggestions].join(" ")
      });
    },
    omittedMessage: ({ omittedCount, omittedFindings }) =>
      Object.freeze({
        code: "findings-omitted",
        level: omittedFindings.some((finding) => finding.kind === "link" && blocking)
          ? ("error" as const)
          : ("warning" as const),
        message: `${omittedCount} additional Markdown link finding(s) were not shown; inspect this Check's Records for the complete set.`
      })
  });
}

function targetPathSuggestion(
  context: MarkdownLinkTargetPathMessageContext,
  groups: ResolvedMarkdownLinkValidationOptions["targetPathGroups"],
  callbacks: TargetPathMessageCallbacks | undefined
): string {
  const { groupId, ruleId } = context;
  const message = groups?.[groupId]?.rules[ruleId]?.message;
  if (message !== undefined) return message;
  const callback = callbacks?.get(groupId)?.get(ruleId);
  if (callback !== undefined) {
    try {
      const result: unknown = callback(context);
      if (isTargetPathMessage(result)) return result;
      if (types.isPromise(result)) {
        // Observe a real Promise without reading its possibly overridden .then or waiting for it.
        // oxlint-disable-next-line typescript/no-floating-promises -- The intrinsic then receives a rejection handler.
        void Promise.prototype.then.call(result, undefined, () => undefined);
      }
    } catch {
      // A failing suggestion cannot change the matched rule or disclose the exception.
    }
  }
  return `Choose a target allowed by rule ${groupId}/${ruleId}.`;
}
