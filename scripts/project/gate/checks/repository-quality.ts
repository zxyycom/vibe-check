import { PROJECT_GATE_METRIC_FILES, PROJECT_GATE_SCOPE_FILES } from "../runtime/scope-files.ts";
import { withRepositoryMarkdownLinkFiles } from "./repository-markdown-link-files.ts";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  duplicateDetection,
  fileMetrics,
  functionMetrics,
  markdownLint,
  markdownLinkValidation,
  type DuplicateDetectionOptions,
  type FileMetricsOptions,
  type FunctionMetricsOptions,
  type MarkdownLintOptions,
  type MarkdownLinkValidationOptions
} from "@zxyycom/vibe-check";

const MISE_SCC_COMMAND_ENV = "VIBE_CHECK_SCC_CMD";
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const unavailableScannerDirectory = resolve(
  repositoryRoot,
  ".cache",
  "vibe-check",
  "unavailable-repository-quality-scanner"
);
const repositoryExcludedPatterns = [
  "**/.git",
  "**/.git/**",
  "**/archive/**",
  "**/target/**",
  "**/node_modules/**",
  "**/.venv/**",
  "**/.uv-cache/**",
  "**/.ruff_cache/**",
  "**/dist/**",
  "**/build/**",
  "**/vendor/**",
  "**/generated/**",
  "**/fixtures/**",
  "**/.cache/**",
  "**/cache/**",
  "**/artifacts/**",
  "**/.tmp/**",
  "**/.log/**"
].map((pattern) => `!${pattern}`);
const repositoryFileCodeLines = {
  lowDecisionTokenAllowance: { maximumCodeLines: 500, maximumDecisionTokens: 10 },
  maximum: 300
} as const;
const repositoryFunctionLimits = {
  codeLines: {
    lowComplexityAllowance: { cyclomaticComplexityBelow: 5, maximum: 150 },
    maximum: 50
  },
  cyclomaticComplexity: { maximum: 10 },
  nestingDepth: { maximum: 7 },
  parameters: { maximum: 5 }
} as const;
const lizardPortQualityExclusion = "src/package-checks/function-metrics/analyzer/**";
const productFunctionMetricTestExclusions = [
  "src/**/*.test.ts",
  "src/**/*.test-support.ts"
] as const;
const repositoryMarkdownLintRules = [
  "heading-increment",
  "no-reversed-links",
  "no-missing-space-atx",
  "fenced-code-language",
  "no-empty-links",
  "no-alt-text",
  "reference-links-images",
  "table-column-count"
] as const satisfies NonNullable<MarkdownLintOptions["rules"]>;

export interface RepositoryQualityCheckOptions {
  readonly includeGitMarkdownFiles?: boolean;
  readonly duplicateDetection: DuplicateDetectionOptions;
  readonly fileMetrics: Omit<FileMetricsOptions, "scanner">;
  readonly functionMetrics: FunctionMetricsOptions;
  readonly markdownLint: MarkdownLintOptions;
  readonly markdownLinkValidation: MarkdownLinkValidationOptions;
}

export interface RepositoryQualityChecks {
  readonly duplicateDetection: ReturnType<typeof duplicateDetection>;
  readonly fileMetrics: ReturnType<typeof fileMetrics>;
  readonly functionMetrics: ReturnType<typeof functionMetrics>;
  readonly markdownLint: ReturnType<typeof markdownLint>;
  readonly markdownLinkValidation: ReturnType<typeof markdownLinkValidation>;
}

export interface RepositoryQualityScannerCommands {
  readonly scc: string;
}

const repositoryMetricsOptions = {
  duplicateDetection: {
    codeAreas: {
      "product-source": {
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["product-source"].patterns,
            ...repositoryExcludedPatterns,
            `!${lizardPortQualityExclusion}`
          ]
        },
        minimumLines: 3,
        minimumTokens: 75
      },
      "schemas-examples": {
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["schemas-examples"].patterns,
            ...repositoryExcludedPatterns,
            "!docs/schemas/historical/**"
          ]
        },
        minimumLines: 3,
        minimumTokens: 150
      },
      "script-tests": {
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["script-tests"].patterns,
            ...repositoryExcludedPatterns
          ]
        },
        minimumLines: 3,
        minimumTokens: 100
      },
      "script-tooling": {
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["script-tooling"].patterns,
            ...repositoryExcludedPatterns
          ]
        },
        minimumLines: 3,
        minimumTokens: 75
      }
    },
    findingPolicy: "blocking"
  },
  fileMetrics: {
    codeAreas: {
      "docs-specs": {
        codeLines: repositoryFileCodeLines,
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["docs-specs"].patterns,
            ...repositoryExcludedPatterns,
            "!docs/examples/**",
            "!docs/investigations/_resources/**",
            "!docs/schemas/**"
          ]
        }
      },
      "product-source": {
        codeLines: repositoryFileCodeLines,
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["product-source"].patterns,
            ...repositoryExcludedPatterns,
            `!${lizardPortQualityExclusion}`
          ]
        }
      },
      "schemas-examples": {
        codeLines: repositoryFileCodeLines,
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["schemas-examples"].patterns,
            ...repositoryExcludedPatterns,
            "!docs/schemas/historical/**"
          ]
        }
      },
      "script-tooling": {
        codeLines: repositoryFileCodeLines,
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["script-tooling"].patterns,
            ...repositoryExcludedPatterns
          ]
        }
      }
    },
    findingPolicy: "blocking",
    findingWaivers: []
  },
  functionMetrics: {
    codeAreas: {
      "product-source": {
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["product-source"].patterns,
            ...repositoryExcludedPatterns,
            `!${lizardPortQualityExclusion}`,
            ...productFunctionMetricTestExclusions.map((pattern) => `!${pattern}`)
          ]
        },
        limits: repositoryFunctionLimits
      },
      "script-tooling": {
        files: {
          useDefaultExcludes: true,
          patterns: [
            ...PROJECT_GATE_METRIC_FILES["script-tooling"].patterns,
            ...repositoryExcludedPatterns
          ]
        },
        limits: repositoryFunctionLimits
      }
    },
    findingPolicy: "blocking",
    findingWaivers: [
      {
        identity: {
          functionName: "createProjectGateEntries",
          metric: "function-code-density",
          path: "scripts/project/gate/definition.ts",
          startLine: 212
        },
        reason:
          "Gate 的完整顺序 manifest 是低分支的声明清单；按行数拆分会隐藏 Check 顺序和选择，其他函数指标仍阻断。"
      }
    ]
  }
} as const;

