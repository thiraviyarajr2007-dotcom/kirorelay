import { z } from 'zod';
import { IncidentStateSchema } from './messages.js';

export const ProvenanceSchema = z.enum(['demo', 'live']);

export const ChangedFileSchema = z.object({
  path: z.string(),
  status: z.enum(['added', 'modified', 'deleted', 'renamed']),
  additions: z.number(),
  deletions: z.number(),
  patchPreview: z.string().optional(),
});

export const WorkspaceSnapshotSchema = z
  .object({
    workspaceName: z.string().min(1),
    workspaceDetected: z.boolean(),
    lastRefreshedAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid ISO timestamp'),
    provenance: ProvenanceSchema,
    partialErrors: z.array(z.string()).optional(),
    repository: z.object({
      id: z.string(),
      owner: z.string(),
      name: z.string(),
      fullName: z.string(),
      defaultBranch: z.string(),
      visibility: z.enum(['public', 'private']),
      url: z.string(),
      language: z.string(),
      openIssuesCount: z.number(),
      openPullRequestsCount: z.number(),
      lastSyncedAt: z.string(),
      provenance: ProvenanceSchema,
    }),
    localStatus: z.object({
      workspaceRoot: z.string().nullable(),
      isGitRepo: z.boolean(),
      remoteUrl: z.string().nullable(),
      remoteOwner: z.string().nullable(),
      remoteRepo: z.string().nullable(),
      branch: z.string(),
      headSha: z.string().nullable(),
      detachedHead: z.boolean(),
      ahead: z.number(),
      behind: z.number(),
      dirtyFiles: z.array(
        z.object({
          path: z.string(),
          state: z.enum(['modified', 'untracked', 'staged']),
        })
      ),
      workspaceFoldersCount: z.number(),
      lastCheckedAt: z.string(),
      provenance: ProvenanceSchema,
    }),
    commits: z.array(
      z.object({
        sha: z.string(),
        shortSha: z.string(),
        message: z.string(),
        authorName: z.string(),
        authorHandle: z.string(),
        committedAt: z.string(),
        branch: z.string(),
        url: z.string(),
        ciStatus: z.enum(['success', 'failure', 'running', 'pending', 'unknown']),
        changedFiles: z.array(ChangedFileSchema),
        provenance: ProvenanceSchema,
      })
    ),
    workflowRuns: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        workflowFile: z.string(),
        branch: z.string(),
        commitSha: z.string(),
        status: z.enum(['completed', 'in_progress', 'queued']),
        conclusion: z.enum(['success', 'failure', 'cancelled', 'neutral']).nullable(),
        durationSec: z.number(),
        startedAt: z.string(),
        url: z.string(),
        provenance: ProvenanceSchema,
      })
    ),
    vercelProject: z.object({
      id: z.string(),
      name: z.string(),
      framework: z.string(),
      nodeVersion: z.string(),
      productionUrl: z.string(),
      gitRepository: z.string(),
      provenance: ProvenanceSchema,
    }),
    deployments: z.array(
      z.object({
        id: z.string(),
        projectId: z.string(),
        projectName: z.string(),
        environment: z.enum(['production', 'preview']),
        status: z.enum(['ready', 'building', 'queued', 'error', 'canceled']),
        commitSha: z.string(),
        shortSha: z.string(),
        branch: z.string(),
        url: z.string(),
        inspectorUrl: z.string(),
        createdAt: z.string(),
        completedAt: z.string().nullable(),
        durationSec: z.number().nullable(),
        aliases: z.array(z.string()).optional(),
        aliasAssigned: z.boolean().optional(),
        errorCode: z.string().optional(),
        errorSummary: z.string().optional(),
        logs: z.array(
          z.object({
            lineNumber: z.number(),
            timestamp: z.string(),
            stream: z.enum(['stdout', 'stderr']),
            level: z.enum(['info', 'warn', 'error']),
            text: z.string(),
            isHighlighted: z.boolean().optional(),
          })
        ),
        provenance: ProvenanceSchema,
      })
    ),
    incidents: z.array(
      z
        .object({
          id: z.string(),
          title: z.string(),
          severity: z.enum(['critical', 'high', 'medium']),
          state: IncidentStateSchema,
          repositoryFullName: z.string(),
          projectId: z.string(),
          failedDeploymentId: z.string(),
          correlatedCommitSha: z.string(),
          correlationConfidence: z.enum(['exact_sha', 'branch_only', 'uncertain']),
          branch: z.string(),
          createdAt: z.string(),
          updatedAt: z.string(),
          changedFiles: z.array(ChangedFileSchema),
          proposedFix: z
            .object({
              id: z.string(),
              title: z.string(),
              diffHash: z.string(),
              approvedByHuman: z.boolean(),
              approvedDiffHash: z.string().nullable(),
            })
            .passthrough()
            .nullable(),
          testResult: z
            .object({
              id: z.string(),
              status: z.enum(['passed', 'failed']),
              failed: z.number(),
              exitCode: z.number(),
            })
            .passthrough()
            .nullable(),
          recoveryCommitSha: z.string().nullable(),
          recoveryDeploymentId: z.string().nullable(),
          verification: z
            .object({
              verified: z.boolean(),
              expectedProjectId: z.string(),
              expectedEnvironment: z.enum(['production', 'preview']),
              provenance: ProvenanceSchema,
            })
            .passthrough(),
          provenance: ProvenanceSchema,
        })
        .passthrough()
    ),
    timeline: z.array(
      z
        .object({
          id: z.string(),
          kind: z.string(),
          title: z.string(),
          timestamp: z.string(),
          provenance: ProvenanceSchema,
        })
        .passthrough()
    ),
    connections: z.array(
      z
        .object({
          id: z.string(),
          provider: z.enum(['github', 'vercel', 'local_git', 'kirorelay_mcp']),
          displayName: z.string(),
          status: z.enum([
            'connected_demo',
            'connected',
            'disconnected',
            'permission_required',
            'error',
          ]),
          provenance: ProvenanceSchema,
        })
        .passthrough()
    ),
  })
  .passthrough();
