import { describe, expect, it } from 'vitest';
import { isValidWebviewMessage } from '@kirorelay/contracts';
import {
  buildRecoveryContextExport,
  deriveEvidenceProjectStatus,
  formatRecoveryContextMarkdown,
  redactSensitiveText,
  transitionIncidentState,
} from '@kirorelay/core';
import { createDemoSnapshot } from '@kirorelay/demo-data';

describe('Incident State Machine', () => {
  it('rejects invalid transition directly from ready_for_investigation to recovered', () => {
    const snapshot = createDemoSnapshot();
    const incident = snapshot.incidents[0]!;
    const res = transitionIncidentState(incident, 'recovered', 'developer', 'Attempt skip');
    expect(res.ok).toBe(false);
    expect(res.error).toContain('Invalid state transition');
  });

  it('enforces human approval before testing', () => {
    const snapshot = createDemoSnapshot();
    let inc = snapshot.incidents[0]!;
    inc = transitionIncidentState(inc, 'investigating', 'kiro_demo_handoff', 'Investigate').incident!;
    inc = {
      ...transitionIncidentState(inc, 'fix_proposed', 'kiro_demo_handoff', 'Propose').incident!,
      proposedFix: {
        id: 'fix-1',
        title: 'Fix',
        claimType: 'ai_suggestion',
        rationale: 'Test',
        targetFiles: ['src/config/env.ts'],
        diffPreview: '+const x = 1;',
        diffHash: '12345678',
        confidenceLabel: 'High (Demo)',
        requiresHumanApproval: true,
        approvedByHuman: false,
        approvedDiffHash: null,
        approvedAt: null,
      },
    };
    inc = transitionIncidentState(inc, 'awaiting_approval', 'developer', 'Review').incident!;

    const blocked = transitionIncidentState(inc, 'testing', 'developer', 'Run tests without approval');
    expect(blocked.ok).toBe(false);
    expect(blocked.error?.toLowerCase()).toContain('human approval');
  });

  it('enforces verified deployment before marking recovered', () => {
    const snapshot = createDemoSnapshot();
    const sha = 'f4b8e11c209d4471a8c32009e1b2d5580f12a99c';
    const diff = '+const ok = true;';
    let inc = snapshot.incidents[0]!;
    inc = {
      ...inc,
      state: 'verifying',
      recoveryCommitSha: sha,
      proposedFix: {
        id: 'fix-ok',
        title: 'Fix',
        claimType: 'ai_suggestion',
        rationale: 'Test',
        targetFiles: ['a.ts'],
        diffPreview: diff,
        diffHash: '4d25343f7d8639923f8d72638a2d4c236031987e3c4c4f419b28d18523f6b2b0',
        confidenceLabel: 'High (Demo)',
        requiresHumanApproval: true,
        approvedByHuman: true,
        approvedDiffHash: '4d25343f7d8639923f8d72638a2d4c236031987e3c4c4f419b28d18523f6b2b0',
        approvedAt: new Date().toISOString(),
      },
      testResult: {
        id: 't-ok',
        command: 'npm test',
        passed: 1,
        failed: 0,
        skipped: 0,
        exitCode: 0,
        durationSec: 1,
        executedAt: new Date().toISOString(),
        status: 'passed',
        outputSummary: 'ok',
        provenance: 'demo',
      },
    };
    const blocked = transitionIncidentState(inc, 'recovered', 'developer', 'Claim recovered');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toContain('verified as ready');

    const allowed = transitionIncidentState(
      {
        ...inc,
        verification: {
          ...inc.verification,
          verified: true,
          expectedProjectId: inc.projectId,
          expectedEnvironment: 'production',
          targetProjectId: inc.projectId,
          targetEnvironment: 'production',
          targetDeploymentId: 'dpl_01J_PROD_RECOVERED',
          targetCommitSha: sha,
          targetDeploymentStatus: 'ready',
          verifiedAt: new Date().toISOString(),
        },
      },
      'recovered',
      'developer',
      'Verified'
    );
    expect(allowed.ok).toBe(true);
    expect(allowed.incident?.state).toBe('recovered');
  });
});

describe('Security, Redaction & Message Validation', () => {
  it('redacts GitHub tokens, Bearer tokens, and env secrets', () => {
    const raw =
      'Authorization: Bearer abcdefghijklmnop123456 token=ghp_1234567890abcdefghij123456 VERCEL_TOKEN=sec_999999';
    const redacted = redactSensitiveText(raw);
    expect(redacted).not.toContain('abcdefghijklmnop123456');
    expect(redacted).not.toContain('ghp_1234567890abcdefghij123456');
    expect(redacted).not.toContain('sec_999999');
  });

  it('validates allowlisted webview messages and blocks unsafe URLs', () => {
    expect(isValidWebviewMessage({ type: 'webview:ready' })).toBe(true);
    expect(
      isValidWebviewMessage({
        type: 'external:open_url',
        payload: { url: 'https://github.com/acme-cloud/billing-edge' },
      })
    ).toBe(true);
    expect(
      isValidWebviewMessage({
        type: 'external:open_url',
        payload: { url: 'javascript:alert(1)' },
      })
    ).toBe(false);
    expect(isValidWebviewMessage({ type: 'shell:exec', payload: { cmd: 'rm -rf /' } })).toBe(false);
  });

  it('exports structured recovery context with untrusted data boundary', () => {
    const snapshot = createDemoSnapshot();
    const inc = snapshot.incidents[0]!;
    const dep = snapshot.deployments.find((d) => d.id === inc.failedDeploymentId);
    const commit = snapshot.commits.find((c) => c.sha === inc.correlatedCommitSha);
    const ctx = buildRecoveryContextExport(inc, dep, commit);
    const md = formatRecoveryContextMarkdown(ctx);
    expect(ctx.provenance).toBe('demo');
    expect(ctx.securityNote).toContain('UNTRUSTED_DATA_BOUNDARY');
    expect(md).toContain('DEMO MODE');
  });

  it('derives evidence-based project status without arbitrary scores', () => {
    const snapshot = createDemoSnapshot();
    const status = deriveEvidenceProjectStatus(snapshot);
    expect(status.level).toBe('attention_required');
  });
});
