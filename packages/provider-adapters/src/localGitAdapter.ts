import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { LocalGitProviderAdapter, LocalWorkingTreeStatus } from '@kirorelay/contracts';
import { computeSha256Hex, redactSensitiveText, stripUrlCredentials } from '@kirorelay/core';

const execFileAsync = promisify(execFile);

export interface ParsedGitHubRemote {
  owner: string;
  repo: string;
  normalizedUrl: string;
}

export interface WorkingTreeFingerprint {
  baseCommitSha: string | null;
  fingerprint: string;
  diffPreview: string;
  files: string[];
  untrackedFiles: string[];
}

export function parseGitHubRemote(remoteUrl: string): ParsedGitHubRemote | null {
  const trimmed = stripUrlCredentials(remoteUrl.trim());
  const httpsMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/i);
  if (httpsMatch && httpsMatch[1] && httpsMatch[2]) {
    return {
      owner: httpsMatch[1],
      repo: httpsMatch[2],
      normalizedUrl: `https://github.com/${httpsMatch[1]}/${httpsMatch[2]}`,
    };
  }
  const sshMatch = trimmed.match(/^(?:ssh:\/\/)?git@github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?\/?$/i);
  if (sshMatch && sshMatch[1] && sshMatch[2]) {
    return {
      owner: sshMatch[1],
      repo: sshMatch[2],
      normalizedUrl: `https://github.com/${sshMatch[1]}/${sshMatch[2]}`,
    };
  }
  return null;
}

async function runGit(cwd: string, args: string[], maxBuffer = 1024 * 1024): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync('git', args, {
      cwd,
      timeout: 8000,
      maxBuffer,
      windowsHide: true,
    });
    return stdout;
  } catch {
    return null;
  }
}

export class LocalGitAdapter implements LocalGitProviderAdapter {
  readonly providerId = 'local_git' as const;

  constructor(private readonly workspaceFoldersCount: number = 1) {}

