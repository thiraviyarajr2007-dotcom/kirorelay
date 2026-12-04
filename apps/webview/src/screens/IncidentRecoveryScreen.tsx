import React from 'react';
import type { IncidentState, WorkspaceSnapshot } from '@kirorelay/contracts';
import { INCIDENT_STATE_LABELS, TERMINAL_INCIDENT_STATES } from '@kirorelay/core';
import {
  Button,
  CodeDiffPreview,
  EmptyState,
  LogViewer,
  MaterialIcon,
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

  const verificationCount = [
    incident.verification.buildRecovered,
    incident.verification.deploymentReady,
    incident.verification.productionPromotionVerified,
    incident.verification.applicationHealthVerified,
  ].filter(Boolean).length;

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Incident selector when multiple incidents exist */}
      {snapshot.incidents.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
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

      {/* Page Header */}
      <div className="kr-page-header">
        <div style={{ display: 'grid', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="kr-h1">{incident.title}</h1>
            <StatusBadge tone="error">Severity: {incident.severity.toUpperCase()}</StatusBadge>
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
            <StatusBadge tone={incident.provenance === 'demo' ? 'demo' : 'success'}>
              {incident.provenance === 'demo' ? 'Demo Simulation State Machine' : 'Live Incident'}
            </StatusBadge>
          </div>
          <div className="kr-caption kr-mono">
            {incident.repositoryFullName} ({incident.branch}) · Correlated commit{' '}
            {incident.correlatedCommitSha.slice(0, 7)}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {snapshot.provenance === 'demo' && (
            <Button variant="secondary" size="sm" onClick={onResetDemo}>
              <MaterialIcon name="restart_alt" size={16} />
              Reset Demo
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onOpenKiroInvestigation(incident.id)}
          >
            <MaterialIcon name="auto_awesome" size={16} />
            Copy Kiro MCP Prompt
          </Button>
        </div>
      </div>

      {/* Horizontal Lifecycle Stepper */}
      <SurfaceCard>
        <div className="kr-stepper" aria-label="Incident recovery lifecycle">
          {LIFECYCLE_STEPS.map((step, idx) => {
            const isDone = incident.state === 'recovered' ? true : currentStepIndex > idx;
            const isActive = currentStepIndex === idx && incident.state !== 'recovered';
            return (
              <span
                key={step.state}
                className={`kr-step-pill ${
                  isDone ? 'kr-step-pill-done' : isActive ? 'kr-step-pill-active' : ''
                }`.trim()}
              >
                {isDone ? (
                  <MaterialIcon name="check_circle" size={14} />
                ) : (
                  <span className="kr-mono" style={{ fontSize: '0.7rem' }}>
                    {idx + 1}
                  </span>
                )}
                <span>{step.label}</span>
              </span>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Main 2:1 Grid */}
      <div className="kr-split-3-2">
        {/* Left 2 Columns: Evidence, Suspected Cause, Proposed Fix, Transitions */}
        <div style={{ display: 'grid', gap: 20 }}>
          <SurfaceCard
            title="Failed Deployment Evidence"
            subtitle={
              failedDeployment
                ? `Deployment ${failedDeployment.id} (${failedDeployment.errorCode ?? 'ERROR'})`
                : 'Build log excerpts and correlated commit diffs'
            }
            action={
              failedDeployment && (
                <StatusBadge tone="neutral" className="kr-mono">
                  {failedDeployment.id} logs
                </StatusBadge>
              )
            }
          >
            <div style={{ display: 'grid', gap: 14 }}>
              <LogViewer lines={incident.logExcerpts} />

              {incident.changedFiles.length > 0 && (
                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="kr-caption" style={{ fontWeight: 600 }}>
                    Correlated Commit & Changed Files (
                    {correlatedCommit
                      ? `${correlatedCommit.shortSha} — ${correlatedCommit.message}`
                      : incident.correlatedCommitSha.slice(0, 7)}
                    )
                  </div>
                  {incident.changedFiles.map((file) => (
                    <div key={file.path} style={{ display: 'grid', gap: 6 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <span className="kr-mono" style={{ fontWeight: 600 }}>
                          {file.path}
                        </span>
                        <span className="kr-caption kr-mono">
                          +{file.additions} / -{file.deletions}
                        </span>
                      </div>
                      {file.patchPreview && <CodeDiffPreview diff={file.patchPreview} />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </SurfaceCard>

          <SurfaceCard
            title="Suspected Cause & Evidence Provenance"
            subtitle="Hypotheses are explicitly separated from verified facts"
            action={<StatusBadge tone="warning">Hypothesis</StatusBadge>}
          >
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--kr-radius-md)',
                  background: 'var(--kr-warning-bg)',
                  border: '1px solid var(--kr-warning-border)',
                  color: 'var(--kr-warning-fg)',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                  {incident.suspectedCause.statement}
                </div>
                <div style={{ fontSize: '0.78rem', marginTop: 4 }}>
                  {incident.suspectedCause.confidenceNote}
                </div>
              </div>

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
            </div>
          </SurfaceCard>

          {incident.proposedFix && (
            <SurfaceCard
              title={incident.proposedFix.title}
              subtitle={`${incident.proposedFix.rationale} · SHA-256: ${incident.proposedFix.diffHash.slice(0, 12)}`}
              action={
                <StatusBadge tone={incident.proposedFix.approvedByHuman ? 'success' : 'warning'}>
                  {incident.proposedFix.approvedByHuman ? 'Approved by Human' : 'Awaiting Approval'}
                </StatusBadge>
              }
            >
              <CodeDiffPreview diff={incident.proposedFix.diffPreview} />
            </SurfaceCard>
          )}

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

          <SurfaceCard title="State Transition Log" subtitle={`${incident.transitions.length} recorded`}>
            <div style={{ display: 'grid', gap: 8 }}>
              {incident.transitions.map((tr) => (
                <div key={tr.id} className="kr-row-item">
                  <div>
                    <div className="kr-mono" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                      {tr.fromState ?? 'init'} → {tr.toState}
                    </div>
                    <div className="kr-caption">{tr.note}</div>
                  </div>
                  <span className="kr-caption kr-mono" style={{ whiteSpace: 'nowrap' }}>
                    {new Date(tr.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </SurfaceCard>
        </div>

        {/* Right 1 Column: Recovery Actions + Recovery Verification */}
        <div style={{ display: 'grid', gap: 20 }}>
          <SurfaceCard
            title="Recovery Actions"
            subtitle={
              isTerminal
                ? `Terminal state: ${INCIDENT_STATE_LABELS[incident.state]}`
                : 'Human-gated workflow step'
            }
            action={<span className="kr-caption">Execute step</span>}
          >
            <div style={{ display: 'grid', gap: 10 }}>
              <div className="kr-caption">
                {incident.provenance === 'demo'
                  ? 'Isolated deterministic simulation. Every action advances the recovery state machine.'
                  : 'Actions are gated by explicit human approval. Commit and push are performed manually in Kiro or terminal.'}
              </div>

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
                      <MaterialIcon name="auto_awesome" size={16} />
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
                      <MaterialIcon name="auto_awesome" size={16} />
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
                          <MaterialIcon name="verified_user" size={16} />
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
                          <MaterialIcon name="science" size={16} />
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
                      <MaterialIcon name="play_arrow" size={16} />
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
                      <MaterialIcon name="check_circle" size={16} />
                      Confirm Verified Recovery
                    </Button>
                  )}
                </>
              )}

              {!isTerminal && incident.provenance === 'live' && (
                <>
                  {(incident.state === 'ready_for_investigation' ||
                    incident.state === 'investigating' ||
                    incident.state === 'fix_proposed') &&
                    onRecordWorkingTreeFix && (
                      <Button variant="primary" onClick={() => onRecordWorkingTreeFix(incident.id)}>
                        <MaterialIcon name="difference" size={16} />
                        Record Working-Tree Fix (git diff HEAD)
                      </Button>
                    )}

                  {incident.state === 'awaiting_approval' && (
                    <>
                      {!incident.proposedFix?.approvedByHuman ? (
                        <Button variant="primary" onClick={() => onApproveFix(incident.id)}>
                          <MaterialIcon name="verified_user" size={16} />
                          Approve Recorded Fix (SHA-256)
                        </Button>
                      ) : (
                        onRunAuthorizedTest && (
                          <Button
                            variant="primary"
                            onClick={() => onRunAuthorizedTest(incident.id, 'test')}
                          >
                            <MaterialIcon name="science" size={16} />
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
                        <MaterialIcon name="commit" size={16} />
                        Record Pushed HEAD Commit SHA
                      </Button>
                    )}

                  {incident.state === 'awaiting_deployment' && onVerifyLiveRecovery && (
                    <Button variant="primary" onClick={() => onVerifyLiveRecovery(incident.id)}>
                      <MaterialIcon name="check_circle" size={16} />
                      Verify Live Vercel Deployment
                    </Button>
                  )}
                </>
              )}

              {incident.state === 'recovered' && (
                <StatusBadge tone="success">
                  Recovery Verified against deployment {incident.recoveryDeploymentId}
                </StatusBadge>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onExportContext(incident.id, 'markdown')}
                >
                  <MaterialIcon name="content_copy" size={14} />
                  Copy Markdown
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onExportContext(incident.id, 'json')}
                >
                  Export JSON
                </Button>
              </div>

              {!isTerminal && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    onTransition(incident.id, 'unresolved', 'Marked unresolved by developer.')
                  }
                >
                  Mark Unresolved
                </Button>
              )}
            </div>
          </SurfaceCard>

          <SurfaceCard
            title="Recovery Verification"
            action={
              <span className="kr-caption kr-mono">{verificationCount} / 4</span>
            }
          >
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ fontSize: '0.8125rem', color: 'var(--kr-text-secondary)' }}>
                {incident.verification.summary}
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                <div className="kr-row-item">
                  <span style={{ fontSize: '0.8125rem' }}>Build recovered</span>
                  <StatusBadge tone={incident.verification.buildRecovered ? 'success' : 'neutral'}>
                    {incident.verification.buildRecovered ? 'Recovered' : 'Pending'}
                  </StatusBadge>
                </div>
                <div className="kr-row-item">
                  <span style={{ fontSize: '0.8125rem' }}>Deployment ready</span>
                  <StatusBadge
                    tone={
                      incident.verification.deploymentReady
                        ? 'success'
                        : incident.state === 'recovered'
                        ? 'neutral'
                        : 'error'
                    }
                  >
                    {incident.verification.deploymentReady ? 'Ready' : 'Pending'}
                  </StatusBadge>
                </div>
                <div className="kr-row-item">
                  <span style={{ fontSize: '0.8125rem' }}>Production promotion verified</span>
                  <StatusBadge
                    tone={incident.verification.productionPromotionVerified ? 'success' : 'neutral'}
                  >
                    {incident.verification.productionPromotionVerified ? 'Verified' : 'Pending'}
                  </StatusBadge>
                </div>
                <div className="kr-row-item">
                  <span style={{ fontSize: '0.8125rem' }}>Application health checked</span>
                  <StatusBadge
                    tone={incident.verification.applicationHealthVerified ? 'success' : 'neutral'}
                  >
                    {incident.verification.applicationHealthVerified ? 'Verified' : 'Pending'}
                  </StatusBadge>
                </div>
              </div>
            </div>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
