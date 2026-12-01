import { COMMAND_CHECK_TYPE_ACCEPTANCE_SOURCE } from "./command-check-type-acceptance.ts";
import { CHECK_OPTIONS_TYPE_ACCEPTANCE_SOURCE } from "./check-options-type-acceptance.ts";
import { CUSTOM_ADMISSION_STRATEGY_TYPE_ACCEPTANCE_SOURCE } from "./custom-admission-strategy-type-acceptance.ts";
import { CHECK_HANDOFF_TYPE_ACCEPTANCE_SOURCE } from "./handoff-type-acceptance.ts";
import { DATA_BOUNDARY_TYPE_ACCEPTANCE_SOURCE } from "./data-boundary-type-acceptance.ts";
import { PROJECT_CHANGES_TYPE_ACCEPTANCE_SOURCE } from "./project-changes-type-acceptance.ts";
import { MARKDOWN_LINT_TYPE_ACCEPTANCE_SOURCE } from "./markdown-lint-type-acceptance.ts";
import { FINDING_WAIVER_TYPE_ACCEPTANCE_SOURCE } from "./finding-waiver-type-acceptance.ts";
import {
  MAINTENANCE_REMINDERS_TYPE_ACCEPTANCE_SOURCE,
  PACKAGE_CHECK_CONSTRUCTOR_TYPE_ACCEPTANCE_SOURCE
} from "./package-check-constructor-options-type-acceptance.ts";
import { CURRENT_PUBLIC_CONTRACT } from "../../public-api-inventory.ts";

/** Consumer-owned strict compiler configuration, using the locked Node type materials. */
export function externalConsumerTypecheckConfig(packageImport: string): string {
  return `${JSON.stringify(
    {
      compilerOptions: {
        allowImportingTsExtensions: true,
        module: "nodenext",
        moduleResolution: "nodenext",
        exactOptionalPropertyTypes: true,
        noUncheckedIndexedAccess: true,
        noEmit: true,
        strict: true,
        target: "esnext",
        types: ["node"],
        verbatimModuleSyntax: true
      },
      include: [
        "public-imports.ts",
        "docs/examples/package-api/*.ts",
        `node_modules/${packageImport}/docs/examples/artifacts/mixed-outcomes/definition.ts`
      ]
    },
    null,
    2
  )}\n`;
}

const PUBLIC_TYPE_IMPORTS_MARKER = "__VIBE_CHECK_PUBLIC_TYPE_IMPORTS__";
export function externalConsumerPublicImports(): string {
  const typeImports = Object.values(CURRENT_PUBLIC_CONTRACT.types)
    .sort((left, right) => left.localeCompare(right))
    .map((name) => `  type ${name}`)
    .join(",\n");
  return PUBLIC_IMPORTS_TEMPLATE.replace(PUBLIC_TYPE_IMPORTS_MARKER, typeImports);
}

