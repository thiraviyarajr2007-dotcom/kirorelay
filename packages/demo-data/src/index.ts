import type {
  DeploymentRecord,
  IncidentRecord,
  IncidentState,
  TestRunResult,
  WorkspaceSnapshot,
} from '@kirorelay/contracts';
import { setProposedFix, transitionIncidentState } from '@kirorelay/core';

export function createDemoSnapshot(): WorkspaceSnapshot {
  const now = new Date().toISOString();

  const failedDeployment: DeploymentRecord = {
    id: 'dpl_01J_PROD_FAIL',
    projectId: 'prj_billing_edge',
    projectName: 'billing-edge',
    environment: 'production',
    status: 'error',
    commitSha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
    shortSha: 'a91f4c2',
    branch: 'main',
    url: 'https://billing-edge-a91f4c2.vercel.app',
    inspectorUrl: 'https://vercel.com/acme-cloud/billing-edge/dpl_01J_PROD_FAIL',
    createdAt: '2026-12-04T13:18:10.000Z',
    completedAt: '2026-12-04T13:19:42.000Z',
    durationSec: 92,
    errorCode: 'BUILD_MODULE_EVAL_ERR',
    errorSummary:
      'Missing required environment variable STRIPE_WEBHOOK_TOLERANCE_SEC during route module evaluation.',
    provenance: 'demo',
    logs: [
      {
        lineNumber: 1,
        timestamp: '13:18:11.042',
        stream: 'stdout',
        level: 'info',
        text: 'Cloning github.com/acme-cloud/billing-edge (branch: main, sha: a91f4c2)',
      },
      {
        lineNumber: 2,
        timestamp: '13:18:24.118',
        stream: 'stdout',
        level: 'info',
        text: 'Installing dependencies with npm ci (node v22.14.0)...',
      },
      {
        lineNumber: 3,
        timestamp: '13:18:51.609',
        stream: 'stdout',
        level: 'info',
        text: 'Running "npm run build" (next build)',
      },
      {
        lineNumber: 4,
        timestamp: '13:19:14.205',
        stream: 'stdout',
        level: 'warn',
        text: 'warn  - STRIPE_WEBHOOK_TOLERANCE_SEC is not defined in production environment; strict schema parser will throw.',
      },
      {
        lineNumber: 5,
        timestamp: '13:19:38.910',
        stream: 'stderr',
        level: 'error',
        isHighlighted: true,
        text: 'Error [ENV_VALIDATION_FAILED]: Missing required environment variable STRIPE_WEBHOOK_TOLERANCE_SEC in src/config/env.ts:18',
      },
      {
        lineNumber: 6,
        timestamp: '13:19:38.914',
        stream: 'stderr',
        level: 'error',
        isHighlighted: true,
        text: '    at parseWebhookConfig (src/config/env.ts:18:11) while collecting page data for /api/webhooks/stripe',
      },
      {
        lineNumber: 7,
        timestamp: '13:19:41.500',
        stream: 'stderr',
        level: 'error',
        text: 'Command "npm run build" exited with 1 (build duration: 92s)',
      },
    ],
  };

  const previousProdDeployment: DeploymentRecord = {
    id: 'dpl_01J_PROD_PREV',
    projectId: 'prj_billing_edge',
    projectName: 'billing-edge',
    environment: 'production',
    status: 'ready',
    commitSha: '5e82a190c42a7f329b8e110a99c3b8e4a12c7d01',
    shortSha: '5e82a19',
    branch: 'main',
    url: 'https://billing-edge.acme.dev',
    inspectorUrl: 'https://vercel.com/acme-cloud/billing-edge/dpl_01J_PROD_PREV',
    createdAt: '2026-12-03T18:05:00.000Z',
    completedAt: '2026-12-03T18:06:18.000Z',
    durationSec: 78,
    provenance: 'demo',
    logs: [
      {
        lineNumber: 1,
        timestamp: '18:05:02.001',
        stream: 'stdout',
        level: 'info',
        text: 'Cloning github.com/acme-cloud/billing-edge (branch: main, sha: 5e82a19)',
      },
      {
        lineNumber: 2,
        timestamp: '18:06:16.820',
        stream: 'stdout',
        level: 'info',
        text: 'Build completed. Deployment ready at https://billing-edge.acme.dev',
      },
    ],
  };

  const previewDeployment: DeploymentRecord = {
    id: 'dpl_01J_PREVIEW_OK',
    projectId: 'prj_billing_edge',
    projectName: 'billing-edge',
    environment: 'preview',
    status: 'ready',
    commitSha: '7c3d10b7b2f99a18e4d4103c556a21b8f8c4e209',
    shortSha: '7c3d10b',
    branch: 'feat/idempotency-headers',
    url: 'https://billing-edge-git-idempotency-acme.vercel.app',
    inspectorUrl: 'https://vercel.com/acme-cloud/billing-edge/dpl_01J_PREVIEW_OK',
    createdAt: '2026-12-04T11:42:00.000Z',
    completedAt: '2026-12-04T11:43:14.000Z',
    durationSec: 74,
    provenance: 'demo',
    logs: [
      {
        lineNumber: 1,
        timestamp: '11:42:04.100',
        stream: 'stdout',
        level: 'info',
        text: 'Preview deployment succeeded for feat/idempotency-headers (7c3d10b)',
      },
    ],
  };

  const incident: IncidentRecord = {
    id: 'INC-2026-041',
    title: 'Production build failed on /api/webhooks/stripe env schema check',
    severity: 'critical',
    state: 'ready_for_investigation',
    repositoryFullName: 'acme-cloud/billing-edge',
    projectId: 'prj_billing_edge',
    failedDeploymentId: failedDeployment.id,
    correlatedCommitSha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
    correlationConfidence: 'exact_sha',
    correlationNote: 'Exact 40-character commit SHA match in demo fixture.',
    branch: 'main',
    createdAt: '2026-12-04T13:19:45.000Z',
    updatedAt: '2026-12-04T13:20:05.000Z',
    provenance: 'demo',
    suspectedCause: {
      statement:
        'Commit a91f4c2 added STRIPE_WEBHOOK_TOLERANCE_SEC as a required top-level module constant in src/config/env.ts without a default fallback, causing Next.js build-time page data collection to throw when the variable is unset in Vercel production.',
      claimType: 'hypothesis',
      confidenceNote:
        'Hypothesis derived from correlating Vercel stderr stack trace (src/config/env.ts:18) with commit a91f4c2 diff.',
    },
    evidenceItems: [
      {
        id: 'ev-1',
        label: 'Vercel Production Build Error',
        claimType: 'fact',
        source: 'Vercel Deployment dpl_01J_PROD_FAIL',
        summary: 'Build exited with code 1 at 13:19:41 UTC with ENV_VALIDATION_FAILED.',
        timestamp: '2026-12-04T13:19:42.000Z',
        referenceId: 'dpl_01J_PROD_FAIL',
      },
      {
        id: 'ev-2',
        label: 'Correlated Commit Diff',
        claimType: 'fact',
        source: 'GitHub Commit a91f4c2',
        summary: 'Modified src/config/env.ts (+14/-2) introducing required STRIPE_WEBHOOK_TOLERANCE_SEC.',
        timestamp: '2026-12-04T13:18:02.000Z',
        referenceId: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
      },
      {
        id: 'ev-3',
        label: 'CI Unit Test Workflow Passed Earlier',
        claimType: 'fact',
        source: 'GitHub Actions Run #412',
        summary: 'Unit tests passed because vitest.setup.ts mocks process.env.STRIPE_WEBHOOK_TOLERANCE_SEC="300".',
        timestamp: '2026-12-04T13:17:40.000Z',
        referenceId: 'run-412',
      },
      {
        id: 'ev-4',
        label: 'Root Cause Hypothesis',
        claimType: 'hypothesis',
        source: 'KiroRelay Correlation Engine (Demo)',
        summary: 'Providing a safe numeric default (300s) and lazy runtime validation will allow build-time evaluation to succeed.',
        timestamp: '2026-12-04T13:20:05.000Z',
      },
    ],
    changedFiles: [
      {
        path: 'src/config/env.ts',
        status: 'modified',
        additions: 14,
        deletions: 2,
        patchPreview: [
          '@@ -14,3 +14,15 @@ export function parseWebhookConfig() {',
          '-  return { toleranceSec: 300 };',
          '+  const raw = process.env.STRIPE_WEBHOOK_TOLERANCE_SEC;',
          '+  if (!raw) {',
          '+    throw new Error("Missing required environment variable STRIPE_WEBHOOK_TOLERANCE_SEC");',
          '+  }',
          '+  return { toleranceSec: Number(raw) };',
          ' }',
        ].join('\n'),
      },
      {
        path: 'src/app/api/webhooks/stripe/route.ts',
        status: 'modified',
        additions: 4,
        deletions: 1,
        patchPreview: [
          '@@ -5,1 +5,4 @@ import { parseWebhookConfig } from "@/config/env";',
          '+const webhookConfig = parseWebhookConfig();',
        ].join('\n'),
      },
    ],
    logExcerpts: failedDeployment.logs.filter((l) => l.level !== 'info' || l.lineNumber >= 3),
    ciEvidence: [
      {
        id: 'run-412',
        name: 'Typecheck & Unit Tests',
        workflowFile: '.github/workflows/ci.yml',
        branch: 'main',
        commitSha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
        status: 'completed',
        conclusion: 'success',
        durationSec: 46,
        startedAt: '2026-12-04T13:16:54.000Z',
        url: 'https://github.com/acme-cloud/billing-edge/actions/runs/412',
        provenance: 'demo',
      },
    ],
    proposedFix: null,
    testResult: null,
    recoveryCommitSha: null,
    recoveryDeploymentId: null,
    verification: {
      verified: false,
      claimType: 'hypothesis',
      expectedProjectId: 'prj_billing_edge',
      expectedEnvironment: 'production',
      expectedCommitSha: null,
      targetProjectId: null,
      targetEnvironment: null,
      targetDeploymentId: null,
      targetCommitSha: null,
      targetDeploymentStatus: null,
      verifiedAt: null,
      summary: 'Awaiting fix proposal, tests, and verified production deployment.',
      provenance: 'demo',
    },
    transitions: [
      {
        id: 'tr-1',
        fromState: null,
        toState: 'detected',
        actor: 'system',
        timestamp: '2026-12-04T13:19:45.000Z',
        note: 'Vercel production deployment dpl_01J_PROD_FAIL failed.',
      },
      {
        id: 'tr-2',
        fromState: 'detected',
        toState: 'evidence_collecting',
        actor: 'system',
        timestamp: '2026-12-04T13:19:48.000Z',
        note: 'Correlating deployment to GitHub commit a91f4c2 and collecting build logs.',
      },
      {
        id: 'tr-3',
        fromState: 'evidence_collecting',
        toState: 'ready_for_investigation',
        actor: 'system',
        timestamp: '2026-12-04T13:20:05.000Z',
        note: 'Incident evidence package assembled (Demo Mode).',
      },
    ],
  };

  return {
    workspaceName: 'billing-edge (Demo Workspace)',
    workspaceDetected: true,
    lastRefreshedAt: now,
    provenance: 'demo',
    repository: {
      id: 'repo-acme-billing-edge',
      owner: 'acme-cloud',
      name: 'billing-edge',
      fullName: 'acme-cloud/billing-edge',
      defaultBranch: 'main',
      visibility: 'private',
      url: 'https://github.com/acme-cloud/billing-edge',
      language: 'TypeScript',
      openIssuesCount: 3,
      openPullRequestsCount: 2,
      lastSyncedAt: now,
      provenance: 'demo',
    },
    localStatus: {
      workspaceRoot: null,
      isGitRepo: true,
      remoteUrl: 'https://github.com/acme-cloud/billing-edge.git',
      remoteOwner: 'acme-cloud',
      remoteRepo: 'billing-edge',
      branch: 'main',
      headSha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
      detachedHead: false,
      ahead: 0,
      behind: 0,
      dirtyFiles: [{ path: 'src/config/env.ts', state: 'modified' }],
      workspaceFoldersCount: 1,
      lastCheckedAt: now,
      provenance: 'demo',
    },
    branches: [
      {
        name: 'main',
        commitSha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
        protected: true,
        isDefault: true,
        updatedAt: '2026-12-04T13:18:02.000Z',
      },
      {
        name: 'feat/idempotency-headers',
        commitSha: '7c3d10b7b2f99a18e4d4103c556a21b8f8c4e209',
        protected: false,
        isDefault: false,
        updatedAt: '2026-12-04T11:40:15.000Z',
      },
      {
        name: 'fix/jpy-rounding',
        commitSha: '5e82a190c42a7f329b8e110a99c3b8e4a12c7d01',
        protected: false,
        isDefault: false,
        updatedAt: '2026-12-03T18:02:11.000Z',
      },
    ],
    commits: [
      {
        sha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
        shortSha: 'a91f4c2',
        message: 'feat(webhook): enforce strict runtime env schema validation',
        authorName: 'Maya Lin',
        authorHandle: 'mayalin',
        committedAt: '2026-12-04T13:16:30.000Z',
        branch: 'main',
        url: 'https://github.com/acme-cloud/billing-edge/commit/a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
        ciStatus: 'success',
        changedFiles: incident.changedFiles,
        provenance: 'demo',
      },
      {
        sha: '7c3d10b7b2f99a18e4d4103c556a21b8f8c4e209',
        shortSha: '7c3d10b',
        message: 'feat(api): propagate Idempotency-Key across retry queue',
        authorName: 'Devon Patel',
        authorHandle: 'dpatel',
        committedAt: '2026-12-04T11:40:15.000Z',
        branch: 'feat/idempotency-headers',
        url: 'https://github.com/acme-cloud/billing-edge/commit/7c3d10b7b2f99a18e4d4103c556a21b8f8c4e209',
        ciStatus: 'success',
        changedFiles: [
          {
            path: 'src/lib/retryQueue.ts',
            status: 'modified',
            additions: 22,
            deletions: 6,
          },
        ],
        provenance: 'demo',
      },
      {
        sha: '5e82a190c42a7f329b8e110a99c3b8e4a12c7d01',
        shortSha: '5e82a19',
        message: 'fix(checkout): handle zero-decimal currency rounding for JPY',
        authorName: 'Maya Lin',
        authorHandle: 'mayalin',
        committedAt: '2026-12-03T18:02:11.000Z',
        branch: 'main',
        url: 'https://github.com/acme-cloud/billing-edge/commit/5e82a190c42a7f329b8e110a99c3b8e4a12c7d01',
        ciStatus: 'success',
        changedFiles: [
          {
            path: 'src/lib/currency.ts',
            status: 'modified',
            additions: 11,
            deletions: 3,
          },
        ],
        provenance: 'demo',
      },
    ],
    pullRequests: [
      {
        number: 118,
        title: 'Propagate Idempotency-Key across retry queue',
        state: 'open',
        authorHandle: 'dpatel',
        sourceBranch: 'feat/idempotency-headers',
        targetBranch: 'main',
        headSha: '7c3d10b7b2f99a18e4d4103c556a21b8f8c4e209',
        checksStatus: 'passing',
        updatedAt: '2026-12-04T11:44:00.000Z',
        url: 'https://github.com/acme-cloud/billing-edge/pull/118',
        provenance: 'demo',
      },
      {
        number: 117,
        title: 'Enforce strict runtime env schema validation for Stripe webhooks',
        state: 'merged',
        authorHandle: 'mayalin',
        sourceBranch: 'feat/webhook-env-schema',
        targetBranch: 'main',
        headSha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
        checksStatus: 'passing',
        updatedAt: '2026-12-04T13:16:30.000Z',
        url: 'https://github.com/acme-cloud/billing-edge/pull/117',
        provenance: 'demo',
      },
    ],
    issues: [
      {
        number: 89,
        title: 'Production builds should validate env lazily at request time',
        state: 'open',
        labels: ['reliability', 'deployment'],
        authorHandle: 'mayalin',
        updatedAt: '2026-12-04T13:21:00.000Z',
        url: 'https://github.com/acme-cloud/billing-edge/issues/89',
        provenance: 'demo',
      },
      {
        number: 84,
        title: 'Add structured latency metrics for webhook signature verification',
        state: 'open',
        labels: ['observability'],
        authorHandle: 'dpatel',
        updatedAt: '2026-12-02T15:10:00.000Z',
        url: 'https://github.com/acme-cloud/billing-edge/issues/84',
        provenance: 'demo',
      },
    ],
    workflowRuns: [
      {
        id: 'run-412',
        name: 'Typecheck & Unit Tests',
        workflowFile: '.github/workflows/ci.yml',
        branch: 'main',
        commitSha: 'a91f4c28d3b7e0914f5512c0a1e8f9910c32b110',
        status: 'completed',
        conclusion: 'success',
        durationSec: 46,
        startedAt: '2026-12-04T13:16:54.000Z',
        url: 'https://github.com/acme-cloud/billing-edge/actions/runs/412',
        provenance: 'demo',
      },
      {
        id: 'run-411',
        name: 'Typecheck & Unit Tests',
        workflowFile: '.github/workflows/ci.yml',
        branch: 'feat/idempotency-headers',
        commitSha: '7c3d10b7b2f99a18e4d4103c556a21b8f8c4e209',
        status: 'completed',
        conclusion: 'success',
        durationSec: 42,
        startedAt: '2026-12-04T11:40:40.000Z',
        url: 'https://github.com/acme-cloud/billing-edge/actions/runs/411',
        provenance: 'demo',
      },
    ],
    vercelProject: {
      id: 'prj_billing_edge',
      name: 'billing-edge',
      framework: 'Next.js 15',
      nodeVersion: '22.x',
      productionUrl: 'https://billing-edge.acme.dev',
      gitRepository: 'acme-cloud/billing-edge',
      provenance: 'demo',
    },
    deployments: [failedDeployment, previewDeployment, previousProdDeployment],
    incidents: [incident],
    timeline: [
      {
        id: 'tl-1',
        kind: 'incident',
        title: 'Incident INC-2026-041 ready for investigation',
        description:
          'Correlated failed production deployment dpl_01J_PROD_FAIL with commit a91f4c2.',
        timestamp: '2026-12-04T13:20:05.000Z',
        repository: 'acme-cloud/billing-edge',
        environment: 'production',
        status: 'error',
        sourceId: 'INC-2026-041',
        sourceLabel: 'Incident Engine',
        provenance: 'demo',
      },
      {
        id: 'tl-2',
        kind: 'deployment',
        title: 'Vercel production deployment failed',
        description:
          'ENV_VALIDATION_FAILED in src/config/env.ts:18 during /api/webhooks/stripe build.',
        timestamp: '2026-12-04T13:19:42.000Z',
        repository: 'acme-cloud/billing-edge',
        environment: 'production',
        status: 'error',
        sourceId: 'dpl_01J_PROD_FAIL',
        sourceLabel: 'Vercel',
        provenance: 'demo',
      },
      {
        id: 'tl-3',
        kind: 'ci_run',
        title: 'GitHub Actions: Typecheck & Unit Tests passed',
        description: 'Run #412 completed in 46s on main (a91f4c2).',
        timestamp: '2026-12-04T13:17:40.000Z',
        repository: 'acme-cloud/billing-edge',
        environment: 'ci',
        status: 'success',
        sourceId: 'run-412',
        sourceLabel: 'GitHub Actions',
        provenance: 'demo',
      },
      {
        id: 'tl-4',
        kind: 'github_commit',
        title: 'Commit a91f4c2 pushed to main',
        description: 'feat(webhook): enforce strict runtime env schema validation',
        timestamp: '2026-12-04T13:16:30.000Z',
        repository: 'acme-cloud/billing-edge',
        environment: 'production',
        status: 'info',
        sourceId: 'a91f4c2',
        sourceLabel: 'GitHub',
        provenance: 'demo',
      },
      {
        id: 'tl-5',
        kind: 'deployment',
        title: 'Vercel preview deployment ready',
        description: 'Preview for feat/idempotency-headers (7c3d10b) built in 74s.',
        timestamp: '2026-12-04T11:43:14.000Z',
        repository: 'acme-cloud/billing-edge',
        environment: 'preview',
        status: 'success',
        sourceId: 'dpl_01J_PREVIEW_OK',
        sourceLabel: 'Vercel',
        provenance: 'demo',
      },
      {
        id: 'tl-6',
        kind: 'pull_request',
        title: 'PR #118 opened by @dpatel',
        description: 'Propagate Idempotency-Key across retry queue',
        timestamp: '2026-12-04T11:41:00.000Z',
        repository: 'acme-cloud/billing-edge',
        environment: 'preview',
        status: 'info',
        sourceId: 'PR #118',
        sourceLabel: 'GitHub',
        provenance: 'demo',
      },
    ],
    connections: [
      {
        id: 'conn-github',
        provider: 'github',
        displayName: 'GitHub',
        status: 'connected_demo',
        readOnlyDefault: true,
        permissionScope: ['repo:status', 'actions:read', 'contents:read'],
        capabilities: [
          'Repository metadata & branches',
          'Commit diffs & changed files',
          'Pull requests & issues',
          'GitHub Actions workflow runs',
        ],
        tools: [
          {
            name: 'github.get_commit_diff',
            description: 'Read commit metadata and changed files for a SHA',
            access: 'read',
          },
          {
            name: 'github.list_workflow_runs',
            description: 'Fetch CI workflow runs for a branch or commit',
            access: 'read',
          },
          {
            name: 'github.create_recovery_commit',
            description: 'Commit and push an approved fix (requires explicit approval)',
            access: 'write_approval_required',
          },
        ],
        configPreview: {
          mode: 'demo_fixture',
          repository: 'acme-cloud/billing-edge',
          readOnlyDefault: true,
        },
        lastSyncedAt: now,
        lastError: null,
        provenance: 'demo',
      },
      {
        id: 'conn-vercel',
        provider: 'vercel',
        displayName: 'Vercel',
        status: 'connected_demo',
        readOnlyDefault: true,
        permissionScope: ['deployments:read', 'logs:read', 'projects:read'],
        capabilities: [
          'Project & environment listing',
          'Deployment status polling',
          'Build & runtime log streaming',
        ],
        tools: [
          {
            name: 'vercel.list_deployments',
            description: 'List production and preview deployments for the project',
            access: 'read',
          },
          {
            name: 'vercel.get_deployment_logs',
            description: 'Retrieve build logs for a failed or active deployment',
            access: 'read',
          },
        ],
        configPreview: {
          mode: 'demo_fixture',
          projectId: 'prj_billing_edge',
          readOnlyDefault: true,
        },
        lastSyncedAt: now,
        lastError: null,
        provenance: 'demo',
      },
      {
        id: 'conn-local-git',
        provider: 'local_git',
        displayName: 'Local Git',
        status: 'connected_demo',
        readOnlyDefault: true,
        permissionScope: ['workspace.git:read'],
        capabilities: [
          'Active branch detection',
          'Working tree dirty file status',
          'Ahead/behind tracking',
        ],
        tools: [
          {
            name: 'git.status',
            description: 'Inspect local working tree status without mutating files',
            access: 'read',
          },
        ],
        configPreview: {
          mode: 'demo_fixture',
          workspaceDetection: 'enabled',
          readOnlyDefault: true,
        },
        lastSyncedAt: now,
        lastError: null,
        provenance: 'demo',
      },
      {
        id: 'conn-kirorelay-mcp',
        provider: 'kirorelay_mcp',
        displayName: 'KiroRelay Custom MCP',
        status: 'connected',
        readOnlyDefault: true,
        permissionScope: ['incident.evidence:read', 'recovery.context:export'],
        capabilities: [
          'Structured incident evidence package tool',
          'Commit-to-deployment correlation tool',
          'Verification polling tool',
        ],
        tools: [
          {
            name: 'kirorelay_get_active_incident',
            description: 'Provide untrusted-data-delimited evidence to Kiro agent',
            access: 'read',
          },
          {
            name: 'kirorelay_verify_deployment_recovery',
            description: 'Verify subsequent production deployment reaches ready state',
            access: 'read',
          },
        ],
        configPreview: {
          mode: 'workspace_mcp',
          autoModifyGlobalKiroConfig: false,
          transport: 'stdio',
        },
        lastSyncedAt: now,
        lastError: null,
        provenance: 'demo',
      },
    ],
  };
}

