/**
 * Vibe Check 是由项目在 Node runtime 中调用的 TypeScript API，用于定义并执行项目质量 Check。
 * 所有公开能力从 package root 导入；package `README.md` 说明 consumer authoring、结果读取和分发范围。
 *
 * @packageDocumentation
 */
export {
  debugChangeFlags,
  formatChangeFlagDebugReport
} from "./package-tools/change-flag-debugging/change-flag-debugging.ts";
export type {
  DebugChangeFlagsOptions,
  ChangeFlagDebugReport
} from "./package-tools/change-flag-debugging/change-flag-debugging.ts";
export { cacheJsonByKey } from "./package-tools/cache/cache-json-by-key.ts";
export type {
  CacheJsonByKeyOptions,
  CacheJsonByKeyResult
} from "./package-tools/cache/cache-json-by-key.ts";
export {
  canonicalizeJsonObject,
  canonicalizeJsonValue,
  canonicalJsonBytes,
  canonicalJsonText
} from "./data-boundary/canonical-data.ts";
export type {
  CanonicalJsonObject,
  CanonicalJsonPrimitive,
  CanonicalJsonValue
} from "./data-boundary/canonical-data.ts";
export { snapshotClosedArray, snapshotExactClosedRecord } from "./data-boundary/closed-values.ts";
export { createProjectFileRegionIndex } from "./data-boundary/project-file-region-index.ts";
export type {
  ProjectFileRegion,
  ProjectFileRegionIndex,
  ProjectFileRegionSources
} from "./data-boundary/project-file-region-index.ts";
export { duplicateDetection } from "./package-checks/duplicate-detection/constructor.ts";
export type { PackageCheckAuthoringOptions } from "./package-checks/check-authoring.ts";
export { parseDuplicateDetectionData } from "./package-checks/duplicate-detection/final-data.ts";
export type { DuplicateDetectionFinalData } from "./package-checks/duplicate-detection/final-data.ts";
export type {
  DuplicateDetectionFindingIdentity,
  DuplicateDetectionFindingLocation,
  DuplicateDetectionFindingWaiver,
  DuplicateDetectionOptions,
  ResolvedDuplicateDetectionOptions
} from "./package-checks/duplicate-detection/options.ts";
export type { DuplicateDetectionUnavailableReasonCode } from "./package-checks/duplicate-detection/execution.ts";
export type { DuplicateDetectionRecordData } from "./package-checks/duplicate-detection/records.ts";
export { fileMetrics } from "./package-checks/file-metrics/constructor.ts";
export { parseFileMetricsData } from "./package-checks/file-metrics/final-data.ts";
export type { FileMetricsFinalData } from "./package-checks/file-metrics/final-data.ts";
export type {
  FileMetricsFindingIdentity,
  FileMetricsFindingWaiver,
  FileMetricsOptions,
  ResolvedFileMetricsOptions
} from "./package-checks/file-metrics/options.ts";
export type { FileMetricsUnavailableReasonCode } from "./package-checks/file-metrics/execution.ts";
export type { FileMetricsRecordData } from "./package-checks/file-metrics/records.ts";
export { functionMetrics } from "./package-checks/function-metrics/constructor.ts";
export { parseFunctionMetricsData } from "./package-checks/function-metrics/final-data.ts";
export type { FunctionMetricsFinalData } from "./package-checks/function-metrics/final-data.ts";
export type {
  FunctionMetricsFindingIdentity,
  FunctionMetricsFindingMetric,
  FunctionMetricsFindingWaiver,
  FunctionMetricsOptions,
  ResolvedFunctionMetricsOptions
} from "./package-checks/function-metrics/options.ts";
export type { FunctionMetricsUnavailableReasonCode } from "./package-checks/function-metrics/execution.ts";
export type { FunctionMetricsRecordData } from "./package-checks/function-metrics/records.ts";
export { secretDetection } from "./package-checks/secret-detection/constructor.ts";
export { parseSecretDetectionData } from "./package-checks/secret-detection/final-data.ts";
export type { SecretDetectionFinalData } from "./package-checks/secret-detection/final-data.ts";
export type {
  ResolvedSecretDetectionOptions,
  SecretDetectionFindingIdentity,
  SecretDetectionFindingWaiver,
  SecretDetectionOptions
} from "./package-checks/secret-detection/options.ts";
export type { SecretDetectionUnavailableReasonCode } from "./package-checks/secret-detection/execution.ts";
export type { SecretDetectionRecordData } from "./package-checks/secret-detection/records.ts";
export { jsonSchemaValidation } from "./package-checks/json-schema-validation/constructor.ts";
export { parseJsonSchemaValidationData } from "./package-checks/json-schema-validation/final-data.ts";
export type { JsonSchemaValidationFinalData } from "./package-checks/json-schema-validation/final-data.ts";
export type {
  JsonSchemaIdentity,
  JsonSchemaIdentityMode,
  JsonSchemaInstanceBinding,
  JsonSchemaReferenceResolution,
  JsonSchemaReferenceSource,
  JsonSchemaValidationOptions,
  RegisteredJsonSchema,
  ResolvedJsonSchemaValidationOptions
} from "./package-checks/json-schema-validation/options.ts";
export type {
  JsonSchemaDocumentReason,
  JsonSchemaValidationRecordData,
  JsonSchemaValidationRecordReason,
  JsonSchemaValidationUnavailableCode
} from "./package-checks/json-schema-validation/json-schema-validation.ts";
export { jsonValidation } from "./package-checks/json-validation/constructor.ts";
export { parseJsonValidationData } from "./package-checks/json-validation/final-data.ts";
export type { JsonValidationFinalData } from "./package-checks/json-validation/final-data.ts";
export type {
  JsonValidationOptions,
  ResolvedJsonValidationOptions
} from "./package-checks/json-validation/options.ts";
export type {
  JsonValidationRecordData,
  JsonValidationRecordReason,
  JsonValidationUnavailableCode
} from "./package-checks/json-validation/json-validation.ts";
export { commandCheck } from "./package-checks/command-check/command-check.ts";
export type {
  AfterCommand,
  AfterCommandContext,
  AfterCommandExecution,
  CommandCheck,
  CommandCheckEnvironment,
  CommandCheckWithAfterCommand,
  CommandEnvironmentContext,
  CommandEnvironmentResolver,
  CompletedCommand,
  CommandCheckFinalData,
  CommandCheckInput,
  CommandCheckOutput,
  CommandCheckUnavailableReasonCode,
  TypedCommandCheck
} from "./package-checks/command-check/command-check.ts";
export { maintenanceReminders } from "./package-checks/maintenance-reminders/maintenance-reminders.ts";
export type {
  MaintenanceReminder,
  MaintenanceReminderOptions,
  MaintenanceRemindersInput,
  MaintenanceRemindersUnavailableCode
} from "./package-checks/maintenance-reminders/maintenance-reminders.ts";
export { parseMaintenanceRemindersData } from "./package-checks/maintenance-reminders/final-data.ts";
export type {
  MaintenanceReminderAssessment,
  MaintenanceReminderUnavailableReason,
  MaintenanceRemindersFinalData
} from "./package-checks/maintenance-reminders/final-data.ts";
export { markdownLint } from "./package-checks/markdown-lint/constructor.ts";
export { parseMarkdownLintData } from "./package-checks/markdown-lint/final-data.ts";
export type { MarkdownLintFinalData } from "./package-checks/markdown-lint/final-data.ts";
export type {
  MarkdownLintFindingIdentity,
  MarkdownLintFindingWaiver,
  MarkdownLintOptions,
  MarkdownLintRuleName,
  ResolvedMarkdownLintOptions
} from "./package-checks/markdown-lint/options.ts";
export type {
  MarkdownLintFindingWaiverAuditRecordData,
  MarkdownLintRecordData
} from "./package-checks/markdown-lint/records.ts";
export type { MarkdownLintUnavailableReason } from "./package-checks/markdown-lint/execution.ts";
export { markdownLinkValidation } from "./package-checks/markdown-link-validation/constructor.ts";
export { parseMarkdownLinkValidationData } from "./package-checks/markdown-link-validation/final-data.ts";
export type { MarkdownLinkValidationFinalData } from "./package-checks/markdown-link-validation/final-data.ts";
export type {
  MarkdownLinkTargetPathGroup,
  MarkdownLinkTargetPathMessageContext,
  MarkdownLinkTargetPathRule,
  MarkdownLinkValidationOptions,
  ResolvedMarkdownLinkValidationOptions
} from "./package-checks/markdown-link-validation/options.ts";
export type { MarkdownLinkValidationUnavailableReason } from "./package-checks/markdown-link-validation/execution.ts";
export type {
  MarkdownLinkFindingReason,
  MarkdownLinkValidationRecordData
} from "./package-checks/markdown-link-validation/records.ts";
export type { FindingPolicy } from "./package-checks/code-quality-findings/policy.ts";
export { reconcileFindingWaivers } from "./package-tools/finding-waivers/reconciliation.ts";
export { presentCheckFindings } from "./package-tools/finding-presentation/finding-presentation.ts";
export type {
  FindingWaiver,
  FindingWaiverAudit,
  FindingWaiverReconciliation,
  MaterializedFindingWaiver,
  ReconciledFinding,
  ReconcileFindingWaiversOptions
} from "./package-tools/finding-waivers/reconciliation.ts";
export {
  defaultProjectFileSelection,
  DEFAULT_PROJECT_FILE_EXCLUDES
} from "./package-checks/project-files/configuration.ts";
export { collectProjectFiles } from "./package-checks/project-files/public-collection.ts";
export type { CollectProjectFilesOptions } from "./package-checks/project-files/public-collection.ts";
export type {
  ProjectFileSelection,
  ProjectFileSelectionOptions
} from "./package-checks/project-files/configuration.ts";
export { defineCheck, inherit } from "./check/check.ts";
export { all, any, changeFlag, exactlyOne, none, not, notAll } from "./check/flag-enablement.ts";
export type {
  Check,
  CheckDependencies,
  CheckExecution,
  CheckExecutionContext,
  CheckFlagCondition,
  CheckFlagEnablement,
  CheckPreparation,
  CheckPreparationResult,
  CheckProjectContext,
  CheckResourceClaims,
  CheckOutcome,
  ProjectChanges,
  CheckResult,
  CheckUnavailableReason,
  InheritableCheckCollection
} from "./check/check.ts";
export { defineAdmissionPolicy } from "./package-tools/admission-policy/define-admission-policy.ts";
export { defineConfig } from "./project-definition/project-definition.ts";
export { createLearnedCriticalPathStrategy } from "./package-tools/learned-critical-path/strategy.ts";
export type {
  LearnedCriticalPathObservation,
  LearnedCriticalPathStrategyOptions
} from "./package-tools/learned-critical-path/strategy.ts";
export { createAdmissionGraph } from "./project-run/task-scheduler/admission-core/core.ts";
export type {
  AdmissionPolicy,
  AdmissionPolicyContext,
  SchedulerActionHistory,
  AdmissionProposal,
  AdmissionCatalog,
  AdmissionGraph,
  AdmissionGraphInput,
  AdmissionInspection,
  AdmissionNonSelectableTask,
  AdmissionRejectionReason,
  AdmissionScopeLifecycle,
  AdmissionSelectionRejectionReason,
  AdmissionSelectionValidation,
  AdmissionSelectionValidationRejectionReason,
  AdmissionSettlementOutcome,
  AdmissionSettledTask,
  AdmissionState,
  AdmissionTransitionResult,
  CustomAdmissionPreparationContext,
  CustomAdmissionStrategy,
  PreparedCustomAdmissionStrategy,
  ProgressPreviewFormatter,
  ProjectOutputs,
  ProjectDefinition,
  SchedulerDecisionMeasurementCumulative,
  SchedulerGraphSnapshot,
  SchedulerMeasurementContext,
  SchedulerTerminalEffect,
  SchedulerMeasurementIntervalContribution,
  SchedulerMeasurementActionObservationInterval,
  SchedulerMeasurementActionObservation,
  SchedulerMeasurementEffect,
  SchedulerRunMeasurement,
  SchedulerTaskTimings,
  SchedulerPolicy
} from "./project-definition/project-definition.ts";

export type {
  ProjectChangeFlagRegion,
  ProjectChangeSource,
  ProjectChangesConfiguration
} from "./project-definition/project-changes.ts";
export type { CoreCheck } from "./check-settlement/facts.ts";
export type {
  CheckAggregate,
  CheckAggregation,
  RunControls
} from "./project-run/controls/contract.ts";
export { run } from "./project-run/run.ts";
export type { RunOutputStatus, RunOutputStatuses } from "./project-run/outputs/status.ts";
export type { RunResult } from "./project-run/result.ts";

export { defineContextCallback } from "./package-tools/context-callback/define-context-callback.ts";
export type {
  CallbackContextByPhase,
  CallbackContextPhase
} from "./package-tools/context-callback/define-context-callback.ts";
export type {
  ContextCallbackInput,
  DeclaredContextCallback,
  EmptyContextCallback,
  SelectedCallbackContext
} from "./data-boundary/context-callback.ts";
export type { CheckPreparationContext } from "./check/check.ts";
export type {
  AfterCommandInput,
  CommandCheckExecution,
  ResolvedCommandCheckOptions
} from "./package-checks/command-check/contract.ts";
