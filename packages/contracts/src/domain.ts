export type DataProvenance = 'demo' | 'live';

export type EvidenceClaimType =
  | 'fact'
  | 'hypothesis'
  | 'ai_suggestion'
  | 'verified_result';

export type ThemePreference = 'light' | 'dark' | 'follow-ide';

export type ScreenId =
  | 'pulse'
  | 'github'
  | 'deployments'
  | 'incidents'
  | 'timeline'
  | 'connections'
  | 'settings';

export type IncidentState =
  | 'detected'
  | 'evidence_collecting'
  | 'ready_for_investigation'
  | 'investigating'
  | 'fix_proposed'
  | 'awaiting_approval'
  | 'testing'
  | 'awaiting_deployment'
  | 'verifying'
  | 'recovered'
  | 'unresolved'
  | 'failed'
  | 'cancelled';

export interface ChangedFile {
  path: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
  additions: number;
  deletions: number;
  patchPreview?: string;
}

export interface LocalWorkingTreeStatus {
  workspaceRoot: string | null;
  isGitRepo: boolean;
  remoteUrl: string | null;
  remoteOwner: string | null;
  remoteRepo: string | null;
  branch: string;
  headSha: string | null;
  detachedHead: boolean;
  ahead: number;
  behind: number;
  dirtyFiles: Array<{ path: string; state: 'modified' | 'untracked' | 'staged' }>;
  workspaceFoldersCount: number;
  lastCheckedAt: string;
  provenance: DataProvenance;
}

export interface RepositoryInfo {
  id: string;
  owner: string;
  name: string;
  fullName: string;
  defaultBranch: string;
  visibility: 'public' | 'private';
  url: string;
  language: string;
  openIssuesCount: number;
  openPullRequestsCount: number;
  lastSyncedAt: string;
  provenance: DataProvenance;
}

export interface GitBranch {
  name: string;
  commitSha: string;
  protected: boolean;
  isDefault: boolean;
  updatedAt: string;
}

export interface GitCommit {
  sha: string;
  shortSha: string;
  message: string;
  authorName: string;
  authorHandle: string;
  committedAt: string;
  branch: string;
  url: string;
  ciStatus: 'success' | 'failure' | 'running' | 'pending' | 'unknown';
  changedFiles: ChangedFile[];
  provenance: DataProvenance;
}

export interface PullRequest {
  number: number;
  title: string;
  state: 'open' | 'merged' | 'closed';
  authorHandle: string;
  sourceBranch: string;
  targetBranch: string;
  headSha: string;
  checksStatus: 'passing' | 'failing' | 'pending';
  updatedAt: string;
  url: string;
  provenance: DataProvenance;
}

export interface GitHubIssue {
  number: number;
  title: string;
  state: 'open' | 'closed';
  labels: string[];
  authorHandle: string;
  updatedAt: string;
  url: string;
  provenance: DataProvenance;
}

export interface WorkflowRun {
  id: string;
  name: string;
  workflowFile: string;
  branch: string;
  commitSha: string;
  status: 'completed' | 'in_progress' | 'queued';
  conclusion: 'success' | 'failure' | 'cancelled' | 'neutral' | null;
  durationSec: number;
  startedAt: string;
  url: string;
  provenance: DataProvenance;
}

export interface BuildLogLine {
  lineNumber: number;
  timestamp: string;
  stream: 'stdout' | 'stderr';
  level: 'info' | 'warn' | 'error';
  text: string;
  isHighlighted?: boolean;
}

export type DeploymentStatus = 'ready' | 'building' | 'queued' | 'error' | 'canceled';
export type DeploymentEnvironment = 'production' | 'preview';

export interface DeploymentRecord {
  id: string;
  projectId: string;
  projectName: string;
  environment: DeploymentEnvironment;
  status: DeploymentStatus;
  commitSha: string;
  shortSha: string;
  branch: string;
  url: string;
  inspectorUrl: string;
  createdAt: string;
  completedAt: string | null;
  durationSec: number | null;
  aliases?: string[];
  aliasAssigned?: boolean;
  errorCode?: string;
  errorSummary?: string;
  logs: BuildLogLine[];
  provenance: DataProvenance;
}

export interface VercelProject {
  id: string;
  name: string;
  framework: string;
  nodeVersion: string;
  productionUrl: string;
  gitRepository: string;
  provenance: DataProvenance;
}

export interface EvidenceItem {
  id: string;
  label: string;
  claimType: EvidenceClaimType;
  source: string;
  summary: string;
  timestamp: string;
  referenceId?: string;
}

export interface ProposedFix {
  id: string;
  title: string;
  claimType: 'ai_suggestion';
  rationale: string;
  targetFiles: string[];
  diffPreview: string;
  diffHash: string;
  baseCommitSha?: string | null;
  confidenceLabel: 'High (Demo)' | 'Medium (Demo)' | 'Low' | 'AI Proposed';
  requiresHumanApproval: true;
  approvedByHuman: boolean;
  approvedDiffHash: string | null;
  approvedAt: string | null;
}

export interface TestRunResult {
  id: string;
  command: string;
  passed: number;
  failed: number;
  skipped: number;
  exitCode: number;
  durationSec: number;
  executedAt: string;
  testedDiffHash?: string | null;
  status: 'passed' | 'failed';
  outputSummary: string;
  provenance: DataProvenance;
}