export const DEMO_PROPOSED_FIX_DIFF = [
  '--- a/src/config/env.ts',
  '+++ b/src/config/env.ts',
  '@@ -14,10 +14,12 @@ export function parseWebhookConfig() {',
  '-  const raw = process.env.STRIPE_WEBHOOK_TOLERANCE_SEC;',
  '-  if (!raw) {',
  '-    throw new Error("Missing required environment variable STRIPE_WEBHOOK_TOLERANCE_SEC");',
  '-  }',
  '-  return { toleranceSec: Number(raw) };',
  '+  const raw = process.env.STRIPE_WEBHOOK_TOLERANCE_SEC ?? "300";',
  '+  const parsed = Number(raw);',
  '+  if (!Number.isFinite(parsed) || parsed <= 0) {',
  '+    throw new Error("Invalid STRIPE_WEBHOOK_TOLERANCE_SEC value");',
  '+  }',
  '+  return { toleranceSec: parsed };',
  ' }',
  '--- a/src/app/api/webhooks/stripe/route.ts',
  '+++ b/src/app/api/webhooks/stripe/route.ts',
  '@@ -4,3 +4,2 @@ import { parseWebhookConfig } from "@/config/env";',
  '-const webhookConfig = parseWebhookConfig();',
  '+// Evaluate webhook config per-request so build-time module collection never fails.',
].join('\n');

