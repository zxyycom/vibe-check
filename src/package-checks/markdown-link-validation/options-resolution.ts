import { canonicalizeJsonObject } from "../../data-boundary/canonical-data.ts";
import {
  hasRequiredAndOptionalRecordKeys,
  snapshotClosedRecord
} from "../../data-boundary/closed-values.ts";
import {
  resolveProjectFileSelection,
  snapshotProjectFileSelection
} from "../project-files/configuration.ts";
import { DEFAULT_FINDING_POLICY, resolveFindingPolicy } from "../code-quality-findings/policy.ts";
import { resolveMarkdownLinkCacheOptions } from "./cache-options.ts";
import type { ResolvedMarkdownLinkValidationOptions } from "./options.ts";
import { resolveTargetPathPolicy, type TargetPathMessageCallbacks } from "./target-path-options.ts";
import { validMarkdownLinkValidationOptions } from "./options-validation.ts";

const DEFAULT_LIMITS = Object.freeze({
  maxMarkdownBytes: 1_048_576,
  maxOccurrences: 10_000,
  maxTargetReads: 1_000
});
const DEFAULT_FILES = Object.freeze({
  patterns: Object.freeze(["**/*.[mM][dD]", "**/*.[mM][aA][rR][kK][dD][oO][wW][nN]"])
});

/** 将可省略 Markdown link policy 物化为完整、冻结的 execution options。 */
export function resolveMarkdownLinkValidationOptions(value: unknown):
  | Readonly<{
      options: ResolvedMarkdownLinkValidationOptions;
      callbacks: TargetPathMessageCallbacks;
    }>
  | undefined {
  const input = snapshotClosedRecord(value);
  if (!isMarkdownLinkValidationInput(input)) return undefined;
  const limits = resolvedLimits(input.limits);
  const files = resolvedFiles(input.files);
  const findingPolicy = resolveFindingPolicy(input.findingPolicy, DEFAULT_FINDING_POLICY);
  const cache = resolveMarkdownLinkCacheOptions(input.cache);
  if (
    limits === undefined ||
    files === undefined ||
    findingPolicy === undefined ||
    cache === undefined
  )
    return undefined;
  const policy = resolveTargetPathPolicy(input.targetPathGroups);
  if (policy === undefined) return undefined;
  const candidate = canonicalizeJsonObject({
    ...targetIntegrityOptions(input),
    files,
    findingPolicy,
    limits,
    cache,
    ...(policy.groups === undefined ? {} : { targetPathGroups: policy.groups })
  });
  return candidate !== undefined && validMarkdownLinkValidationOptions(candidate)
    ? { options: candidate, callbacks: policy.callbacks }
    : undefined;
}

function targetIntegrityOptions(input: Readonly<Record<string, unknown>>) {
  return {
    requireExistingTargets:
      input.requireExistingTargets === undefined ? true : input.requireExistingTargets,
    validateSameDocumentAnchors:
      input.validateSameDocumentAnchors === undefined ? true : input.validateSameDocumentAnchors,
    validateCrossDocumentAnchors:
      input.validateCrossDocumentAnchors === undefined ? true : input.validateCrossDocumentAnchors,
    rootExternalTargetMode:
      input.rootExternalTargetMode === undefined ? "report" : input.rootExternalTargetMode,
    requireNonEmptyDirectories:
      input.requireNonEmptyDirectories === undefined ? false : input.requireNonEmptyDirectories
  };
}

function isMarkdownLinkValidationInput(
  input: Readonly<Record<string, unknown>> | undefined
): input is Readonly<Record<string, unknown>> {
  return (
    input !== undefined &&
    hasRequiredAndOptionalRecordKeys(input, {
      optional: [
        "files",
        "targetPathGroups",
        "findingPolicy",
        "requireExistingTargets",
        "validateSameDocumentAnchors",
        "validateCrossDocumentAnchors",
        "rootExternalTargetMode",
        "requireNonEmptyDirectories",
        "cache",
        "limits"
      ],
      required: []
    })
  );
}

function resolvedFiles(value: unknown) {
  return value === undefined
    ? snapshotProjectFileSelection(DEFAULT_FILES)
    : resolveProjectFileSelection(value, DEFAULT_FILES);
}

function resolvedLimits(value: unknown): Readonly<Record<string, unknown>> | undefined {
  if (value === undefined) return DEFAULT_LIMITS;
  const limits = snapshotClosedRecord(value);
  if (
    limits === undefined ||
    !hasRequiredAndOptionalRecordKeys(limits, {
      optional: ["maxMarkdownBytes", "maxOccurrences", "maxTargetReads"],
      required: []
    })
  ) {
    return undefined;
  }
  return Object.freeze({
    maxMarkdownBytes:
      limits.maxMarkdownBytes === undefined
        ? DEFAULT_LIMITS.maxMarkdownBytes
        : limits.maxMarkdownBytes,
    maxOccurrences:
      limits.maxOccurrences === undefined ? DEFAULT_LIMITS.maxOccurrences : limits.maxOccurrences,
    maxTargetReads:
      limits.maxTargetReads === undefined ? DEFAULT_LIMITS.maxTargetReads : limits.maxTargetReads
  });
}
