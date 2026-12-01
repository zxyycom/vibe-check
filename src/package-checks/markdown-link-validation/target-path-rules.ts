import { selectProjectPaths } from "../project-files/collection.ts";
import { localPathComponent, type MarkdownSafeTargetDescriptor } from "./local-resolution.ts";
import type { ResolvedMarkdownLinkValidationOptions } from "./options.ts";

type MatchedTargetPathRule = Readonly<{ groupId: string; ruleId: string }>;
export type TargetPathViolation = Readonly<{
  reason: "forbidden-target-path";
  target: Exclude<MarkdownSafeTargetDescriptor, { kind: "outside-project-root" }>;
  matchedRules: readonly MatchedTargetPathRule[];
}>;
export interface CompiledTargetPathRule {
  readonly id: MatchedTargetPathRule;
  readonly pattern: RegExp;
}

/** 只匹配 resolver 已授权公开的逻辑路径；原始地址仅用于区分显式自链与纯片段。 */
export function matchTargetPathViolation(
  rules: readonly CompiledTargetPathRule[] | undefined,
  target: MarkdownSafeTargetDescriptor,
  rawDestination: string
): TargetPathViolation | undefined {
  if (rules === undefined || target.kind === "outside-project-root") return undefined;
  if (target.kind === "same-document" && localPathComponent(rawDestination) === "")
    return undefined;
  const matchedRules = rules.filter(({ pattern }) => pattern.test(target.path)).map(({ id }) => id);
  return matchedRules.length === 0
    ? undefined
    : { reason: "forbidden-target-path", target, matchedRules: Object.freeze(matchedRules) };
}

/** Source membership uses the already accepted paths; group and rule order is independent of insertion. */
export function targetPathRulesBySource(
  sourcePaths: readonly string[],
  groups: ResolvedMarkdownLinkValidationOptions["targetPathGroups"]
): ReadonlyMap<string, readonly CompiledTargetPathRule[]> {
  const bySource = new Map<string, CompiledTargetPathRule[]>();
  if (groups === undefined) return bySource;
  for (const [groupId, group] of entriesById(groups)) {
    const rules = entriesById(group.rules).map(([ruleId, rule]) => ({
      id: Object.freeze({ groupId, ruleId }),
      pattern: new RegExp(rule.targetPattern, "u")
    }));
    for (const path of selectProjectPaths(sourcePaths, group.files)) {
      const selected = bySource.get(path);
      if (selected === undefined) {
        bySource.set(path, [...rules]);
      } else {
        for (const rule of rules) selected.push(rule);
      }
    }
  }
  return bySource;
}

function entriesById<T>(record: Readonly<Record<string, T>>): [string, T][] {
  return Object.entries(record).sort(([left], [right]) => {
    if (left < right) return -1;
    return left > right ? 1 : 0;
  });
}