export interface RecoveryVerification {
  verified: boolean;
  claimType: 'verified_result' | 'hypothesis';
  buildRecovered?: boolean;
  deploymentReady?: boolean;
  productionPromotionVerified?: boolean;
  applicationHealthVerified?: boolean;
  expectedRepositoryFullName?: string;
  expectedProjectId: string;
  expectedEnvironment: DeploymentEnvironment;
  expectedBranch?: string;
  expectedCommitSha: string | null;
  recoveryBaselineAt?: string | null;
  recoveryActionRecordedAt?: string | null;
  targetRepositoryFullName?: string | null;
  targetProjectId: string | null;
  targetEnvironment: DeploymentEnvironment | null;
  targetBranch?: string | null;
  targetDeploymentId: string | null;
  targetDeploymentCreatedAt?: string | null;
  targetCommitSha: string | null;
  targetDeploymentStatus: DeploymentStatus | null;
  liveHealthCheckUrl?: string | null;
  liveHealthCheckStatus?: number | null;
  verifiedAt: string | null;
  summary: string;
  provenance: DataProvenance;
}

export interface IncidentTransitionEvent {
  id: string;
  fromState: IncidentState | null;
  toState: IncidentState;
  actor: 'system' | 'developer' | 'kiro_demo_handoff' | 'kiro_agent';
  timestamp: string;
  note: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium';
  state: IncidentState;
  repositoryFullName: string;
  projectId: string;
  failedDeploymentId: string;
  correlatedCommitSha: string;
  correlationConfidence: 'exact_sha' | 'branch_only' | 'uncertain';
  correlationNote?: string;
  branch: string;
  createdAt: string;
  updatedAt: string;
  suspectedCause: {
    statement: string;
    claimType: 'hypothesis';
    confidenceNote: string;
  };
  evidenceItems: EvidenceItem[];
  changedFiles: ChangedFile[];
  logExcerpts: BuildLogLine[];
  ciEvidence: WorkflowRun[];
  proposedFix: ProposedFix | null;
  testResult: TestRunResult | null;
  recoveryCommitSha: string | null;
  recoveryDeploymentId: string | null;
  verification: RecoveryVerification;
  transitions: IncidentTransitionEvent[];
  provenance: DataProvenance;
}

export type TimelineEventKind =
  | 'local_git'
  | 'github_commit'
  | 'pull_request'
  | 'ci_run'
  | 'deployment'
  | 'incident'
  | 'investigation'
  | 'test_run'
  | 'recovery_verification';

export interface TimelineEvent {
  id: string;
  kind: TimelineEventKind;
  title: string;
  description: string;
  timestamp: string;
  repository: string;
  environment?: DeploymentEnvironment | 'local' | 'ci';
  status: 'info' | 'success' | 'warning' | 'error';
  sourceId: string;
  sourceLabel: string;
  provenance: DataProvenance;
}

export type McpProviderKind = 'github' | 'vercel' | 'local_git' | 'kirorelay_mcp';

export type McpConnectionStatus =
  | 'connected_demo'
  | 'connected'
  | 'disconnected'
  | 'permission_required'
  | 'error';

export interface McpToolDefinition {
  name: string;
  description: string;
  access: 'read' | 'write_approval_required';
}

export interface McpConnection {
  id: string;
  provider: McpProviderKind;
  displayName: string;
  status: McpConnectionStatus;
  readOnlyDefault: boolean;
  permissionScope: string[];
  capabilities: string[];
  tools: McpToolDefinition[];
  configPreview: Record<string, string | boolean>;
  lastSyncedAt: string | null;
  lastError: string | null;
  provenance: DataProvenance;
}

export interface UserPreferences {
  theme: ThemePreference;
  workspaceName: string;
  refreshIntervalSec: number;
  notificationsEnabled: boolean;
  demoModeEnabled: boolean;
  onboardingCompleted: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  selectedVercelProjectId?: string;
  vercelTeamId?: string;
  healthCheckUrl?: string;
}

export interface WorkspaceSnapshot {
  workspaceName: string;
  workspaceDetected: boolean;
  lastRefreshedAt: string;
  provenance: DataProvenance;
  partialErrors?: string[];
  availableVercelProjects?: VercelProject[];
  repository: RepositoryInfo;
  localStatus: LocalWorkingTreeStatus;
  branches: GitBranch[];
  commits: GitCommit[];
  pullRequests: PullRequest[];
  issues: GitHubIssue[];
  workflowRuns: WorkflowRun[];
  vercelProject: VercelProject;
  deployments: DeploymentRecord[];
  incidents: IncidentRecord[];
  timeline: TimelineEvent[];
  connections: McpConnection[];
}

export interface RecoveryContextExport {
  schemaVersion: '1.0.0';
  exportedAt: string;
  provenance: DataProvenance;
  incidentId: string;
  incidentTitle: string;
  incidentState: IncidentState;
  repository: string;
  branch: string;
  failedDeployment: {
    id: string;
    url: string;
    errorCode?: string;
    errorSummary?: string;
  };
  correlatedCommit: {
    sha: string;
    message: string;
    author: string;
    changedFiles: ChangedFile[];
  };
  logExcerpts: BuildLogLine[];
  ciEvidence: Array<{
    name: string;
    conclusion: WorkflowRun['conclusion'];
    url: string;
  }>;
  suspectedCauseHypothesis: string;
  evidenceItems: EvidenceItem[];
  proposedFixSummary: string | null;
  securityNote: string;
}
