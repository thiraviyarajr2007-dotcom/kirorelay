import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import {
  approveProposedFix,
  computeSha256Hex,
  persistWorkspaceStateBridge,
  redactSensitiveText,
  setProposedFix,
  stripUrlCredentials,
  transitionIncidentState,
} from '@kirorelay/core';
import { createDemoSnapshot } from '@kirorelay/demo-data';
import { LocalGitAdapter, parseGitHubRemote } from '@kirorelay/provider-adapters';

describe('Phase 3 Extension-to-MCP Live State Bridge & Bundled VSIX CLI', () => {
  it('serves live snapshot from bundled apps/extension/media/mcp/cli.mjs and rejects mismatched SHA / unregistered workspace', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'kirorelay-bridge-'));
    const storageDir = path.join(tmpRoot, 'ext-storage');
    const bridgeDir = path.join(tmpRoot, 'bridge');
    const workspaceRoot = path.join(tmpRoot, 'my-live-repo');
    const otherWorkspace = path.join(tmpRoot, 'other-repo');
    fs.mkdirSync(workspaceRoot, { recursive: true });
    fs.mkdirSync(otherWorkspace, { recursive: true });

    const recoverySha = 'c'.repeat(40);
    const base = createDemoSnapshot();
    const liveSnapshot = {
      ...base,
      workspaceName: 'my-live-repo',
      provenance: 'live' as const,
      lastRefreshedAt: new Date().toISOString(),
      repository: {
        ...base.repository,
        owner: 'my-org',
        name: 'live-service',
        fullName: 'my-org/live-service',
        provenance: 'live' as const,
      },
      localStatus: {
        ...base.localStatus,
        workspaceRoot,
        provenance: 'live' as const,
      },
      deployments: [
        base.deployments[0]!,
        {
          ...base.deployments[2]!,
          id: 'dpl_live_ready_no_alias',
          projectId: base.vercelProject.id,
          environment: 'production' as const,
          status: 'ready' as const,
          commitSha: recoverySha,
          branch: 'main',
          createdAt: new Date().toISOString(),
          aliasAssigned: false,
          provenance: 'live' as const,
        },
      ],
      incidents: [
        {
          ...base.incidents[0]!,
          id: 'INC-LIVE-999',
          title: 'Live production build error in my-org/live-service',
          repositoryFullName: 'my-org/live-service',
          recoveryCommitSha: recoverySha,
          provenance: 'live' as const,
        },
      ],
    };

    persistWorkspaceStateBridge({
      baseStorageDir: storageDir,
      workspaceRoot,
      snapshot: liveSnapshot,
      knownSecrets: ['super_secret_live_token_123'],
      bridgeDir,
    });

    // Test the actual VSIX-bundled MCP executable
    const bundledCliPath = path.resolve(
      process.cwd(),
      'apps',
      'extension',
      'media',
      'mcp',
      'cli.mjs'
    );
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [bundledCliPath],
      env: {
        ...process.env,
        KIRORELAY_BRIDGE_DIR: bridgeDir,
        KIRORELAY_WORKSPACE_ROOT: workspaceRoot,
      },
      stderr: 'pipe',
    });

    const client = new Client({ name: 'kirorelay-bundled-cli-test', version: '0.1.0' });
    await client.connect(transport);

    const health = await client.callTool({ name: 'kirorelay_get_project_health', arguments: {} });
    const healthText = JSON.stringify(health);
    expect(healthText).toContain('my-org/live-service');
    expect(healthText).toContain('live');

    const active = await client.callTool({ name: 'kirorelay_get_active_incident', arguments: {} });
    expect(JSON.stringify(active)).toContain('INC-LIVE-999');

    // Reject caller-supplied SHA differing from recorded recoveryCommitSha
    const mismatchVerify = await client.callTool({
      name: 'kirorelay_verify_deployment_recovery',
      arguments: { incidentId: 'INC-LIVE-999', expectedCommitSha: 'd'.repeat(40) },
    });
    expect(mismatchVerify.isError).toBe(true);

    await client.close();

    // Unregistered workspace must fail explicitly rather than falling back to demo data
    const unregTransport = new StdioClientTransport({
      command: process.execPath,
      args: [bundledCliPath],
      env: {
        ...process.env,
        KIRORELAY_BRIDGE_DIR: bridgeDir,
        KIRORELAY_WORKSPACE_ROOT: otherWorkspace,
      },
      stderr: 'pipe',
    });
    const unregClient = new Client({ name: 'kirorelay-unreg-test', version: '0.1.0' });
    await unregClient.connect(unregTransport);
    const unregRes = await unregClient.callTool({ name: 'kirorelay_get_project_health', arguments: {} });
    expect(unregRes.isError).toBe(true);
    expect(JSON.stringify(unregRes)).toContain('stateUnavailable');
    await unregClient.close();

    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }, 20000);
});