const PUBLIC_IMPORTS_TEMPLATE = `import {
  cacheJsonByKey,
  canonicalizeJsonObject,
  canonicalizeJsonValue,
  canonicalJsonBytes,
  canonicalJsonText,
  collectProjectFiles,
  commandCheck,
  createAdmissionGraph,
  createLearnedCriticalPathStrategy,
  createProjectFileRegionIndex,
  debugChangeFlags,
  formatChangeFlagDebugReport,
  defineAdmissionPolicy,
  defineContextCallback,
  defineCheck,
  defineConfig,
  defaultProjectFileSelection,
  duplicateDetection,
  fileMetrics,
  functionMetrics,
  markdownLint,
  markdownLinkValidation,
  inherit,
  maintenanceReminders,
  jsonSchemaValidation,
  jsonValidation,
  parseDuplicateDetectionData,
  parseFileMetricsData,
  parseFunctionMetricsData,
  parseJsonSchemaValidationData,
  parseJsonValidationData,
  parseMaintenanceRemindersData,
  parseMarkdownLinkValidationData,
  presentCheckFindings,
  reconcileFindingWaivers,
  run,
  secretDetection,
  snapshotClosedArray,
  snapshotExactClosedRecord,
  parseSecretDetectionData,
__VIBE_CHECK_PUBLIC_TYPE_IMPORTS__
} from "${CURRENT_PUBLIC_CONTRACT.packageImport}";

function isCacheRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const cacheOptions: CacheJsonByKeyOptions<{ readonly count: number }> = {
  compute: () => ({ count: 1 }),
  directory: "/tmp/isolated-vibe-check-cache",
  key: "type-acceptance",
  namespace: "isolated.consumer",
  parse: (value) => {
    if (!isCacheRecord(value) || typeof value.count !== "number") {
      throw new TypeError("cache value is invalid");
    }
    return { count: value.count };
  },
  version: "1"
};
const cacheResult: Promise<CacheJsonByKeyResult<{ readonly count: number }>> = cacheJsonByKey(cacheOptions);
${DATA_BOUNDARY_TYPE_ACCEPTANCE_SOURCE}
const debugOptions: DebugChangeFlagsOptions = {
  projectRoot: ".", selection: { patterns: ["**/*"] }, regions: { source: { patterns: ["src/**"] } }
};
const debugReport: ChangeFlagDebugReport = debugChangeFlags(debugOptions);
const debugFlags: readonly string[] | undefined = debugReport.flagsForFile("src/a.ts");
const debugFiles: readonly string[] | undefined = debugReport.filesForFlag("vibe-check:change:source");
const debugText: string = formatChangeFlagDebugReport(debugReport);
// @ts-expect-error tool options require an explicit root.
debugChangeFlags({ selection: { patterns: [] }, regions: { source: { patterns: [] } } });
// @ts-expect-error file results are readonly.
debugReport.files.push({ path: "a", flags: [], hitCount: 0 });
// @ts-expect-error range metadata is readonly.
debugReport.scope.patterns.push("extra");
// @ts-expect-error region arrays are readonly.
debugReport.regions[0]?.files.push("a");
// @ts-expect-error closed region type has no members mode.
debugChangeFlags({ ...debugOptions, regions: { source: { files: ["a"] } } });
${FINDING_WAIVER_TYPE_ACCEPTANCE_SOURCE}
const asyncCacheParser = async (_value: unknown) => ({ count: 1 });
cacheJsonByKey({
  compute: () => ({ count: 1 }),
  directory: "/tmp/isolated-vibe-check-cache",
  key: "async-parser-rejection",
  namespace: "isolated.consumer",
  // @ts-expect-error cache payload parsing must synchronously return a non-thenable value.
  parse: asyncCacheParser,
  version: "1"
});

const directCheck = defineCheck({
  admissionPriority: 2,
  checkId: "isolated-public-import",
  displayName: "Isolated public import",
  execute: defineContextCallback("check.execute", { contextNeeds: ["project", "records"], callback: (_options, context) => {
    const selected = context.project.flags.includes("isolated-consumer");
    context.records.report({ id: "selection" }, { selected });
    return selected
      ? { status: "passed", data: { selected } }
      : { status: "failed", data: { selected } };
  } })
});
${COMMAND_CHECK_TYPE_ACCEPTANCE_SOURCE}
${CHECK_HANDOFF_TYPE_ACCEPTANCE_SOURCE}
${CHECK_OPTIONS_TYPE_ACCEPTANCE_SOURCE}
interface ChangedFilesData {
  readonly files: readonly string[];
  readonly version: 1;
}

const sourceFiles: ProjectFileSelection = {
  ...defaultProjectFileSelection,
  patterns: ["src/**/*.ts", "!**/fixtures/**"]
};

const selectedProjectFiles: readonly string[] = collectProjectFiles({
  projectRoot: ".",
  selection: sourceFiles
});

const changedFilesData: ChangedFilesData = {
  files: ["src/duplicate-a.ts", "src/duplicate-b.ts"],
  version: 1
};

const changedFiles = defineCheck({
  checkId: "isolated-changed-files",
  displayName: "Isolated changed files",
  parseData(data): ChangedFilesData {
    if (
      data.version !== 1 ||
      !Array.isArray(data.files) ||
      !data.files.every((value): value is string => typeof value === "string")
    ) {
      throw new TypeError("Unsupported isolated changed-files data");
    }
    return { files: data.files, version: 1 };
  },
  execute: () => ({
    status: "passed",
    data: changedFilesData
  })
});

const asyncChangedFilesParser = async (
  _data: Readonly<Record<string, unknown>>
): Promise<ChangedFilesData> => changedFilesData;
defineCheck({
  checkId: "isolated-async-provider",
  displayName: "Isolated async provider",
  execute: () => ({ status: "passed", data: changedFilesData }),
  // @ts-expect-error emitted provider declarations require a synchronous parser.
  parseData: asyncChangedFilesParser
});

const changedFilesConsumer = defineCheck({
  checkId: "isolated-changed-files-consumer",
  displayName: "Isolated changed-files consumer",
  observes: [changedFiles.checkId],
  execute: defineContextCallback("check.execute", { contextNeeds: ["dependencies"], callback: (_options, { dependencies }) => {
    if (!directRelationIds(dependencies).includes(changedFiles.checkId)) {
      return { status: "unavailable", reason: { code: "changed-files-data-not-declared" } };
    }
    const observation = dependencies.list().find(({ checkId }) => checkId === changedFiles.checkId);
    if (
      observation === undefined ||
      (observation.outcome.status !== "passed" && observation.outcome.status !== "failed")
    ) {
      return { status: "unavailable", reason: { code: "changed-files-data-unavailable" } };
    }
    const parsedChangedFiles = changedFiles.parseData(observation.outcome.data);
    return observation.outcome.status === "passed"
      ? { status: "passed", data: { fileCount: parsedChangedFiles.files.length } }
      : { status: "failed", data: { fileCount: parsedChangedFiles.files.length } };
  } })
});

${PROJECT_CHANGES_TYPE_ACCEPTANCE_SOURCE}
function directRelationIds(dependencies: CheckDependencies): readonly string[] {
  return dependencies.list().map((observation) => observation.checkId);
}

const jsonSchemaIdentityMode: JsonSchemaIdentityMode = "require-match";
const jsonSchemaIdentity: JsonSchemaIdentity = { mode: jsonSchemaIdentityMode };
const jsonSchemaReferenceSources: readonly JsonSchemaReferenceSource[] = [
  { catalog: "json-schema-2020-12", kind: "bundled" }
];
const jsonSchemaReferenceResolution: JsonSchemaReferenceResolution = {
  mode: "allowlisted",
  sources: jsonSchemaReferenceSources
};
const jsonSchemaResources: readonly RegisteredJsonSchema[] = [
  { id: "isolated-schema", path: "schemas/isolated.json" }
];
const jsonSchemaBindings: readonly JsonSchemaInstanceBinding[] = [
  {
    id: "isolated-instance-binding",
    instancePath: "instances/isolated.json",
    schemaId: "isolated-schema"
  }
];
const configuredJsonSchemaCheck = jsonSchemaValidation({
  bindings: jsonSchemaBindings,
  referenceResolution: jsonSchemaReferenceResolution,
  schemaIdentity: jsonSchemaIdentity,
  schemas: jsonSchemaResources
});
${PACKAGE_CHECK_CONSTRUCTOR_TYPE_ACCEPTANCE_SOURCE}
${MARKDOWN_LINT_TYPE_ACCEPTANCE_SOURCE}
function inspectMarkdownLinkRecord(record: MarkdownLinkValidationRecordData): string {
  if (record.reason === "forbidden-target-path") {
    // A policy finding always has a public project path and its complete rule matches.
    return record.target.path + record.matchedRules.map(({ groupId, ruleId }) => groupId + ":" + ruleId).join(",");
  }
  // @ts-expect-error integrity and rejection Records do not carry matched policy rules.
  void record.matchedRules;
  return record.reason;
}
void inspectMarkdownLinkRecord;

const disabledOutput: RunOutputStatus = { enabled: false, status: "disabled" };

function outputParticipantNames(outputs: RunOutputStatuses): readonly string[] {
  return Object.entries(outputs)
    .filter(([, output]) => output.status !== disabledOutput.status)
    .map(([name]) => name);
}

const secretCheck = secretDetection({
  files: { patterns: ["src/**/*.ts"] }
});
const secretData: SecretDetectionFinalData = parseSecretDetectionData({
  coverageGapCount: 0,
  findingCount: 0,
  scannedFileCount: 0,
  selectedFileCount: 0,
  waivedFindingCount: 0
});

const definition: ProjectDefinition = defineConfig({
  checks: [
    duplicateDetection({
      codeAreas: {
        source: {
          files: {
            ...sourceFiles,
            useDefaultExcludes: false
          }
        }
      }
    }),
    isolatedPrimaryFileMetrics,
    isolatedSecondaryFileMetrics,
    isolatedFunctionMetrics,
    markdownLinkValidation({
      cache: { enabled: true, directory: "/tmp/isolated-markdown-link-parse-cache" },
      limits: { maxOccurrences: false, maxTargetReads: false },
      targetPathGroups: {
        docs: {
          files: { patterns: ["docs/**/*.md"] },
          rules: { generated: {
            targetPattern: "^build/",
            message: (match) => {
              // @ts-expect-error callbacks cannot replace the project-relative target.
              match.targetPath = "/host/path";
              const parts: readonly string[] = [match.sourcePath, match.targetPath, match.groupId, match.ruleId];
              return parts.join(" ");
            }
          } }
        }
      }
    }),
    secretCheck,
    directCheck,
    changedFiles,
    changedFilesConsumer,
    configuredJsonSchemaCheck
  ],
});
${CUSTOM_ADMISSION_STRATEGY_TYPE_ACCEPTANCE_SOURCE}
const learnedCriticalPathAdmissionPolicy: AdmissionPolicy = defineAdmissionPolicy({
  kind: "custom",
  strategy: createLearnedCriticalPathStrategy({
    identityForTask: (task) => ({ taskId: task.taskId, fixture: "external-consumer" }),
    sampleWindow: 2,
    maxHistorySeries: 2,
    coldStartDurationMs: 1,
    stateDirectory: "/tmp/isolated-learned-duration-state"
  })
});
defineConfig({ scheduler: { admissionPolicy: learnedCriticalPathAdmissionPolicy } });
defineAdmissionPolicy({
  kind: "static",
  // @ts-expect-error admission policy authoring is a closed union.
  unsupported: true
});
defineAdmissionPolicy({
  // @ts-expect-error learned-critical-path is not an admission policy kind.
  kind: "learned-critical-path",
  stateDirectory: "/tmp/isolated-learned-duration-state"
});

const inheritedCheckIds = inherit({ add: [directCheck.checkId] });
${MAINTENANCE_REMINDERS_TYPE_ACCEPTANCE_SOURCE}
const aggregation: CheckAggregation = (checks: readonly CoreCheck[]) =>
  checks.some((check) => check.outcome.status === "failed") ? "failed" : "passed";
const asynchronousAggregation = async (_checks: readonly CoreCheck[]) => "passed" as const;
// @ts-expect-error Check aggregation must synchronously return a four-state aggregate.
const rejectedAsynchronousAggregation: CheckAggregation = asynchronousAggregation;
const result: Promise<RunResult> = run(definition, {
  checkAggregation: aggregation,
  flags: ["isolated-consumer"]
});

const authorResult: CheckResult = { status: "passed", data: new Date() };
const messagedResult: CheckResult = {
  status: "not-applicable",
  messages: [{ code: "not-required", level: "info", message: "Not required" }]
};
const quietPassCheck: Check = {
  checkId: "isolated-quiet-pass",
  displayName: "Isolated quiet pass",
  execute: () => messagedResult,
  omitQuietPassedRow: true
};
const findingMessages = presentCheckFindings({
  findings: [{ path: "src/example.ts" }],
  limit: 1,
  message: (finding) => ({
    code: "finding-detail",
    level: "warning",
    message: finding.path
  }),
  omittedMessage: ({ omittedCount }) => ({
    code: "findings-omitted",
    level: "warning",
    message: String(omittedCount) + " findings omitted"
  })
});
const settledOutcome: CheckOutcome = { status: "passed", data: { selected: true } };
if (settledOutcome.status === "passed") {
  // @ts-expect-error Settled Run outcomes expose readonly canonical data.
  settledOutcome.data.selected = false;
}

function observeFinalDurations(runResult: RunResult): void {
  if (
    runResult.kind === "completed" ||
    runResult.kind === "output" ||
    (runResult.kind === "cancelled" && runResult.phase === "execution")
  ) {
    const durations: readonly Readonly<{ readonly checkId: string; readonly durationMs: number | null }>[] =
      runResult.checkDurations;
    const messages: readonly Readonly<{
      readonly checkId: string;
      readonly code: string;
      readonly level: "info" | "warning" | "error";
      readonly message: string;
    }>[] = runResult.checkMessages;
    void durations;
    void messages;
    if (runResult.kind === "completed" || runResult.kind === "output") {
      const aggregate: CheckAggregate = runResult.aggregate;
      void aggregate;
    }
  }
}

function observeRunOutputs(runResult: RunResult): void {
  if (runResult.kind === "configuration") {
    if (runResult.diagnostic.kind === "invalid-run-controls") {
      if (runResult.diagnostic.reason === "invalid-value") {
        const expected: "plain-data-object" | "boolean" | "function-or-null" |
          "non-negative-safe-integer" | "positive-safe-integer" |
          "non-empty-string-without-nul" | undefined = runResult.diagnostic.expected;
        void expected;
      } else {
        const absent: undefined = runResult.diagnostic.expected;
        void absent;
      }
    }
    return;
  }
  void outputParticipantNames(runResult.outputs);
}

void [
  cacheJsonByKey,
  canonicalizeJsonObject,
  canonicalizeJsonValue,
  canonicalJsonBytes,
  canonicalJsonText,
  collectProjectFiles,
  createLearnedCriticalPathStrategy,
  defineAdmissionPolicy,
  defineContextCallback,
  cacheResult,
  selectedProjectFiles,
  defineCheck,
  defineConfig,
  duplicateDetection,
  fileMetrics,
  functionMetrics,
  isolatedFunctionMetrics,
  isolatedPrimaryFileMetrics,
  isolatedSecondaryFileMetrics,
  markdownLinkValidation,
  inherit,
  maintenanceReminders,
  jsonSchemaValidation,
  jsonValidation,
  secretCheck,
  preservedOptionShapesCheck,
  secretData,
  parseSecretDetectionData,
  run,
  aggregation,
  rejectedAsynchronousAggregation,
  quietPassCheck,
  authorResult,
  changedFiles,
  changedFilesData,
  changedFilesConsumer,
  configuredJsonSchemaCheck,
  directRelationIds,
  jsonSchemaIdentityMode,
  customAdmissionPolicy,
  preparedCustomAdmissionPolicy,
  learnedCriticalPathAdmissionPolicy,
  inheritedCheckIds,
  observeFinalDurations,
  observeRunOutputs,
  findingMessages,
  presentCheckFindings,
  reminder,
  reminderInput,
  result
];
`;
