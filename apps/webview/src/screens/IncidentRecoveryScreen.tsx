import React from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  FileCode2,
  FlaskConical,
  GitCommitHorizontal,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { IncidentState, WorkspaceSnapshot } from '@kirorelay/contracts';
import { INCIDENT_STATE_LABELS, TERMINAL_INCIDENT_STATES } from '@kirorelay/core';
import {
  Button,
  CodeDiffPreview,
  EmptyState,
  LogViewer,
  SelectMenu,
  StatusBadge,
  SurfaceCard,
} from '@kirorelay/ui';

export interface IncidentRecoveryScreenProps {
  snapshot: WorkspaceSnapshot;
  selectedIncidentId: string | null;
  onSelectIncident: (incidentId: string) => void;
  onTransition: (incidentId: string, targetState: IncidentState, note?: string) => void;
  onApproveFix: (incidentId: string) => void;
  onRecordWorkingTreeFix?: (incidentId: string) => void;
  onRunAuthorizedTest?: (incidentId: string, scriptName: 'test' | 'typecheck' | 'build') => void;
  onRecordRecoveryCommit?: (incidentId: string) => void;
  onVerifyLiveRecovery?: (incidentId: string) => void;
  onExportContext: (incidentId: string, format: 'json' | 'markdown') => void;
  onOpenKiroInvestigation: (incidentId: string) => void;
  onResetDemo: () => void;
}

const LIFECYCLE_STEPS: Array<{ state: IncidentState; label: string }> = [
  { state: 'detected', label: 'Detected' },
  { state: 'evidence_collecting', label: 'Evidence' },
  { state: 'ready_for_investigation', label: 'Ready' },
  { state: 'investigating', label: 'Investigating' },
  { state: 'fix_proposed', label: 'Fix Proposed' },
  { state: 'awaiting_approval', label: 'Approval' },
  { state: 'testing', label: 'Testing' },
  { state: 'awaiting_deployment', label: 'Deploying' },
  { state: 'verifying', label: 'Verifying' },
  { state: 'recovered', label: 'Recovered' },
];

