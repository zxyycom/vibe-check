import assert from "node:assert/strict";
import { join } from "node:path";
import { defineConfig, run as packageRun } from "@zxyycom/vibe-check";

import { createRepositoryQualityChecks } from "./repository-quality.ts";

const qualitySourceFiles = {
  patterns: ["src/**/*.ts"]
};

async function runRepositoryQualityFixture(projectRoot: string) {
  const checks = createRepositoryQualityChecks(
    {
      duplicateDetection: {
        cache: { enabled: false },
        codeAreas: {
          source: {
            files: qualitySourceFiles,
            minimumLines: 3,
            minimumTokens: 75
          }
        },
        findingPolicy: "blocking",
        scanner: { command: { executable: join(projectRoot, "jscpd.mjs"), kind: "custom" } }
      },
      fileMetrics: {
        codeAreas: {
          source: {
            codeLines: {
              lowDecisionTokenAllowance: { maximumCodeLines: 500, maximumDecisionTokens: 10 },
              maximum: 300
            },
            files: qualitySourceFiles
          }
        },
        findingPolicy: "blocking"
      },
      functionMetrics: {
        codeAreas: {
          source: {
            files: qualitySourceFiles,
            limits: {
              codeLines: {
                lowComplexityAllowance: { cyclomaticComplexityBelow: 5, maximum: 150 },
                maximum: 50
              },
              cyclomaticComplexity: { maximum: 10 },
              nestingDepth: { maximum: 7 },
              parameters: { maximum: 5 }
            }
          }
        },
        findingPolicy: "blocking"
      },
      markdownLinkValidation: {
        files: { patterns: ["docs/**/*.md"] },
        findingPolicy: "blocking"
      },
      markdownLint: {
        files: { patterns: ["docs/**/*.md"] },
        findingPolicy: "non-blocking",
        rules: ["no-missing-space-atx"]
      }
    },
    { scc: join(projectRoot, "scc.mjs") }
  );
  // Check policy and the package's strict aggregate are the observations, not Gate root scheduling.
  return packageRun(defineConfig({ checks: Object.values(checks) }), {
    outputs: {
      diagnosticLogging: { enabled: false },
      machinePublication: { enabled: false },
      progressRendering: { enabled: false }
    },
    projectRoot
  });
}

if (import.meta.main) {
  const roots = process.argv.slice(2);
  assert.equal(roots.length, 2);
  const observations = [];
  for (const root of roots) {
    const result = await runRepositoryQualityFixture(root);
    assert.equal(result.kind, "completed");
    const lintOutcome = result.snapshot.checks.find(
      ({ checkId }) => checkId === "markdown-lint"
    )?.outcome;
    observations.push({
      aggregate: result.aggregate,
      statuses: Object.fromEntries(
        result.snapshot.checks.map(({ checkId, outcome }) => [checkId, outcome.status])
      ),
      recordCount: result.snapshot.records.length,
      lintRecords: result.snapshot.records
        .filter(({ checkId }) => checkId === "markdown-lint")
        .map(({ data }) => data),
      lintData: lintOutcome?.status === "passed" ? lintOutcome.data : null
    });
  }
  process.stdout.write(JSON.stringify(observations));
}
