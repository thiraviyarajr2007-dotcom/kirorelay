import type {
  DeploymentRecord,
  GitBranch,
  GitCommit,
  GitHubIssue,
  LocalWorkingTreeStatus,
  PullRequest,
  RepositoryInfo,
  VercelProject,
  WorkflowRun,
} from './domain.js';

export interface GitHubProviderAdapter {
  readonly providerId: 'github';
  getRepository(owner: string, repo: string): Promise<RepositoryInfo>;
  listBranches(owner: string, repo: string): Promise<GitBranch[]>;
  listCommits(owner: string, repo: string, branch?: string): Promise<GitCommit[]>;
  getCommitDetail(owner: string, repo: string, sha: string): Promise<GitCommit>;
  listPullRequests(owner: string, repo: string): Promise<PullRequest[]>;
  listIssues(owner: string, repo: string): Promise<GitHubIssue[]>;
  listWorkflowRuns(owner: string, repo: string): Promise<WorkflowRun[]>;
}

export interface VercelProviderAdapter {
  readonly providerId: 'vercel';
  listProjects(): Promise<VercelProject[]>;
  getProject(projectId: string): Promise<VercelProject>;
  listDeployments(projectId: string): Promise<DeploymentRecord[]>;
  getDeploymentLogs(deploymentId: string): Promise<DeploymentRecord['logs']>;
}

export interface LocalGitProviderAdapter {
  readonly providerId: 'local_git';
  getWorkingTreeStatus(workspacePath: string): Promise<LocalWorkingTreeStatus>;
}
