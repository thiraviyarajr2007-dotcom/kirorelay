import type {
  ChangedFile,
  GitBranch,
  GitCommit,
  GitHubIssue,
  GitHubProviderAdapter,
  PullRequest,
  RepositoryInfo,
  WorkflowRun,
} from '@kirorelay/contracts';
import { redactSensitiveText } from '@kirorelay/core';
import { fetchJsonWithRetry } from './httpClient.js';

export class LiveGitHubAdapter implements GitHubProviderAdapter {
  readonly providerId = 'github' as const;
  private readonly baseUrl = 'https://api.github.com';

  constructor(private readonly token: string) {}

  private get headers(): Record<string, string> {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'KiroRelay/0.1.0',
    };
  }

  private redact(text: string): string {
    return redactSensitiveText(text, [this.token]);
  }

  async testConnection(): Promise<{ ok: boolean; login?: string; error?: string }> {
    try {
      const user = await fetchJsonWithRetry<{ login: string }>(
        'github',
        `${this.baseUrl}/user`,
        { headers: this.headers, retries: 0, knownSecrets: [this.token] }
      );
      return { ok: true, login: user.login };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? this.redact(err.message) : 'GitHub auth failed',
      };
    }
  }

  async getRepository(owner: string, repo: string): Promise<RepositoryInfo> {
    const data = await fetchJsonWithRetry<{
      id: number;
      name: string;
      full_name: string;
      default_branch: string;
      private: boolean;
      html_url: string;
      language: string | null;
      open_issues_count: number;
    }>('github', `${this.baseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
      headers: this.headers,
      knownSecrets: [this.token],
    });

    return {
      id: String(data.id),
      owner,
      name: data.name,
      fullName: data.full_name,
      defaultBranch: data.default_branch,
      visibility: data.private ? 'private' : 'public',
      url: data.html_url,
      language: data.language ?? 'Unknown',
      openIssuesCount: data.open_issues_count,
      openPullRequestsCount: 0,
      lastSyncedAt: new Date().toISOString(),
      provenance: 'live',
    };
  }

  async listBranches(owner: string, repo: string): Promise<GitBranch[]> {
    const data = await fetchJsonWithRetry<
      Array<{ name: string; commit: { sha: string }; protected: boolean }>
    >(
      'github',
      `${this.baseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches?per_page=30`,
      { headers: this.headers, knownSecrets: [this.token] }
    );
    const now = new Date().toISOString();
    return data.map((b, idx) => ({
      name: b.name,
      commitSha: b.commit.sha,
      protected: b.protected,
      isDefault: idx === 0,
      updatedAt: now,
    }));
  }

  async listCommits(owner: string, repo: string, branch?: string): Promise<GitCommit[]> {
    const qs = branch ? `?sha=${encodeURIComponent(branch)}&per_page=30` : '?per_page=30';
    const data = await fetchJsonWithRetry<
      Array<{
        sha: string;
        html_url: string;
        commit: {
          message: string;
          author: { name: string; date: string };
        };
        author: { login: string } | null;
      }>
    >(
      'github',
      `${this.baseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits${qs}`,
      { headers: this.headers, knownSecrets: [this.token] }
    );

    return data.map((c) => ({
      sha: c.sha,
      shortSha: c.sha.slice(0, 7),
      message: this.redact(c.commit.message.split('\n')[0] ?? ''),
      authorName: c.commit.author.name,
      authorHandle: c.author?.login ?? c.commit.author.name,
      committedAt: c.commit.author.date,
      branch: branch ?? 'default',
      url: c.html_url,
      ciStatus: 'unknown',
      changedFiles: [],
      provenance: 'live',
    }));
  }

  async getCommitDetail(owner: string, repo: string, sha: string): Promise<GitCommit> {
    const c = await fetchJsonWithRetry<{
      sha: string;
      html_url: string;
      commit: { message: string; author: { name: string; date: string } };
      author: { login: string } | null;
      files?: Array<{
        filename: string;
        status: 'added' | 'modified' | 'removed' | 'renamed';
        additions: number;
        deletions: number;
        patch?: string;
      }>;
    }>(
      'github',
      `${this.baseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits/${encodeURIComponent(sha)}`,
      { headers: this.headers, knownSecrets: [this.token] }
    );

    const changedFiles: ChangedFile[] = (c.files ?? []).slice(0, 25).map((f) => ({
      path: f.filename,
      status: f.status === 'removed' ? 'deleted' : f.status,
      additions: f.additions,
      deletions: f.deletions,
      patchPreview: f.patch ? this.redact(f.patch.slice(0, 2000)) : undefined,
    }));

    return {
      sha: c.sha,
      shortSha: c.sha.slice(0, 7),
      message: this.redact(c.commit.message.split('\n')[0] ?? ''),
      authorName: c.commit.author.name,
      authorHandle: c.author?.login ?? c.commit.author.name,
      committedAt: c.commit.author.date,
      branch: 'main',
      url: c.html_url,
      ciStatus: 'unknown',
      changedFiles,
      provenance: 'live',
    };
  }

  async listPullRequests(owner: string, repo: string): Promise<PullRequest[]> {
    const data = await fetchJsonWithRetry<
      Array<{
        number: number;
        title: string;
        state: 'open' | 'closed';
        merged_at: string | null;
        user: { login: string } | null;
        head: { ref: string; sha: string };
        base: { ref: string };
        updated_at: string;
        html_url: string;
      }>
    >(
      'github',
      `${this.baseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=all&per_page=25`,
      { headers: this.headers, knownSecrets: [this.token] }
    );

    return data.map((pr) => ({
      number: pr.number,
      title: this.redact(pr.title),
      state: pr.merged_at ? 'merged' : pr.state,
      authorHandle: pr.user?.login ?? 'unknown',
      sourceBranch: pr.head.ref,
      targetBranch: pr.base.ref,
      headSha: pr.head.sha,
      checksStatus: 'pending',
      updatedAt: pr.updated_at,
      url: pr.html_url,
      provenance: 'live',
    }));
  }

  async listIssues(owner: string, repo: string): Promise<GitHubIssue[]> {
    const data = await fetchJsonWithRetry<
      Array<{
        number: number;
        title: string;
        state: 'open' | 'closed';
        labels: Array<{ name: string }>;
        user: { login: string } | null;
        updated_at: string;
        html_url: string;
        pull_request?: unknown;
      }>
    >(
      'github',
      `${this.baseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues?state=open&per_page=30`,
      { headers: this.headers, knownSecrets: [this.token] }
    );

    return data
      .filter((item) => !item.pull_request)
      .map((iss) => ({
        number: iss.number,
        title: this.redact(iss.title),
        state: iss.state,
        labels: iss.labels.map((l) => l.name),
        authorHandle: iss.user?.login ?? 'unknown',
        updatedAt: iss.updated_at,
        url: iss.html_url,
        provenance: 'live',
      }));
  }

  async listWorkflowRuns(owner: string, repo: string): Promise<WorkflowRun[]> {
    const data = await fetchJsonWithRetry<{
      workflow_runs: Array<{
        id: number;
        name: string;
        path: string;
        head_branch: string;
        head_sha: string;
        status: 'completed' | 'in_progress' | 'queued';
        conclusion: 'success' | 'failure' | 'cancelled' | 'neutral' | null;
        created_at: string;
        updated_at: string;
        html_url: string;
      }>;
    }>(
      'github',
      `${this.baseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/runs?per_page=25`,
      { headers: this.headers, knownSecrets: [this.token] }
    );

    return data.workflow_runs.map((run) => {
      const startMs = Date.parse(run.created_at);
      const endMs = Date.parse(run.updated_at);
      const durationSec =
        !Number.isNaN(startMs) && !Number.isNaN(endMs)
          ? Math.max(0, Math.round((endMs - startMs) / 1000))
          : 0;
      return {
        id: String(run.id),
        name: run.name,
        workflowFile: run.path,
        branch: run.head_branch,
        commitSha: run.head_sha,
        status: run.status,
        conclusion: run.conclusion,
        durationSec,
        startedAt: run.created_at,
        url: run.html_url,
        provenance: 'live',
      };
    });
  }
}
