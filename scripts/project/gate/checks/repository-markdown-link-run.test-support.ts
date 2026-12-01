import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { defineConfig, run, type ProjectDefinition } from "@zxyycom/vibe-check";
import { projectGateFlagControlledCheck } from "../runtime/eligibility.ts";
import { selectionFlags } from "../runtime/controls.ts";
import { defineProjectGateEntries } from "../runtime/entries.ts";
import {
  createRepositoryQualityChecks,
  createRepositoryQualityOptions
} from "./repository-quality.ts";

async function observeDefinition(
  root: string,
  definition: ProjectDefinition,
  flags: readonly string[] = []
) {
  const result = await run(definition, {
    projectRoot: root,
    flags,
    outputs: {
      diagnosticLogging: { enabled: false },
      machinePublication: { enabled: false },
      progressRendering: { enabled: false }
    }
  });
  assert.equal(result.kind, "completed");
  return {
    aggregate: result.aggregate,
    link: result.snapshot.checks.find(({ checkId }) => checkId === "markdown-link-validation")
      ?.outcome,
    lintStatus: result.snapshot.checks.find(({ checkId }) => checkId === "markdown-lint")?.outcome
      .status,
    messages: result.checkMessages.filter(({ checkId }) => checkId === "markdown-link-validation"),
    records: result.snapshot.records.map(({ data }) => [
      data.sourcePath,
      data.reason,
      data.matchedRules ?? null
    ])
  };
}

if (import.meta.main) {
  const [, , root, mode] = process.argv;
  assert.ok(root !== undefined && (mode === "paths" || mode === "selection"));
  const { markdownLint, markdownLinkValidation } = createRepositoryQualityChecks(
    createRepositoryQualityOptions(root)
  );
  if (mode === "paths") {
    const definition = defineConfig({ checks: [markdownLinkValidation] });
    const missing = await observeDefinition(root, definition);
    mkdirSync(join(root, "changes/removed-plan"));
    process.stdout.write(JSON.stringify([missing, await observeDefinition(root, definition)]));
  } else {
    const entries = defineProjectGateEntries([
      { check: markdownLint, presets: ["lint", "quality"], fast: false },
      { check: markdownLinkValidation, presets: ["quality"], fast: false }
    ]);
    const definition = defineConfig({ checks: entries.map(projectGateFlagControlledCheck) });
    const observations = [];
    for (const preset of ["lint", "quality"] as const) {
      observations.push(
        await observeDefinition(
          root,
          definition,
          selectionFlags({ kind: "focused", presets: [preset] })
        )
      );
    }
    process.stdout.write(JSON.stringify(observations));
  }
}
