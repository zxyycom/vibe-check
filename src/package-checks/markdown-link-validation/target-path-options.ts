import {
  snapshotClosedPolicyRecord,
  snapshotClosedRecord,
  snapshotExactClosedRecord
} from "../../data-boundary/closed-values.ts";
import { isNonEmptyString } from "../../data-boundary/value-shapes.ts";
import { snapshotCompleteProjectFileSelection } from "../project-files/configuration.ts";
import type { MarkdownLinkTargetPathRule, ResolvedMarkdownLinkTargetPathGroup } from "./options.ts";

type MessageCallback = Exclude<MarkdownLinkTargetPathRule["message"], string | undefined>;
export type TargetPathMessageCallbacks = ReadonlyMap<string, ReadonlyMap<string, MessageCallback>>;
type ResolvedRule = ResolvedMarkdownLinkTargetPathGroup["rules"][string];
type CaptureCallback = (groupId: string, ruleId: string, callback: MessageCallback) => void;

/** Constructor captures functions separately; replacement execution options must be pure data. */
export function snapshotTargetPathGroups(
  value: unknown,
  capture?: CaptureCallback
): Readonly<Record<string, ResolvedMarkdownLinkTargetPathGroup>> | undefined {
  const groups = snapshotClosedRecord(value);
  if (groups === undefined) return undefined;
  const entries: [string, ResolvedMarkdownLinkTargetPathGroup][] = [];
  for (const [groupId, input] of Object.entries(groups)) {
    if (groupId.length === 0) return undefined;
    const group = snapshotExactClosedRecord(input, ["files", "rules"]);
    if (group === undefined) return undefined;
    const files = snapshotCompleteProjectFileSelection(group.files);
    const rules = snapshotRules(group.rules, groupId, capture);
    if (files === undefined || rules === undefined) return undefined;
    entries.push([groupId, Object.freeze({ files, rules })]);
  }
  return Object.freeze(Object.fromEntries(entries));
}

function snapshotRules(value: unknown, groupId: string, capture: CaptureCallback | undefined) {
  const rules = snapshotClosedRecord(value);
  if (rules === undefined) return undefined;
  const entries: [string, ResolvedRule][] = [];
  for (const [ruleId, input] of Object.entries(rules)) {
    if (ruleId.length === 0) return undefined;
    const rule = snapshotRule(input, groupId, ruleId, capture);
    if (rule === undefined) return undefined;
    entries.push([ruleId, rule]);
  }
  return entries.length === 0 ? undefined : Object.freeze(Object.fromEntries(entries));
}

function snapshotRule(
  input: unknown,
  groupId: string,
  ruleId: string,
  capture: CaptureCallback | undefined
): ResolvedRule | undefined {
  const rule = snapshotClosedPolicyRecord(input, {
    required: ["targetPattern"],
    optional: ["message"]
  });
  if (rule === undefined || !isTargetPattern(rule.targetPattern)) return undefined;
  const { message, targetPattern } = rule;
  if (isTargetPathMessage(message)) return Object.freeze({ targetPattern, message });
  if (message !== undefined) {
    if (capture === undefined || !isMessageCallback(message)) return undefined;
    capture(groupId, ruleId, message);
  }
  return Object.freeze({ targetPattern });
}

export function resolveTargetPathPolicy(value: unknown) {
  const callbacks = new Map<string, Map<string, MessageCallback>>();
  if (value === undefined) return { groups: undefined, callbacks };
  const groups = snapshotTargetPathGroups(value, (groupId, ruleId, callback) => {
    const byRule = callbacks.get(groupId);
    if (byRule === undefined) callbacks.set(groupId, new Map([[ruleId, callback]]));
    else byRule.set(ruleId, callback);
  });
  return groups === undefined ? undefined : { groups, callbacks };
}

function isTargetPattern(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false;
  try {
    new RegExp(value, "u");
    return true;
  } catch {
    return false;
  }
}

function isMessageCallback(value: unknown): value is MessageCallback {
  return typeof value === "function";
}

export function isTargetPathMessage(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