  async computeWorkingTreeFingerprint(workspacePath: string): Promise<WorkingTreeFingerprint> {
    const repoRootRaw = await runGit(workspacePath, ['rev-parse', '--show-toplevel']);
    const repoRoot = repoRootRaw?.trim() ?? null;
    if (!repoRoot) {
      return { baseCommitSha: null, fingerprint: '', diffPreview: '', files: [], untrackedFiles: [] };
    }

    const [headRaw, fullDiffRaw, namesRaw, untrackedRaw] = await Promise.all([
      runGit(repoRoot, ['rev-parse', 'HEAD']),
      runGit(repoRoot, ['diff', '--no-color', 'HEAD'], 10 * 1024 * 1024),
      runGit(repoRoot, ['diff', '--name-only', 'HEAD']),
      runGit(repoRoot, ['ls-files', '--others', '--exclude-standard']),
    ]);

    const baseCommitSha = headRaw?.trim() ?? null;
    const fullDiff = fullDiffRaw ?? '';
    const trackedFiles = (namesRaw ?? '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const untrackedFiles = (untrackedRaw ?? '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .sort();

    const untrackedEntries: string[] = [];
    for (const rel of untrackedFiles) {
      const abs = path.join(repoRoot, rel);
      try {
        const content = fs.readFileSync(abs, 'utf8');
        untrackedEntries.push(`UNTRACKED:${rel}\n${content}`);
      } catch {
        untrackedEntries.push(`UNTRACKED:${rel}:UNREADABLE`);
      }
    }

    const canonicalPayload = [
      `BASE:${baseCommitSha ?? 'none'}`,
      `DIFF:\n${fullDiff}`,
      ...untrackedEntries,
    ].join('\n---\n');

    const fingerprint =
      fullDiff.trim().length === 0 && untrackedFiles.length === 0
        ? ''
        : computeSha256Hex(canonicalPayload);

    const previewSource = [
      fullDiff,
      ...untrackedFiles.map((f) => `+++ b/${f} (untracked)`),
    ]
      .filter(Boolean)
      .join('\n');

    return {
      baseCommitSha,
      fingerprint,
      diffPreview: redactSensitiveText(previewSource.slice(0, 12_000)),
      files: [...trackedFiles, ...untrackedFiles],
      untrackedFiles,
    };
  }

  async computeCommitFingerprint(
    workspacePath: string,
    baseCommitSha: string,
    targetCommitSha: string
  ): Promise<string | null> {
    const repoRootRaw = await runGit(workspacePath, ['rev-parse', '--show-toplevel']);
    const repoRoot = repoRootRaw?.trim() ?? null;
    if (!repoRoot) return null;

    const diffRaw = await runGit(
      repoRoot,
      ['diff', '--no-color', baseCommitSha, targetCommitSha],
      10 * 1024 * 1024
    );
    if (diffRaw === null) return null;

    // Also inspect added files in case untracked files were staged and committed
    const addedRaw = await runGit(repoRoot, [
      'diff',
      '--name-only',
      '--diff-filter=A',
      baseCommitSha,
      targetCommitSha,
    ]);
    const addedFiles = (addedRaw ?? '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .sort();

    if (addedFiles.length === 0) {
      const canonical = [`BASE:${baseCommitSha}`, `DIFF:\n${diffRaw}`].join('\n---\n');
      return computeSha256Hex(canonical);
    }

    // Reconstruct canonical payload matching computeWorkingTreeFingerprint for tracked + added files
    const trackedDiffOnly = await runGit(
      repoRoot,
      ['diff', '--no-color', '--diff-filter=MRCD', baseCommitSha, targetCommitSha],
      10 * 1024 * 1024
    );
    const addedEntries: string[] = [];
    for (const rel of addedFiles) {
      const blob = await runGit(repoRoot, ['show', `${targetCommitSha}:${rel}`], 2 * 1024 * 1024);
      addedEntries.push(`UNTRACKED:${rel}\n${blob ?? ''}`);
    }
    const canonical = [
      `BASE:${baseCommitSha}`,
      `DIFF:\n${trackedDiffOnly ?? ''}`,
      ...addedEntries,
    ].join('\n---\n');
    return computeSha256Hex(canonical);
  }

  async getWorkingTreeStatus(workspacePath: string): Promise<LocalWorkingTreeStatus> {
    const now = new Date().toISOString();
    if (!workspacePath) {
      return {
        workspaceRoot: null,
        isGitRepo: false,
        remoteUrl: null,
        remoteOwner: null,
        remoteRepo: null,
        branch: 'none',
        headSha: null,
        detachedHead: false,
        ahead: 0,
        behind: 0,
        dirtyFiles: [],
        workspaceFoldersCount: 0,
        lastCheckedAt: now,
        provenance: 'live',
      };
    }

    const repoRootRaw = await runGit(workspacePath, ['rev-parse', '--show-toplevel']);
    const repoRoot = repoRootRaw?.trim() ?? null;
    if (!repoRoot) {
      return {
        workspaceRoot: workspacePath,
        isGitRepo: false,
        remoteUrl: null,
        remoteOwner: null,
        remoteRepo: null,
        branch: 'no-git',
        headSha: null,
        detachedHead: false,
        ahead: 0,
        behind: 0,
        dirtyFiles: [],
        workspaceFoldersCount: this.workspaceFoldersCount,
        lastCheckedAt: now,
        provenance: 'live',
      };
    }

    const [remoteUrlRaw, headShaRaw, symbolicBranchRaw, porcelainRaw] = await Promise.all([
      runGit(repoRoot, ['remote', 'get-url', 'origin']),
      runGit(repoRoot, ['rev-parse', 'HEAD']),
      runGit(repoRoot, ['symbolic-ref', '--short', '-q', 'HEAD']),
      runGit(repoRoot, ['status', '--porcelain=v1', '-b']),
    ]);

    const headSha = headShaRaw?.trim() || null;
    const symbolicBranch = symbolicBranchRaw?.trim() || null;
    const sanitizedRemote = remoteUrlRaw ? stripUrlCredentials(remoteUrlRaw.trim()) : null;
    const parsedRemote = sanitizedRemote ? parseGitHubRemote(sanitizedRemote) : null;
    const detachedHead = !symbolicBranch && Boolean(headSha);
    const branch = symbolicBranch || (headSha ? `detached@${headSha.slice(0, 7)}` : 'HEAD');

    let ahead = 0;
    let behind = 0;
    const dirtyFiles: LocalWorkingTreeStatus['dirtyFiles'] = [];

    if (porcelainRaw) {
      const lines = porcelainRaw.split(/\r?\n/);
      for (const line of lines) {
        if (line.startsWith('## ')) {
          const aheadMatch = line.match(/ahead (\d+)/);
          const behindMatch = line.match(/behind (\d+)/);
          if (aheadMatch?.[1]) ahead = Number(aheadMatch[1]);
          if (behindMatch?.[1]) behind = Number(behindMatch[1]);
          continue;
        }
        if (line.length < 4) continue;
        const x = line[0];
        const y = line[1];
        const filePath = line.slice(3).trim();
        if (x === '?' && y === '?') {
          dirtyFiles.push({ path: filePath, state: 'untracked' });
        } else if (x !== ' ' && x !== '?') {
          dirtyFiles.push({ path: filePath, state: 'staged' });
        } else {
          dirtyFiles.push({ path: filePath, state: 'modified' });
        }
      }
    }

    return {
      workspaceRoot: repoRoot,
      isGitRepo: true,
      remoteUrl: parsedRemote?.normalizedUrl ?? sanitizedRemote,
      remoteOwner: parsedRemote?.owner ?? null,
      remoteRepo: parsedRemote?.repo ?? null,
      branch,
      headSha,
      detachedHead,
      ahead,
      behind,
      dirtyFiles,
      workspaceFoldersCount: this.workspaceFoldersCount,
      lastCheckedAt: now,
      provenance: 'live',
    };
  }
}
