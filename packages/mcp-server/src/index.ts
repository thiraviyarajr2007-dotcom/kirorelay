import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { WorkspaceSnapshot } from '@kirorelay/contracts';
import {
  buildRecoveryContextExport,
  deriveEvidenceProjectStatus,
  loadVerifiedBridgeSnapshot,
  redactSensitiveText,
  wrapUntrustedData,
  type LoadedBridgeState,
} from '@kirorelay/core';
import { createDemoSnapshot } from '@kirorelay/demo-data';

export type SnapshotLoader = () => LoadedBridgeState;

export function defaultBridgeLoader(): LoadedBridgeState {
  const loaded = loadVerifiedBridgeSnapshot();
  if (loaded.ok && loaded.snapshot) {
    return loaded;
  }
  if (process.env.KIRORELAY_ALLOW_DEMO === '1') {
    return { ok: true, snapshot: createDemoSnapshot() };
  }
  return loaded;
}

function jsonContent(payload: unknown, isError = false) {
  return {
    isError,
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function unavailableError(loaded: LoadedBridgeState) {
  return jsonContent(
    {
      stateUnavailable: true,
      error:
        loaded.error ??
        'KiroRelay extension state is unavailable. Open this workspace in Kiro with KiroRelay active.',
    },
    true
  );
}

function registerTool<TArgs>(
  server: McpServer,
  name: string,
  description: string,
  schema: Record<string, z.ZodTypeAny>,
  handler: (args: TArgs) => Promise<ReturnType<typeof jsonContent>>
): void {
  // Cast avoids TypeScript 5.8 recursive type-instantiation explosion in @modelcontextprotocol/sdk + zod
  (server.tool as unknown as (
    n: string,
    d: string,
    s: Record<string, z.ZodTypeAny>,
    h: (args: TArgs) => Promise<ReturnType<typeof jsonContent>>
  ) => void)(name, description, schema, handler);
}

export function createKiroRelayMcpServer(
  loadSnapshot: SnapshotLoader = defaultBridgeLoader
): McpServer {
  const server = new McpServer({
    name: 'kirorelay-mcp',
    version: '0.1.0',
  });

  registerTool<Record<string, never>>(
    server,
    'kirorelay_get_project_health',
    'Get evidence-based project health status, provenance (demo vs live), active incident count, and provider connection status.',
    {},
    async () => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot: WorkspaceSnapshot = loaded.snapshot;
      const status = deriveEvidenceProjectStatus(snapshot);
      return jsonContent({
        provenance: snapshot.provenance,
        workspaceName: snapshot.workspaceName,
        repository: snapshot.repository.fullName,
        branch: snapshot.localStatus.branch,
        lastRefreshedAt: snapshot.lastRefreshedAt,
        health: status,
        activeIncidentsCount: snapshot.incidents.filter(
          (i) => i.state !== 'recovered' && i.state !== 'cancelled'
        ).length,
      });
    }
  );

  registerTool<{ includeTerminal?: boolean }>(
    server,
    'kirorelay_list_incidents',
    'List all tracked deployment incidents with state, severity, correlated commit SHA, and provenance.',
    {
      includeTerminal: z.boolean().optional().describe('Include recovered or cancelled incidents'),
    },
    async ({ includeTerminal = true }) => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot = loaded.snapshot;
      const items = snapshot.incidents
        .filter((i) => includeTerminal || (i.state !== 'recovered' && i.state !== 'cancelled'))
        .map((i) => ({
          id: i.id,
          title: redactSensitiveText(i.title),
          state: i.state,
          severity: i.severity,
          failedDeploymentId: i.failedDeploymentId,
          correlatedCommitSha: i.correlatedCommitSha,
          correlationConfidence: i.correlationConfidence,
          provenance: i.provenance,
        }));
      return jsonContent({ provenance: snapshot.provenance, incidents: items });
    }
  );

  registerTool<{ incidentId?: string }>(
    server,
    'kirorelay_get_active_incident',
    'Get the active incident (or a specific incident by ID) with redacted evidence, suspected-cause hypothesis, and changed files.',
    {
      incidentId: z.string().min(1).max(120).optional(),
    },
    async ({ incidentId }) => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot = loaded.snapshot;
      const inc = incidentId
        ? snapshot.incidents.find((i) => i.id === incidentId)
        : snapshot.incidents.find((i) => i.state !== 'recovered' && i.state !== 'cancelled') ??
          snapshot.incidents[0];
      if (!inc) {
        return jsonContent({ error: 'No matching incident found.', provenance: snapshot.provenance });
      }
      return jsonContent({
        provenance: inc.provenance,
        id: inc.id,
        title: redactSensitiveText(inc.title),
        state: inc.state,
        suspectedCause: {
          claimType: inc.suspectedCause.claimType,
          statement: redactSensitiveText(inc.suspectedCause.statement),
        },
        changedFiles: inc.changedFiles.map((f) => ({
          ...f,
          patchPreview: f.patchPreview ? wrapUntrustedData(`diff:${f.path}`, f.patchPreview) : undefined,
        })),
        evidenceItems: inc.evidenceItems,
      });
    }
  );

  registerTool<{ deploymentId?: string }>(
    server,
    'kirorelay_get_deployment_status',
    'Get status, commit SHA, environment, and URL for a specific Vercel deployment or the latest production deployment.',
    {
      deploymentId: z.string().min(1).max(120).optional(),
    },
    async ({ deploymentId }) => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot = loaded.snapshot;
      const dep = deploymentId
        ? snapshot.deployments.find((d) => d.id === deploymentId)
        : snapshot.deployments.find((d) => d.environment === 'production') ?? snapshot.deployments[0];
      if (!dep) {
        return jsonContent({ error: 'Deployment not found.', provenance: snapshot.provenance });
      }
      return jsonContent({
        provenance: dep.provenance,
        id: dep.id,
        projectId: dep.projectId,
        environment: dep.environment,
        status: dep.status,
        commitSha: dep.commitSha,
        branch: dep.branch,
        url: dep.url,
        errorCode: dep.errorCode,
        errorSummary: dep.errorSummary ? redactSensitiveText(dep.errorSummary) : undefined,
      });
    }
  );

  registerTool<{ deploymentId: string; level?: 'all' | 'error' | 'warn' | 'info' }>(
    server,
    'kirorelay_get_build_logs',
    'Retrieve redacted, untrusted-data-bounded build logs for a deployment.',
    {
      deploymentId: z.string().min(1).max(120),
      level: z.enum(['all', 'error', 'warn', 'info']).optional(),
    },
    async ({ deploymentId, level = 'all' }) => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot = loaded.snapshot;
      const dep = snapshot.deployments.find((d) => d.id === deploymentId);
      if (!dep) {
        return jsonContent({ error: `Deployment "${deploymentId}" not found.` }, true);
      }
      const lines = dep.logs
        .filter((l) => level === 'all' || l.level === level)
        .map((l) => `[L${l.lineNumber}][${l.level}] ${redactSensitiveText(l.text)}`)
        .join('\n');
      return jsonContent({
        provenance: dep.provenance,
        deploymentId: dep.id,
        logsComplete: dep.logs.length > 0,
        logs: wrapUntrustedData(`vercel_logs:${dep.id}`, lines),
      });
    }
  );

  registerTool<{ deploymentId: string }>(
    server,
    'kirorelay_correlate_deployment_commit',
    'Correlate a failed deployment to its exact GitHub commit SHA, changed files, and CI workflow runs.',
    {
      deploymentId: z.string().min(1).max(120),
    },
    async ({ deploymentId }) => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot = loaded.snapshot;
      const dep = snapshot.deployments.find((d) => d.id === deploymentId);
      if (!dep) {
        return jsonContent({ error: `Deployment "${deploymentId}" not found.` }, true);
      }
      const commit = snapshot.commits.find((c) => c.sha === dep.commitSha);
      const ciRuns = snapshot.workflowRuns.filter((r) => r.commitSha === dep.commitSha);
      return jsonContent({
        provenance: dep.provenance,
        deploymentId: dep.id,
        commitSha: dep.commitSha,
        exactShaMatched: Boolean(commit),
        commit: commit
          ? {
              sha: commit.sha,
              message: redactSensitiveText(commit.message),
              authorHandle: commit.authorHandle,
              changedFiles: commit.changedFiles,
            }
          : null,
        ciRuns,
      });
    }
  );

  registerTool<{ incidentId: string }>(
    server,
    'kirorelay_get_recovery_context',
    'Export the complete redacted RecoveryContextExport JSON for an incident with untrusted-data boundaries.',
    {
      incidentId: z.string().min(1).max(120),
    },
    async ({ incidentId }) => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot = loaded.snapshot;
      const inc = snapshot.incidents.find((i) => i.id === incidentId);
      if (!inc) {
        return jsonContent({ error: `Incident "${incidentId}" not found.` }, true);
      }
      const dep = snapshot.deployments.find((d) => d.id === inc.failedDeploymentId);
      const commit = snapshot.commits.find((c) => c.sha === inc.correlatedCommitSha);
      const ctx = buildRecoveryContextExport(inc, dep, commit);
      return jsonContent(ctx);
    }
  );

  registerTool<{ incidentId: string; expectedCommitSha?: string }>(
    server,
    'kirorelay_verify_deployment_recovery',
    'Read-only observation: check whether a subsequent deployment matching project, environment, branch, and exact recovery commit SHA is ready.',
    {
      incidentId: z.string().min(1).max(120),
      expectedCommitSha: z.string().regex(/^[a-f0-9]{40}$/i).optional(),
    },
    async ({ incidentId, expectedCommitSha }) => {
      const loaded = loadSnapshot();
      if (!loaded.ok || !loaded.snapshot) return unavailableError(loaded);
      const snapshot = loaded.snapshot;
      const inc = snapshot.incidents.find((i) => i.id === incidentId);
      if (!inc) {
        return jsonContent({ error: `Incident "${incidentId}" not found.` }, true);
      }
      const sha = expectedCommitSha ?? inc.recoveryCommitSha;
      if (
        expectedCommitSha &&
        inc.recoveryCommitSha &&
        expectedCommitSha.toLowerCase() !== inc.recoveryCommitSha.toLowerCase()
      ) {
        return jsonContent(
          {
            verified: false,
            readOnlyObservation: true,
            provenance: inc.provenance,
            error: `Caller-supplied expectedCommitSha "${expectedCommitSha}" does not match recorded recoveryCommitSha "${inc.recoveryCommitSha}".`,
          },
          true
        );
      }
      if (!sha || !/^[a-f0-9]{40}$/i.test(sha)) {
        return jsonContent({
          verified: false,
          readOnlyObservation: true,
          provenance: inc.provenance,
          reason: 'No valid 40-character recoveryCommitSha recorded yet for this incident.',
        });
      }

      const matchingDep = snapshot.deployments.find(
        (d) =>
          d.id !== inc.failedDeploymentId &&
          d.projectId === inc.projectId &&
          d.environment === inc.verification.expectedEnvironment &&
          d.branch === inc.branch &&
          d.commitSha === sha &&
          d.provenance === inc.provenance
      );

      const testsPassed = Boolean(
        inc.testResult &&
          inc.testResult.status === 'passed' &&
          inc.testResult.failed === 0 &&
          inc.testResult.exitCode === 0
      );
      const approvalValid = Boolean(
        inc.proposedFix?.approvedByHuman &&
          inc.proposedFix.approvedDiffHash === inc.proposedFix.diffHash
      );
      const depAgeMs = matchingDep ? Date.now() - Date.parse(matchingDep.createdAt) : Infinity;
      const deploymentFresh = Boolean(matchingDep && !Number.isNaN(depAgeMs) && depAgeMs <= 24 * 60 * 60 * 1000);

      const deploymentReady = Boolean(matchingDep && matchingDep.status === 'ready' && deploymentFresh);
      const productionPromotionVerified = Boolean(
        deploymentReady && matchingDep?.environment === 'production' && matchingDep?.aliasAssigned
      );
      const verified = Boolean(deploymentReady && testsPassed && approvalValid);

      return jsonContent({
        verified,
        readOnlyObservation: true,
        note: 'Read-only observation only; incident state transitions are persisted exclusively by the extension host.',
        provenance: inc.provenance,
        incidentId: inc.id,
        buildRecovered: deploymentReady,
        deploymentReady,
        productionPromotionVerified,
        applicationHealthVerified: Boolean(inc.verification.applicationHealthVerified),
        testsPassed,
        approvalValid,
        deploymentFresh,
        expectedProjectId: inc.projectId,
        expectedEnvironment: inc.verification.expectedEnvironment,
        expectedCommitSha: sha,
        deployment: matchingDep
          ? {
              id: matchingDep.id,
              status: matchingDep.status,
              url: matchingDep.url,
              createdAt: matchingDep.createdAt,
              completedAt: matchingDep.completedAt,
            }
          : null,
      });
    }
  );

  return server;
}