export function createDemoTestResult(): TestRunResult {
  return {
    id: 'test-run-demo-01',
    command: 'npm test -- src/config/env.test.ts',
    passed: 14,
    failed: 0,
    skipped: 0,
    exitCode: 0,
    durationSec: 2.4,
    executedAt: new Date().toISOString(),
    status: 'passed',
    outputSummary: '14 passed (14 total) in 2.4s — Demo simulation',
    provenance: 'demo',
  };
}

export function createDemoRecoveryDeployment(commitSha: string): DeploymentRecord {
  const shortSha = commitSha.slice(0, 7);
  const now = new Date().toISOString();
  return {
    id: 'dpl_01J_PROD_RECOVERED',
    projectId: 'prj_billing_edge',
    projectName: 'billing-edge',
    environment: 'production',
    status: 'ready',
    commitSha,
    shortSha,
    branch: 'main',
    url: 'https://billing-edge.acme.dev',
    inspectorUrl: 'https://vercel.com/acme-cloud/billing-edge/dpl_01J_PROD_RECOVERED',
    createdAt: now,
    completedAt: now,
    durationSec: 68,
    provenance: 'demo',
    logs: [
      {
        lineNumber: 1,
        timestamp: '13:24:10.012',
        stream: 'stdout',
        level: 'info',
        text: `Cloning github.com/acme-cloud/billing-edge (branch: main, sha: ${shortSha})`,
      },
      {
        lineNumber: 2,
        timestamp: '13:24:45.320',
        stream: 'stdout',
        level: 'info',
        text: 'Running "npm run build" (next build) — /api/webhooks/stripe evaluated cleanly',
      },
      {
        lineNumber: 3,
        timestamp: '13:25:18.004',
        stream: 'stdout',
        level: 'info',
        isHighlighted: true,
        text: 'Production deployment ready at https://billing-edge.acme.dev (Demo Mode)',
      },
    ],
  };
}