/** Declares repository quality policy; current Markdown inputs are acquired during preparation. */
export function createRepositoryQualityOptions(projectRoot: string) {
  return {
    ...repositoryMetricsOptions,
    includeGitMarkdownFiles: true,
    markdownLint: {
      checkId: "markdown-lint",
      files: PROJECT_GATE_SCOPE_FILES.documentation,
      findingPolicy: "non-blocking",
      rules: repositoryMarkdownLintRules,
      cache: {
        enabled: true,
        directory: resolve(projectRoot, ".cache", "vibe-check", "markdown-lint-findings")
      }
    },
    markdownLinkValidation: {
      cache: {
        enabled: true,
        directory: resolve(projectRoot, ".cache", "vibe-check", "markdown-link-parse-facts")
      },
      files: {
        useDefaultExcludes: true,
        patterns: [
          ...PROJECT_GATE_SCOPE_FILES.documentation.patterns,
          ...repositoryExcludedPatterns
        ]
      },
      findingPolicy: "blocking",
      limits: { maxOccurrences: false, maxTargetReads: false },
      targetPathGroups: {
        "repository-markdown": {
          files: { patterns: ["**/*"], useDefaultExcludes: false },
          rules: {
            tmp: { targetPattern: "^tmp(?:/|$)", message: "请改链到随文档保存的稳定材料。" },
            cache: {
              targetPattern: "^\\.cache(?:/|$)",
              message: "请勿引用可清理的缓存；请改链到稳定证据。"
            },
            change: {
              targetPattern: "^changes/[a-z0-9]+(?:-[a-z0-9]+)*(?:/|$)",
              message: "请用 Change 名称和 `bun run change-plan -- show changes/<name>` 定位计划。"
            }
          }
        }
      }
    }
  } as const satisfies RepositoryQualityCheckOptions;
}

/** Resolves Gate-owned scanner commands without admitting ambient PATH fallbacks. */
export function repositoryQualityScannerCommands(
  environment: NodeJS.ProcessEnv = process.env
): RepositoryQualityScannerCommands {
  return Object.freeze({
    scc: absoluteScannerCommand(environment[MISE_SCC_COMMAND_ENV], MISE_SCC_COMMAND_ENV)
  });
}

/** Binds the root Definition's repository policy to its package Check constructors. */
export function createRepositoryQualityChecks(
  options: RepositoryQualityCheckOptions,
  scanners: RepositoryQualityScannerCommands = repositoryQualityScannerCommands()
): RepositoryQualityChecks {
  const links = markdownLinkValidation({
    ...options.markdownLinkValidation,
    displayName: "Repository scan: Markdown links"
  });
  return Object.freeze({
    duplicateDetection: duplicateDetection({
      ...options.duplicateDetection,
      displayName: "Repository scan: duplicate detection"
    }),
    fileMetrics: fileMetrics({
      ...options.fileMetrics,
      displayName: "Repository scan: file metrics",
      scanner: { executable: absoluteScannerCommand(scanners.scc, MISE_SCC_COMMAND_ENV) }
    }),
    functionMetrics: functionMetrics({
      ...options.functionMetrics,
      displayName: "Repository scan: function metrics"
    }),
    markdownLint: markdownLint({
      ...options.markdownLint,
      displayName: "Repository scan: Markdown lint"
    }),
    markdownLinkValidation:
      options.includeGitMarkdownFiles === true ? withRepositoryMarkdownLinkFiles(links) : links
  });
}

function absoluteScannerCommand(value: string | undefined, name: string): string {
  if (value !== undefined && isAbsolute(value)) return value;
  return resolve(unavailableScannerDirectory, name);
}
