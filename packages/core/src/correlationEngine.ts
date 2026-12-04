import type {
  DeploymentRecord,
  EvidenceItem,
  GitCommit,
  IncidentRecord,
  RepositoryInfo,
  VercelProject,
  WorkflowRun,
} from '@kirorelay/contracts';
import { redactSensitiveText } from './redaction.js';

export interface CorrelateIncidentsInput {
  repository: RepositoryInfo;
  vercelProject: VercelProject;
  deployments: DeploymentRecord[];
  commits: GitCommit[];
  workflowRuns: WorkflowRun[];
  existingIncidents: IncidentRecord[];
}

export function correlateIncidents(input: CorrelateIncidentsInput): IncidentRecord[] {
  const { repository, vercelProject, deployments, commits, workflowRuns, existingIncidents } = input;
  const existingByDeployment = new Map(
    existingIncidents.map((inc) => [inc.failedDeploymentId, inc])
  );

  const failedDeployments = deployments.filter((d) => d.status === 'error');
  const result: IncidentRecord[] = [];

  for (const dep of failedDeployments) {
    const matchedCommit = commits.find(
      (c) => c.sha === dep.commitSha && c.provenance === dep.provenance
    );
    const hasExactSha = Boolean(dep.commitSha && /^[a-f0-9]{40}$/i.test(dep.commitSha) && matchedCommit);
    const matchedCi = workflowRuns.filter(
      (r) => r.commitSha === dep.commitSha && r.provenance === dep.provenance
    );
    const logExcerpts = dep.logs
      .filter((l) => l.level === 'error' || l.level === 'warn' || l.isHighlighted)
      .slice(-20)
      .map((l) => ({ ...l, text: redactSensitiveText(l.text) }));

    const existing = existingByDeployment.get(dep.id);
    if (existing) {
      if (existing.provenance !== dep.provenance) {
        continue;
      }
      // Enrich existing incident if fresh logs, changedFiles, or CI evidence became available
      const nextChangedFiles =
        existing.changedFiles.length === 0 && matchedCommit?.changedFiles.length
          ? matchedCommit.changedFiles.map((f) => ({
              ...f,
              patchPreview: f.patchPreview ? redactSensitiveText(f.patchPreview) : undefined,
            }))
          : existing.changedFiles;
      const nextLogs = existing.logExcerpts.length === 0 && logExcerpts.length > 0 ? logExcerpts : existing.logExcerpts;
      const nextCi = existing.ciEvidence.length === 0 && matchedCi.length > 0 ? matchedCi : existing.ciEvidence;
      result.push({
        ...existing,
        changedFiles: nextChangedFiles,
        logExcerpts: nextLogs,
        ciEvidence: nextCi,
      });
      continue;
    }

    const correlationConfidence: IncidentRecord['correlationConfidence'] = hasExactSha
      ? 'exact_sha'
      : matchedCommit
      ? 'branch_only'
      : 'uncertain';

    const evidenceItems: EvidenceItem[] = [
      {
        id: `ev-dep-${dep.id}`,
        label: `Vercel ${dep.environment} deployment failed`,
        claimType: 'fact',
        source: `Vercel Deployment ${dep.id}`,
        summary: redactSensitiveText(
          dep.errorSummary ?? `Deployment ${dep.id} exited with status error.`
        ),
        timestamp: dep.completedAt ?? dep.createdAt,
        referenceId: dep.id,
      },
    ];

    if (matchedCommit) {
      evidenceItems.push({
        id: `ev-commit-${matchedCommit.shortSha}`,
        label: 'Exact Commit SHA Correlated',
        claimType: 'fact',
        source: `GitHub Commit ${matchedCommit.shortSha}`,
        summary: redactSensitiveText(
          `${matchedCommit.message} (${matchedCommit.changedFiles.length} changed files)`
        ),
        timestamp: matchedCommit.committedAt,
        referenceId: matchedCommit.sha,
      });
    } else {
      evidenceItems.push({
        id: `ev-uncertain-${dep.id}`,
        label: 'Commit Correlation Uncertain',
        claimType: 'hypothesis',
        source: 'KiroRelay Correlation Engine',
        summary: `Deployment ${dep.id} did not resolve to a fetched commit for SHA "${dep.commitSha || 'missing'}". Temporal proximity alone is not treated as causation.`,
        timestamp: dep.createdAt,
      });
    }

    const now = dep.completedAt ?? dep.createdAt;
    result.push({
      id: `INC-${dep.id.slice(-8).toUpperCase()}`,
      title: redactSensitiveText(
        dep.errorSummary
          ? `${dep.projectName} ${dep.environment} failure: ${dep.errorSummary.slice(0, 80)}`
          : `${dep.projectName} ${dep.environment} deployment ${dep.id} failed`
      ),
      severity: dep.environment === 'production' ? 'critical' : 'medium',
      state: 'ready_for_investigation',
      repositoryFullName: repository.fullName,
      projectId: vercelProject.id,
      failedDeploymentId: dep.id,
      correlatedCommitSha: dep.commitSha,
      correlationConfidence,
      correlationNote: hasExactSha
        ? 'Verified exact 40-character commit SHA match.'
        : 'Exact commit SHA match unavailable; inspect branch and deployment metadata manually.',
      branch: dep.branch,
      createdAt: now,
      updatedAt: now,
      suspectedCause: {
        statement: redactSensitiveText(
          dep.errorSummary ??
            'Build failed during deployment; inspect build log excerpts and correlated commit diff.'
        ),
        claimType: 'hypothesis',
        confidenceNote: hasExactSha
          ? `Hypothesis derived from correlating ${dep.id} with exact commit ${dep.shortSha}.`
          : 'Correlation uncertain: commit metadata could not be verified by exact SHA.',
      },
      evidenceItems,
      changedFiles: (matchedCommit?.changedFiles ?? []).map((f) => ({
        ...f,
        patchPreview: f.patchPreview ? redactSensitiveText(f.patchPreview) : undefined,
      })),
      logExcerpts,
      ciEvidence: matchedCi,
      proposedFix: null,
      testResult: null,
      recoveryCommitSha: null,
      recoveryDeploymentId: null,
      verification: {
        verified: false,
        claimType: 'hypothesis',
        expectedProjectId: vercelProject.id,
        expectedEnvironment: dep.environment,
        expectedCommitSha: null,
        targetProjectId: null,
        targetEnvironment: null,
        targetDeploymentId: null,
        targetCommitSha: null,
        targetDeploymentStatus: null,
        verifiedAt: null,
        summary: 'Awaiting fix proposal, tests, and verified deployment.',
        provenance: dep.provenance,
      },
      transitions: [
        {
          id: `tr-detect-${dep.id}`,
          fromState: null,
          toState: 'detected',
          actor: 'system',
          timestamp: now,
          note: `Failed ${dep.environment} deployment ${dep.id} detected.`,
        },
        {
          id: `tr-ready-${dep.id}`,
          fromState: 'detected',
          toState: 'ready_for_investigation',
          actor: 'system',
          timestamp: now,
          note: `Evidence package assembled (${dep.provenance} mode).`,
        },
      ],
      provenance: dep.provenance,
    });
  }

  for (const existing of existingIncidents) {
    if (!failedDeployments.some((d) => d.id === existing.failedDeploymentId)) {
      result.push(existing);
    }
  }

  return result;
}