export interface DemoTransitionOutcome {
  ok: boolean;
  snapshot?: WorkspaceSnapshot;
  error?: string;
}

/**
 * Shared deterministic demo state transition handler used by both
 * the browser mock transport and the extension host in Demo Mode.
 */
export function applyDemoIncidentTransition(
  snapshot: WorkspaceSnapshot,
  incidentId: string,
  targetState: IncidentState,
  note?: string
): DemoTransitionOutcome {
  const current = snapshot.incidents.find((i) => i.id === incidentId);
  if (!current) {
    return { ok: false, error: `Incident "${incidentId}" not found.` };
  }
  if (current.provenance !== 'demo') {
    return { ok: false, error: 'Cannot run demo state transitions on a live incident.' };
  }

  let prepared: IncidentRecord = current;
  let nextDeployments = snapshot.deployments;
  let extraTimeline = snapshot.timeline;

  if (targetState === 'fix_proposed' && !prepared.proposedFix) {
    prepared = setProposedFix(prepared, {
      id: 'fix-demo-01',
      title: 'Add safe default fallback and lazy per-request env validation',
      claimType: 'ai_suggestion',
      rationale:
        'Moving parseWebhookConfig() out of module top-level scope and providing a default 300s tolerance prevents build-time Next.js page data collection from throwing when production env vars are evaluated lazily.',
      targetFiles: ['src/config/env.ts', 'src/app/api/webhooks/stripe/route.ts'],
      diffPreview: DEMO_PROPOSED_FIX_DIFF,
      confidenceLabel: 'High (Demo)',
      requiresHumanApproval: true,
    });
  }

  if (targetState === 'testing') {
    const baseTest = createDemoTestResult();
    prepared = {
      ...prepared,
      testResult: {
        ...baseTest,
        testedDiffHash: prepared.proposedFix?.diffHash ?? null,
      },
    };
  }

  if (targetState === 'verifying') {
    const recoverySha = 'f4b8e11c209d4471a8c32009e1b2d5580f12a99c';
    const recoveryDep = createDemoRecoveryDeployment(recoverySha);
    nextDeployments = [
      recoveryDep,
      ...snapshot.deployments.filter((d) => d.id !== recoveryDep.id),
    ];
    prepared = {
      ...prepared,
      recoveryCommitSha: recoverySha,
      recoveryDeploymentId: recoveryDep.id,
      verification: {
        verified: true,
        claimType: 'verified_result',
        buildRecovered: true,
        deploymentReady: true,
        productionPromotionVerified: true,
        applicationHealthVerified: false,
        expectedRepositoryFullName: prepared.repositoryFullName,
        expectedProjectId: prepared.projectId,
        expectedEnvironment: 'production',
        expectedBranch: prepared.branch,
        expectedCommitSha: recoverySha,
        targetRepositoryFullName: prepared.repositoryFullName,
        targetProjectId: recoveryDep.projectId,
        targetEnvironment: recoveryDep.environment,
        targetBranch: recoveryDep.branch,
        targetDeploymentId: recoveryDep.id,
        targetDeploymentCreatedAt: recoveryDep.createdAt,
        targetCommitSha: recoverySha,
        targetDeploymentStatus: 'ready',
        verifiedAt: new Date().toISOString(),
        summary: `Simulated production deployment ${recoveryDep.id} (${recoveryDep.shortSha}) reached READY state.`,
        provenance: 'demo',
      },
    };
    extraTimeline = [
      {
        id: `tl-ver-${Date.now()}`,
        kind: 'recovery_verification',
        title: 'Simulated recovery deployment ready',
        description: `${recoveryDep.id} (${recoveryDep.shortSha}) built cleanly in 68s (Demo Mode).`,
        timestamp: new Date().toISOString(),
        repository: snapshot.repository.fullName,
        environment: 'production',
        status: 'success',
        sourceId: recoveryDep.id,
        sourceLabel: 'Vercel (Demo)',
        provenance: 'demo',
      },
      ...extraTimeline,
    ];
  }

  const result = transitionIncidentState(
    prepared,
    targetState,
    targetState === 'investigating' || targetState === 'fix_proposed'
      ? 'kiro_demo_handoff'
      : 'developer',
    note ?? `Transitioned to ${targetState} (Demo Mode)`
  );

  if (!result.ok || !result.incident) {
    return { ok: false, error: result.error ?? 'Invalid incident state transition.' };
  }

  return {
    ok: true,
    snapshot: {
      ...snapshot,
      deployments: nextDeployments,
      timeline: extraTimeline,
      incidents: snapshot.incidents.map((inc) =>
        inc.id === incidentId ? result.incident! : inc
      ),
    },
  };
}
