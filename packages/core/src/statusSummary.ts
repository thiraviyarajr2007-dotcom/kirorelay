import type { WorkspaceSnapshot } from '@kirorelay/contracts';

export type ProjectHealthLevel =
  | 'healthy'
  | 'verifying'
  | 'attention_required'
  | 'degraded'
  | 'partially_available'
  | 'stale'
  | 'disconnected'
  | 'unknown';

export interface EvidenceProjectStatus {
  level: ProjectHealthLevel;
  headline: string;
  rationale: string;
}

export const DEFAULT_STALE_MS = 15 * 60 * 1000;

export function deriveEvidenceProjectStatus(
  snapshot: WorkspaceSnapshot,
  nowMs: number = Date.now(),
  staleThresholdMs: number = DEFAULT_STALE_MS
): EvidenceProjectStatus {
  const activeIncidents = snapshot.incidents.filter(
    (inc) => inc.state !== 'recovered' && inc.state !== 'cancelled'
  );
  const latestProdDeployment = snapshot.deployments.find((d) => d.environment === 'production');
  const latestCi = snapshot.workflowRuns[0];

  if (activeIncidents.length > 0) {
    const primary = activeIncidents[0]!;
    if (primary.state === 'verifying' || primary.state === 'awaiting_deployment') {
      return {
        level: 'verifying',
        headline: 'Recovery in progress — awaiting verification',
        rationale: `Incident "${primary.title}" is currently in "${primary.state}". Recovery is not claimed until a production deployment is verified ready.`,
      };
    }
    return {
      level: 'attention_required',
      headline: `${activeIncidents.length} active production incident`,
      rationale: `Deployment ${primary.failedDeploymentId} failed on commit ${primary.correlatedCommitSha.slice(0, 7)}. Evidence package is ready.`,
    };
  }

  if (snapshot.provenance === 'live') {
    const githubConn = snapshot.connections.find((c) => c.provider === 'github');
    const vercelConn = snapshot.connections.find((c) => c.provider === 'vercel');
    const githubOk = githubConn?.status === 'connected';
    const vercelOk = vercelConn?.status === 'connected';

    if (!githubOk && !vercelOk) {
      return {
        level: 'disconnected',
        headline: 'Providers disconnected',
        rationale: 'Connect GitHub and Vercel in MCP Connections to monitor live deployments and CI.',
      };
    }

    if (!githubOk || !vercelOk || (snapshot.partialErrors && snapshot.partialErrors.length > 0)) {
      return {
        level: 'partially_available',
        headline: 'Partial provider telemetry',
        rationale:
          snapshot.partialErrors?.[0] ??
          'One or more providers are disconnected; full health cannot be confirmed.',
      };
    }

    const refreshedMs = Date.parse(snapshot.lastRefreshedAt);
    if (!Number.isNaN(refreshedMs) && nowMs - refreshedMs > staleThresholdMs) {
      return {
        level: 'stale',
        headline: 'Workspace telemetry is stale',
        rationale: `Last refresh was over ${Math.round(staleThresholdMs / 60000)} minutes ago. Refresh to verify current status.`,
      };
    }
  }

  if (latestProdDeployment?.status === 'error') {
    return {
      level: 'attention_required',
      headline: 'Latest production deployment failed',
      rationale: `Deployment ${latestProdDeployment.id} ended in error.`,
    };
  }

  if (latestCi?.conclusion === 'failure') {
    return {
      level: 'degraded',
      headline: 'Latest CI workflow failed',
      rationale: `Workflow "${latestCi.name}" failed on ${latestCi.branch}.`,
    };
  }

  if (!latestProdDeployment || !latestCi) {
    return {
      level: 'unknown',
      headline: 'Insufficient evidence for health verification',
      rationale:
        'Both a production deployment record and a recent CI workflow run are required before claiming healthy status.',
    };
  }

  if (latestProdDeployment.status === 'ready' && latestCi.conclusion === 'success') {
    return {
      level: 'healthy',
      headline: 'Production and CI verified healthy',
      rationale: `Production deployment ${latestProdDeployment.id} (${latestProdDeployment.shortSha}) is ready and CI passed.`,
    };
  }

  return {
    level: 'degraded',
    headline: 'Deployment or CI state is pending',
    rationale: `Deployment status: ${latestProdDeployment.status}; CI conclusion: ${latestCi.conclusion ?? latestCi.status}.`,
  };
}
