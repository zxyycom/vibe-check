import {
  snapshotClosedPolicyRecord,
  snapshotExactClosedRecord
} from "../../data-boundary/closed-values.ts";
import { isPositiveSafeInteger } from "../../data-boundary/value-shapes.ts";
import { validProjectFileSelection } from "../project-files/configuration.ts";
import { validFindingPolicy } from "../code-quality-findings/policy.ts";
import { validMarkdownLinkCacheOptions } from "./cache-options.ts";
import type { ResolvedMarkdownLinkValidationOptions } from "./options.ts";
import { snapshotTargetPathGroups } from "./target-path-options.ts";

function boundedPositiveSafeInteger(value: unknown, maximum: number): value is number {
  return isPositiveSafeInteger(value) && value <= maximum;
}

export function validMarkdownLinkValidationOptions(
  value: unknown
): value is ResolvedMarkdownLinkValidationOptions {
  const options = snapshotClosedPolicyRecord(value, {
    optional: ["targetPathGroups"],
    required: [
      "files",
      "findingPolicy",
      "requireExistingTargets",
      "validateSameDocumentAnchors",
      "validateCrossDocumentAnchors",
      "rootExternalTargetMode",
      "requireNonEmptyDirectories",
      "cache",
      "limits"
    ]
  });
  return options !== undefined && validOptionFields(options);
}

function validOptionFields(options: Readonly<Record<string, unknown>>): boolean {
  return (
    validProjectFileSelection(options.files) &&
    (!Object.hasOwn(options, "targetPathGroups") ||
      snapshotTargetPathGroups(options.targetPathGroups) !== undefined) &&
    validFindingPolicy(options.findingPolicy) &&
    validAnchorValidationOptions(options) &&
    validMarkdownLinkCacheOptions(options.cache) &&
    validMarkdownLinkLimits(options.limits)
  );
}

function validAnchorValidationOptions(options: Readonly<Record<string, unknown>>): boolean {
  return (
    typeof options.requireExistingTargets === "boolean" &&
    typeof options.validateSameDocumentAnchors === "boolean" &&
    typeof options.validateCrossDocumentAnchors === "boolean" &&
    validRootExternalTargetMode(options.rootExternalTargetMode) &&
    typeof options.requireNonEmptyDirectories === "boolean"
  );
}

function validRootExternalTargetMode(value: unknown): boolean {
  return value === "ignore" || value === "report" || value === "validate";
}

function validMarkdownLinkLimits(value: unknown): boolean {
  const limits = snapshotExactClosedRecord(value, [
    "maxMarkdownBytes",
    "maxOccurrences",
    "maxTargetReads"
  ]);
  return (
    limits !== undefined &&
    boundedPositiveSafeInteger(limits.maxMarkdownBytes, 16_777_216) &&
    (limits.maxOccurrences === false || isPositiveSafeInteger(limits.maxOccurrences)) &&
    (limits.maxTargetReads === false || isPositiveSafeInteger(limits.maxTargetReads))
  );
}