export function IncidentRecoveryScreen({
  snapshot,
  selectedIncidentId,
  onSelectIncident,
  onTransition,
  onApproveFix,
  onRecordWorkingTreeFix,
  onRunAuthorizedTest,
  onRecordRecoveryCommit,
  onVerifyLiveRecovery,
  onExportContext,
  onOpenKiroInvestigation,
  onResetDemo,
}: IncidentRecoveryScreenProps) {
  const incident =
    (selectedIncidentId
      ? snapshot.incidents.find((i) => i.id === selectedIncidentId)
      : undefined) ?? snapshot.incidents[0];

  if (!incident) {
    return (
      <EmptyState
        title="No active incidents"
        description={
          snapshot.provenance === 'demo'
            ? 'Reset the demo scenario to walk through the end-to-end Production Recovery Engine.'
            : 'No failed deployments detected for the selected Vercel project.'
        }
        actionLabel={snapshot.provenance === 'demo' ? 'Reset Demo Scenario' : undefined}
        onAction={snapshot.provenance === 'demo' ? onResetDemo : undefined}
      />
    );
  }

  const isTerminal = TERMINAL_INCIDENT_STATES.has(incident.state);
  const currentStepIndex = LIFECYCLE_STEPS.findIndex((s) => s.state === incident.state);
  const correlatedCommit = snapshot.commits.find(
    (c) => c.sha === incident.correlatedCommitSha
  );
  const failedDeployment = snapshot.deployments.find(
    (d) => d.id === incident.failedDeploymentId
  );

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {snapshot.incidents.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="kr-caption">Select incident:</span>
          <div style={{ width: 320 }}>
            <SelectMenu
              value={incident.id}
              onChange={onSelectIncident}
              ariaLabel="Select incident"
              options={snapshot.incidents.map((i) => ({
                value: i.id,
                label: `${i.id} — ${i.state}`,
              }))}
            />
          </div>
        </div>
      )}

      <SurfaceCard
        title={`${incident.id}: ${incident.title}`}
        subtitle={`${incident.repositoryFullName} (${incident.branch}) · Correlated commit ${incident.correlatedCommitSha.slice(0, 7)}`}
        action={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onOpenKiroInvestigation(incident.id)}
            >
              <Sparkles size={13} />
              Copy Kiro MCP Prompt
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onExportContext(incident.id, 'markdown')}
            >
              <ClipboardCopy size={13} />
              Copy Markdown
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onExportContext(incident.id, 'json')}
            >
              Export JSON
            </Button>
            {snapshot.provenance === 'demo' && (
              <Button variant="ghost" size="sm" onClick={onResetDemo}>
                <RotateCcw size={13} />
                Reset Demo
              </Button>
            )}
          </div>
        }
      >
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <StatusBadge
              tone={
                incident.state === 'recovered'
                  ? 'success'
                  : incident.state === 'unresolved' || incident.state === 'failed'
                  ? 'error'
                  : 'warning'
              }
            >
              State: {INCIDENT_STATE_LABELS[incident.state]}
            </StatusBadge>
            <StatusBadge tone="error">Severity: {incident.severity.toUpperCase()}</StatusBadge>
            <StatusBadge tone={incident.provenance === 'demo' ? 'demo' : 'success'}>
              {incident.provenance === 'demo' ? 'Demo Simulation State Machine' : 'Live Incident'}
            </StatusBadge>
          </div>

          <div className="kr-stepper" aria-label="Incident recovery lifecycle">
            {LIFECYCLE_STEPS.map((step, idx) => {
              const isDone =
                incident.state === 'recovered'
                  ? true
                  : currentStepIndex > idx;
              const isActive = currentStepIndex === idx && incident.state !== 'recovered';
              return (
                <span
                  key={step.state}
                  className={`kr-step-pill ${
                    isDone ? 'kr-step-pill-done' : isActive ? 'kr-step-pill-active' : ''
                  }`.trim()}
                >
                  {isDone ? <CheckCircle2 size={12} /> : null}
                  {step.label}
                </span>
              );
            })}
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard
        subtle
        title={
          incident.provenance === 'demo'
            ? 'Production Recovery Engine — Interactive Workflow (Demo)'
            : 'Production Recovery Engine — Live Human-in-the-Loop Recovery'
        }
        subtitle={
          isTerminal
            ? `Incident is in terminal state "${INCIDENT_STATE_LABELS[incident.state]}".`
            : 'Advance the incident through investigation, human approval, testing, and deployment verification.'
        }
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {!isTerminal && incident.provenance === 'demo' && (
            <>
              {incident.state === 'ready_for_investigation' && (
                <Button
                  variant="primary"
                  onClick={() =>
                    onTransition(
                      incident.id,
                      'investigating',
                      'Started Demo Kiro Agent investigation with assembled evidence package.'
                    )
                  }
                >
                  <Sparkles size={15} />
                  Start Demo Kiro Investigation
                </Button>
              )}

              {incident.state === 'investigating' && (
                <Button
                  variant="primary"
                  onClick={() =>
                    onTransition(
                      incident.id,
                      'fix_proposed',
                      'Demo Kiro Agent proposed a fix for src/config/env.ts and route.ts.'
                    )
                  }
                >
                  <Sparkles size={15} />
                  Generate Proposed Fix (Demo)
                </Button>
              )}

              {incident.state === 'fix_proposed' && (
                <Button
                  variant="primary"
                  onClick={() =>
                    onTransition(
                      incident.id,
                      'awaiting_approval',
                      'Submitted proposed fix for explicit human review.'
                    )
                  }
                >
                  Submit for Human Approval
                </Button>
              )}

              {incident.state === 'awaiting_approval' && (
                <>
                  {!incident.proposedFix?.approvedByHuman ? (
                    <Button variant="primary" onClick={() => onApproveFix(incident.id)}>
                      <ShieldCheck size={15} />
                      Approve Proposed Fix (Human Gate)
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={() =>
                        onTransition(
                          incident.id,
                          'testing',
                          'Executed unit tests after explicit developer approval.'
                        )
                      }
                    >
                      <FlaskConical size={15} />
                      Run Verification Tests
                    </Button>
                  )}
                </>
              )}

              {incident.state === 'testing' && (
                <Button
                  variant="primary"
                  onClick={() =>
                    onTransition(
                      incident.id,
                      'awaiting_deployment',
                      'Approved change committed & pushed (Simulated); monitoring subsequent Vercel deployment.'
                    )
                  }
                >
                  <Play size={15} />
                  Commit, Push & Monitor Deployment (Demo)
                </Button>
              )}

              {incident.state === 'awaiting_deployment' && (
                <Button
                  variant="primary"
                  onClick={() =>
                    onTransition(
                      incident.id,
                      'verifying',
                      'Subsequent production deployment dpl_01J_PROD_RECOVERED reported READY; verifying.'
                    )
                  }
                >
                  Check Subsequent Deployment Status (Demo)
                </Button>
              )}

              {incident.state === 'verifying' && (
                <Button
                  variant="primary"
                  onClick={() =>
                    onTransition(
                      incident.id,
                      'recovered',
                      'Verified production deployment dpl_01J_PROD_RECOVERED is READY (Demo Mode).'
                    )
                  }
                >
                  <CheckCircle2 size={15} />
                  Confirm Verified Recovery
                </Button>
              )}

              <Button
                variant="danger"
                size="sm"
                onClick={() =>
                  onTransition(incident.id, 'unresolved', 'Marked unresolved by developer.')
                }
              >
                Mark Unresolved
              </Button>
            </>
          )}

          {!isTerminal && incident.provenance === 'live' && (
            <>
              {(incident.state === 'ready_for_investigation' ||
                incident.state === 'investigating' ||
                incident.state === 'fix_proposed') &&
                onRecordWorkingTreeFix && (
                  <Button variant="primary" onClick={() => onRecordWorkingTreeFix(incident.id)}>
                    <FileCode2 size={15} />
                    Record Working-Tree Fix (git diff HEAD)
                  </Button>
                )}

              {incident.state === 'awaiting_approval' && (
                <>
                  {!incident.proposedFix?.approvedByHuman ? (
                    <Button variant="primary" onClick={() => onApproveFix(incident.id)}>
                      <ShieldCheck size={15} />
                      Approve Recorded Fix (SHA-256)
                    </Button>
                  ) : (
                    onRunAuthorizedTest && (
                      <Button
                        variant="primary"
                        onClick={() => onRunAuthorizedTest(incident.id, 'test')}
                      >
                        <FlaskConical size={15} />
                        Run Authorized `npm run test`
                      </Button>
                    )
                  )}
                </>
              )}

              {incident.state === 'testing' &&
                incident.testResult?.status === 'passed' &&
                onRecordRecoveryCommit && (
                  <Button variant="primary" onClick={() => onRecordRecoveryCommit(incident.id)}>
                    <GitCommitHorizontal size={15} />
                    Record Pushed HEAD Commit SHA
                  </Button>
                )}

              {incident.state === 'awaiting_deployment' && onVerifyLiveRecovery && (
                <Button variant="primary" onClick={() => onVerifyLiveRecovery(incident.id)}>
                  <CheckCircle2 size={15} />
                  Verify Live Vercel Deployment
                </Button>
              )}

              <Button
                variant="danger"
                size="sm"
                onClick={() =>
                  onTransition(incident.id, 'unresolved', 'Marked unresolved by developer.')
                }
              >
                Mark Unresolved
              </Button>
            </>
          )}

          {incident.state === 'recovered' && (
            <StatusBadge tone="success">
              Recovery Verified against deployment {incident.recoveryDeploymentId}
            </StatusBadge>
          )}
        </div>
      </SurfaceCard>

      <div className="kr-grid-2">
        <SurfaceCard
          title="Suspected Cause"
          subtitle="Explicitly separated from verified facts"
          action={<StatusBadge tone="warning">Hypothesis</StatusBadge>}
        >
          <div style={{ display: 'grid', gap: 10 }}>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>
              {incident.suspectedCause.statement}
            </p>
            <div className="kr-caption">{incident.suspectedCause.confidenceNote}</div>
          </div>
        </SurfaceCard>

        <SurfaceCard
          title="Evidence Provenance"
          subtitle="Facts, hypotheses, AI suggestions, and verified results"
        >
          <div style={{ display: 'grid', gap: 8 }}>
            {incident.evidenceItems.map((ev) => (
              <div key={ev.id} className="kr-row-item">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{ev.label}</div>
                  <div className="kr-caption">{ev.summary}</div>
                  <div className="kr-caption kr-mono">Source: {ev.source}</div>
                </div>
                <StatusBadge
                  tone={
                    ev.claimType === 'fact'
                      ? 'info'
                      : ev.claimType === 'verified_result'
                      ? 'success'
                      : 'warning'
                  }
                >
                  {ev.claimType.replace('_', ' ')}
                </StatusBadge>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {(incident.proposedFix || incident.testResult || incident.verification.verified) && (
        <div className="kr-grid-2">
          {incident.proposedFix && (
            <SurfaceCard
              title={incident.proposedFix.title}
              subtitle={`${incident.proposedFix.rationale} · SHA-256: ${incident.proposedFix.diffHash.slice(0, 12)}`}
              action={
                <StatusBadge tone={incident.proposedFix.approvedByHuman ? 'success' : 'info'}>
                  {incident.proposedFix.approvedByHuman
                    ? 'Approved by Human'
                    : 'Awaiting Approval'}
                </StatusBadge>
              }
            >
              <CodeDiffPreview diff={incident.proposedFix.diffPreview} />
            </SurfaceCard>
          )}

          <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
            {incident.testResult && (
              <SurfaceCard
                title="Test Execution Result"
                action={
                  <StatusBadge tone={incident.testResult.status === 'passed' ? 'success' : 'error'}>
                    {incident.testResult.passed} passed / {incident.testResult.failed} failed
                  </StatusBadge>
                }
              >
                <div className="kr-mono" style={{ fontSize: '0.8rem' }}>
                  $ {incident.testResult.command} (exit {incident.testResult.exitCode})
                </div>
                <div className="kr-caption" style={{ marginTop: 6 }}>
                  {incident.testResult.outputSummary}
                </div>
              </SurfaceCard>
            )}

            <SurfaceCard
              title="Recovery Verification"
              action={
                <StatusBadge tone={incident.verification.verified ? 'success' : 'neutral'}>
                  {incident.verification.verified ? 'Verified Result' : 'Pending Verification'}
                </StatusBadge>
              }
            >
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ fontSize: '0.85rem' }}>{incident.verification.summary}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <StatusBadge tone={incident.verification.buildRecovered ? 'success' : 'neutral'}>
                    Build: {incident.verification.buildRecovered ? 'Recovered' : 'Pending'}
                  </StatusBadge>
                  <StatusBadge tone={incident.verification.deploymentReady ? 'success' : 'neutral'}>
                    Deployment: {incident.verification.deploymentReady ? 'Ready' : 'Pending'}
                  </StatusBadge>
                  <StatusBadge
                    tone={incident.verification.productionPromotionVerified ? 'success' : 'neutral'}
                  >
                    Promotion:{' '}
                    {incident.verification.productionPromotionVerified ? 'Verified' : 'Pending'}
                  </StatusBadge>
                  <StatusBadge
                    tone={incident.verification.applicationHealthVerified ? 'success' : 'neutral'}
                  >
                    App Health:{' '}
                    {incident.verification.applicationHealthVerified ? 'Verified' : 'Not Checked'}
                  </StatusBadge>
                </div>
              </div>
            </SurfaceCard>
          </div>
        </div>
      )}

      <div className="kr-grid-2">
        <SurfaceCard
          title="Correlated Commit & Changed Files"
          subtitle={
            correlatedCommit
              ? `${correlatedCommit.shortSha} — ${correlatedCommit.message}`
              : incident.correlatedCommitSha
          }
        >
          <div style={{ display: 'grid', gap: 10 }}>
            {incident.changedFiles.map((file) => (
              <div key={file.path} style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileCode2 size={14} aria-hidden="true" />
                  <span className="kr-mono" style={{ fontWeight: 600 }}>
                    {file.path}
                  </span>
                  <span className="kr-caption kr-mono">
                    +{file.additions}/-{file.deletions}
                  </span>
                </div>
                {file.patchPreview && <CodeDiffPreview diff={file.patchPreview} />}
              </div>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard
          title="Build Log Excerpts & Transition History"
          subtitle={
            failedDeployment
              ? `Failed deployment ${failedDeployment.id} (${failedDeployment.errorCode ?? 'ERROR'})`
              : undefined
          }
        >
          <div style={{ display: 'grid', gap: 12 }}>
            <LogViewer lines={incident.logExcerpts} />
            <div style={{ display: 'grid', gap: 6 }}>
              <div className="kr-h3">State Transition Log</div>
              {incident.transitions.map((tr) => (
                <div key={tr.id} className="kr-row-item">
                  <div>
                    <div className="kr-mono" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                      {tr.fromState ?? 'init'} → {tr.toState}
                    </div>
                    <div className="kr-caption">{tr.note}</div>
                  </div>
                  <span className="kr-caption kr-mono">
                    {new Date(tr.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