describe('Phase 3 Release Patch Regressions', () => {
  it('accepts deployment created after recoveryBaselineAt even before record_recovery_commit timestamp', () => {
    const snap = createDemoSnapshot();
    const baselineAt = '2026-12-04T14:00:00.000Z';
    const deploymentCreatedAt = '2026-12-04T14:02:00.000Z'; // created right after push
    const recordedLaterAt = '2026-12-04T14:05:00.000Z'; // developer clicked Record later

    let inc = snap.incidents[0]!;
    inc = setProposedFix(
      inc,
      {
        id: 'fix-1',
        title: 'Fix',
        claimType: 'ai_suggestion',
        rationale: 'Fix',
        targetFiles: ['a.ts'],
        diffPreview: '+const ok = true;',
        confidenceLabel: 'AI Proposed',
        requiresHumanApproval: true,
      },
      undefined,
      baselineAt
    );
    inc = approveProposedFix(inc, baselineAt).incident!;
    const sha = 'b'.repeat(40);
    inc = {
      ...inc,
      state: 'verifying',
      recoveryCommitSha: sha,
      testResult: {
        id: 't-1',
        command: 'npm test',
        passed: 1,
        failed: 0,
        skipped: 0,
        exitCode: 0,
        durationSec: 1,
        executedAt: baselineAt,
        testedDiffHash: inc.proposedFix!.diffHash,
        status: 'passed',
        outputSummary: 'ok',
        provenance: 'demo',
      },
    };

    const res = transitionIncidentState(
      {
        ...inc,
        verification: {
          ...inc.verification,
          verified: true,
          recoveryBaselineAt: baselineAt,
          recoveryActionRecordedAt: recordedLaterAt,
          targetProjectId: inc.projectId,
          targetEnvironment: 'production',
          targetDeploymentId: 'dpl_after_push',
          targetDeploymentCreatedAt: deploymentCreatedAt,
          targetCommitSha: sha,
          targetDeploymentStatus: 'ready',
          verifiedAt: '2026-12-04T14:06:00.000Z',
        },
      },
      'recovered',
      'system',
      'Verified'
    );
    expect(res.ok).toBe(true);
    expect(res.incident?.state).toBe('recovered');
  });

  it('computes full working-tree fingerprint beyond 12,000 chars + untracked files and verifies committed tree', async () => {
    const repoDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kirorelay-git-fp-'));
    const git = (args: string[]) =>
      execFileSync('git', args, { cwd: repoDir, encoding: 'utf8', windowsHide: true });

    git(['init']);
    git(['config', 'user.email', 'test@example.com']);
    git(['config', 'user.name', 'Test User']);
    fs.writeFileSync(path.join(repoDir, 'big.txt'), 'a\n'.repeat(8000), 'utf8');
    git(['add', '.']);
    git(['commit', '-m', 'init']);

    // Modify >12,000 chars and add an untracked file
    fs.writeFileSync(path.join(repoDir, 'big.txt'), 'b\n'.repeat(8000), 'utf8');
    fs.writeFileSync(path.join(repoDir, 'new-helper.ts'), 'export const helper = 42;\n', 'utf8');

    const adapter = new LocalGitAdapter(1);
    const fp = await adapter.computeWorkingTreeFingerprint(repoDir);
    expect(fp.diffPreview.length).toBeLessThanOrEqual(12_000);
    expect(fp.untrackedFiles).toContain('new-helper.ts');
    expect(fp.fingerprint).toMatch(/^[a-f0-9]{64}$/);
    expect(fp.baseCommitSha).toMatch(/^[a-f0-9]{40}$/);

    // Commit exact same changes -> committed fingerprint must match working-tree fingerprint
    git(['add', '.']);
    git(['commit', '-m', 'fix']);
    const headSha = git(['rev-parse', 'HEAD']).trim();
    const committedFp = await adapter.computeCommitFingerprint(repoDir, fp.baseCommitSha!, headSha);
    expect(committedFp).toBe(fp.fingerprint);

    // An unrelated commit produces a different fingerprint
    fs.writeFileSync(path.join(repoDir, 'unrelated.txt'), 'oops\n', 'utf8');
    git(['add', '.']);
    git(['commit', '-m', 'unrelated']);
    const unrelatedSha = git(['rev-parse', 'HEAD']).trim();
    const unrelatedFp = await adapter.computeCommitFingerprint(repoDir, fp.baseCommitSha!, unrelatedSha);
    expect(unrelatedFp).not.toBe(fp.fingerprint);

    fs.rmSync(repoDir, { recursive: true, force: true });
  }, 15000);

  it('uses 64-character SHA-256 digest and redacts known secrets & remote URLs', () => {
    const digest = computeSha256Hex('--- a/file.ts\n+++ b/file.ts\n+const ok = true;');
    expect(digest).toMatch(/^[a-f0-9]{64}$/);

    const out = redactSensitiveText('Error using custom_secret_xyz987 in build', ['custom_secret_xyz987']);
    expect(out).not.toContain('custom_secret_xyz987');
    expect(out).toContain('[REDACTED_CONFIGURED_SECRET]');

    expect(stripUrlCredentials('https://user:ghp_secret123@github.com/acme/repo.git')).toBe(
      'https://github.com/acme/repo.git'
    );
    expect(parseGitHubRemote('https://user:ghp_secret123@github.com/acme/repo.git')).toEqual({
      owner: 'acme',
      repo: 'repo',
      normalizedUrl: 'https://github.com/acme/repo',
    });
  });
});
