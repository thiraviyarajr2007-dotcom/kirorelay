import type {
  BuildLogLine,
  DeploymentRecord,
  DeploymentStatus,
  VercelProject,
  VercelProviderAdapter,
} from '@kirorelay/contracts';
import { redactSensitiveText } from '@kirorelay/core';
import { fetchJsonWithRetry } from './httpClient.js';

function mapVercelState(readyState: string | undefined): DeploymentStatus {
  switch ((readyState ?? '').toUpperCase()) {
    case 'READY':
      return 'ready';
    case 'ERROR':
      return 'error';
    case 'CANCELED':
      return 'canceled';
    case 'QUEUED':
    case 'INITIALIZING':
      return 'queued';
    default:
      return 'building';
  }
}

export class LiveVercelAdapter implements VercelProviderAdapter {
  readonly providerId = 'vercel' as const;
  private readonly baseUrl = 'https://api.vercel.com';

  constructor(private readonly token: string, private readonly teamId?: string) {}

  private get headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      'User-Agent': 'KiroRelay/0.1.0',
    };
  }

  private redact(text: string): string {
    return redactSensitiveText(text, [this.token]);
  }

  private withTeam(url: string): string {
    if (!this.teamId) return url;
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}teamId=${encodeURIComponent(this.teamId)}`;
  }

  async testConnection(): Promise<{ ok: boolean; username?: string; error?: string }> {
    try {
      const data = await fetchJsonWithRetry<{ user: { username: string } }>(
        'vercel',
        `${this.baseUrl}/v2/user`,
        { headers: this.headers, retries: 0, knownSecrets: [this.token] }
      );
      return { ok: true, username: data.user.username };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? this.redact(err.message) : 'Vercel auth failed',
      };
    }
  }

  async listProjects(): Promise<VercelProject[]> {
    const data = await fetchJsonWithRetry<{
      projects: Array<{
        id: string;
        name: string;
        framework?: string | null;
        nodeVersion?: string;
        targets?: { production?: { alias?: string[]; url?: string } };
        link?: { org?: string; repo?: string };
      }>;
    }>('vercel', this.withTeam(`${this.baseUrl}/v9/projects?limit=30`), {
      headers: this.headers,
      knownSecrets: [this.token],
    });

    return data.projects.map((p) => {
      const prodAlias = p.targets?.production?.alias?.[0];
      const prodUrl = prodAlias
        ? `https://${prodAlias}`
        : p.targets?.production?.url
        ? `https://${p.targets.production.url}`
        : '';
      return {
        id: p.id,
        name: p.name,
        framework: p.framework ?? 'Unknown',
        nodeVersion: p.nodeVersion ?? 'Unknown',
        productionUrl: prodUrl,
        gitRepository:
          p.link?.org && p.link?.repo ? `${p.link.org}/${p.link.repo}` : 'unlinked',
        provenance: 'live',
      };
    });
  }

  async getProject(projectId: string): Promise<VercelProject> {
    const p = await fetchJsonWithRetry<{
      id: string;
      name: string;
      framework?: string | null;
      nodeVersion?: string;
      targets?: { production?: { alias?: string[]; url?: string } };
      link?: { org?: string; repo?: string };
    }>('vercel', this.withTeam(`${this.baseUrl}/v9/projects/${encodeURIComponent(projectId)}`), {
      headers: this.headers,
      knownSecrets: [this.token],
    });

    const prodAlias = p.targets?.production?.alias?.[0];
    const prodUrl = prodAlias
      ? `https://${prodAlias}`
      : p.targets?.production?.url
      ? `https://${p.targets.production.url}`
      : '';

    return {
      id: p.id,
      name: p.name,
      framework: p.framework ?? 'Unknown',
      nodeVersion: p.nodeVersion ?? 'Unknown',
      productionUrl: prodUrl,
      gitRepository:
        p.link?.org && p.link?.repo ? `${p.link.org}/${p.link.repo}` : 'unlinked',
      provenance: 'live',
    };
  }

  async listDeployments(projectId: string): Promise<DeploymentRecord[]> {
    const data = await fetchJsonWithRetry<{
      deployments: Array<{
        uid: string;
        name: string;
        target?: 'production' | 'staging' | null;
        readyState?: string;
        state?: string;
        url?: string;
        inspectorUrl?: string;
        createdAt: number;
        ready?: number;
        alias?: string[];
        aliasAssigned?: number | boolean | null;
        errorCode?: string;
        errorMessage?: string;
        meta?: {
          githubCommitSha?: string;
          githubCommitRef?: string;
        };
      }>;
    }>(
      'vercel',
      this.withTeam(`${this.baseUrl}/v6/deployments?projectId=${encodeURIComponent(projectId)}&limit=20`),
      { headers: this.headers, knownSecrets: [this.token] }
    );

    return data.deployments.map((d) => {
      const commitSha = d.meta?.githubCommitSha ?? '';
      const createdIso = new Date(d.createdAt).toISOString();
      const completedIso = d.ready ? new Date(d.ready).toISOString() : null;
      const durationSec =
        d.ready && d.createdAt ? Math.max(0, Math.round((d.ready - d.createdAt) / 1000)) : null;

      return {
        id: d.uid,
        projectId,
        projectName: d.name,
        environment: d.target === 'production' ? 'production' : 'preview',
        status: mapVercelState(d.readyState ?? d.state),
        commitSha,
        shortSha: commitSha ? commitSha.slice(0, 7) : 'missing',
        branch: d.meta?.githubCommitRef ?? 'unknown',
        url: d.url ? `https://${d.url}` : '',
        inspectorUrl: d.inspectorUrl ?? `https://vercel.com/deployments/${d.uid}`,
        createdAt: createdIso,
        completedAt: completedIso,
        durationSec,
        aliases: d.alias ?? [],
        aliasAssigned: Boolean(d.aliasAssigned || (d.alias && d.alias.length > 0)),
        errorCode: d.errorCode,
        errorSummary: d.errorMessage ? this.redact(d.errorMessage) : undefined,
        logs: [],
        provenance: 'live',
      };
    });
  }

  async getDeploymentLogs(deploymentId: string): Promise<BuildLogLine[]> {
    const events = await fetchJsonWithRetry<
      Array<{
        type?: string;
        created?: number;
        payload?: { text?: string };
      }>
    >(
      'vercel',
      this.withTeam(`${this.baseUrl}/v2/deployments/${encodeURIComponent(deploymentId)}/events?limit=200`),
      { headers: this.headers, knownSecrets: [this.token] }
    );

    return events
      .filter((ev) => Boolean(ev.payload?.text))
      .map((ev, idx) => {
        const text = this.redact(ev.payload?.text ?? '');
        const isError = ev.type === 'stderr' || /\berror\b/i.test(text);
        const isWarn = !isError && /\bwarn(ing)?\b/i.test(text);
        return {
          lineNumber: idx + 1,
          timestamp: ev.created ? new Date(ev.created).toISOString().slice(11, 23) : '00:00:00.000',
          stream: ev.type === 'stderr' ? 'stderr' : 'stdout',
          level: isError ? 'error' : isWarn ? 'warn' : 'info',
          text,
          isHighlighted: isError,
        };
      });
  }
}
