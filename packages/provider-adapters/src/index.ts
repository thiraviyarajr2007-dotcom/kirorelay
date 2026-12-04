import type {
  DeploymentRecord,
  GitBranch,
  GitCommit,
  GitHubIssue,
  GitHubProviderAdapter,
  LocalGitProviderAdapter,
  LocalWorkingTreeStatus,
  PullRequest,
  RepositoryInfo,
  VercelProject,
  VercelProviderAdapter,
  WorkflowRun,
  WorkspaceSnapshot,
} from '@kirorelay/contracts';
import { createDemoSnapshot } from '@kirorelay/demo-data';

export * from './localGitAdapter.js';
export * from './liveGitHubAdapter.js';
export * from './liveVercelAdapter.js';
export * from './httpClient.js';

export class DemoGitHubAdapter implements GitHubProviderAdapter {
  readonly providerId = 'github' as const;
  private snapshot: WorkspaceSnapshot;

  constructor(snapshot: WorkspaceSnapshot = createDemoSnapshot()) {
    this.snapshot = snapshot;
  }

  async getRepository(_owner: string, _repo: string): Promise<RepositoryInfo> {
    return this.snapshot.repository;
  }

  async listBranches(_owner: string, _repo: string): Promise<GitBranch[]> {
    return this.snapshot.branches;
  }

  async listCommits(_owner: string, _repo: string, branch?: string): Promise<GitCommit[]> {
    if (!branch) return this.snapshot.commits;
    return this.snapshot.commits.filter((c) => c.branch === branch);
  }

  async getCommitDetail(_owner: string, _repo: string, sha: string): Promise<GitCommit> {
    return (
      this.snapshot.commits.find((c) => c.sha === sha) ??
      this.snapshot.commits[0]!
    );
  }

  async listPullRequests(_owner: string, _repo: string): Promise<PullRequest[]> {
    return this.snapshot.pullRequests;
  }

  async listIssues(_owner: string, _repo: string): Promise<GitHubIssue[]> {
    return this.snapshot.issues;
  }

  async listWorkflowRuns(_owner: string, _repo: string): Promise<WorkflowRun[]> {
    return this.snapshot.workflowRuns;
  }
}

export class DemoVercelAdapter implements VercelProviderAdapter {
  readonly providerId = 'vercel' as const;
  private snapshot: WorkspaceSnapshot;

  constructor(snapshot: WorkspaceSnapshot = createDemoSnapshot()) {
    this.snapshot = snapshot;
  }

  async listProjects(): Promise<VercelProject[]> {
    return [this.snapshot.vercelProject];
  }

  async getProject(_projectId: string): Promise<VercelProject> {
    return this.snapshot.vercelProject;
  }

  async listDeployments(_projectId: string): Promise<DeploymentRecord[]> {
    return this.snapshot.deployments;
  }

  async getDeploymentLogs(deploymentId: string): Promise<DeploymentRecord['logs']> {
    return this.snapshot.deployments.find((d) => d.id === deploymentId)?.logs ?? [];
  }
}

export class DemoLocalGitAdapter implements LocalGitProviderAdapter {
  readonly providerId = 'local_git' as const;
  private snapshot: WorkspaceSnapshot;

  constructor(snapshot: WorkspaceSnapshot = createDemoSnapshot()) {
    this.snapshot = snapshot;
  }

  async getWorkingTreeStatus(_workspacePath: string): Promise<LocalWorkingTreeStatus> {
    return this.snapshot.localStatus;
  }
}
