import { selectProjectPaths } from "../project-files/collection.ts";
import type { ResolvedMarkdownLinkValidationOptions } from "./options.ts";

export type MatchedTargetPathRule = Readonly<{ groupId: string; ruleId: string }>;
export interface CompiledTargetPathRule {
  readonly id: MatchedTargetPathRule;
  readonly pattern: RegExp;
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
