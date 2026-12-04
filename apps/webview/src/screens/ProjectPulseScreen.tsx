import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  GitCommitHorizontal,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { ScreenId, WorkspaceSnapshot } from '@kirorelay/contracts';
import { deriveEvidenceProjectStatus, INCIDENT_STATE_LABELS } from '@kirorelay/core';
import { Button, StatusBadge, SurfaceCard } from '@kirorelay/ui';

export interface ProjectPulseScreenProps {
  snapshot: WorkspaceSnapshot;
  onNavigate: (screen: ScreenId, incidentId?: string) => void;
  onRefresh: () => void;
}

export function ProjectPulseScreen({
  snapshot,
  onNavigate,
  onRefresh,
}: ProjectPulseScreenProps) {
  const status = deriveEvidenceProjectStatus(snapshot);
  const latestCommit = snapshot.commits[0];
  const latestCi = snapshot.workflowRuns[0];
  const latestProd = snapshot.deployments.find((d) => d.environment === 'production');
  const activeIncidents = snapshot.incidents.filter(
    (inc) => inc.state !== 'recovered' && inc.state !== 'cancelled'
  );
  const primaryIncident = activeIncidents[0] ?? snapshot.incidents[0];

  const githubConn = snapshot.connections.find((c) => c.provider === 'github');
  const vercelConn = snapshot.connections.find((c) => c.provider === 'vercel');

  const statusTone =
    status.level === 'healthy'
      ? 'success'
      : status.level === 'verifying' || status.level === 'partially_available' || status.level === 'stale'
      ? 'warning'
      : status.level === 'disconnected' || status.level === 'unknown'
      ? 'neutral'
      : 'error';

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <SurfaceCard
        subtle
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {primaryIncident && (
              <Button variant="primary" size="sm" onClick={() => onNavigate('incidents')}>
                {activeIncidents.length > 0 ? 'Investigate Incident' : 'View Incident Record'}
                <ArrowRight size={14} />
              </Button>
            )}
            {status.level === 'disconnected' && (
              <Button variant="primary" size="sm" onClick={() => onNavigate('connections')}>
                Connect Providers
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={onRefresh}>
              <RefreshCw size={14} />
              Refresh
            </Button>
          </div>
        }
        title={status.headline}
        subtitle={`Last refreshed ${new Date(snapshot.lastRefreshedAt).toLocaleTimeString()} · Evidence-based status (no arbitrary score)`}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          {status.level === 'healthy' ? (
            <CheckCircle2 size={18} style={{ color: 'var(--kr-success)', flexShrink: 0, marginTop: 2 }} />
          ) : (
            <AlertTriangle size={18} style={{ color: 'var(--kr-error)', flexShrink: 0, marginTop: 2 }} />
          )}
          <div style={{ display: 'grid', gap: 6 }}>
            <div style={{ fontSize: '0.875rem' }}>{status.rationale}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <StatusBadge tone={statusTone}>{status.level.replace('_', ' ')}</StatusBadge>
              <StatusBadge tone={snapshot.provenance === 'demo' ? 'demo' : 'success'}>
                {snapshot.provenance === 'demo' ? 'Demo Fixture Data' : 'Live Provider Telemetry'}
              </StatusBadge>
            </div>
          </div>
        </div>
      </SurfaceCard>

      <div className="kr-grid-2">
        <SurfaceCard
          title="Workspace & Git"
          subtitle={snapshot.repository.fullName}
          action={
            <Button variant="ghost" size="sm" onClick={() => onNavigate('github')}>
              GitHub Hub
            </Button>
          }
        >
          <div style={{ display: 'grid', gap: 10 }}>
            <div className="kr-row-item">
              <div>
                <div className="kr-caption">Current branch</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <GitBranch size={14} aria-hidden="true" />
                  <span className="kr-mono">{snapshot.localStatus.branch}</span>
                </div>
              </div>
              <StatusBadge tone={snapshot.localStatus.dirtyFiles.length > 0 ? 'warning' : 'success'}>
                {snapshot.localStatus.dirtyFiles.length > 0
                  ? `${snapshot.localStatus.dirtyFiles.length} local change`
                  : 'Working tree clean'}
              </StatusBadge>
            </div>

            {latestCommit && (
              <div className="kr-row-item">
                <div style={{ minWidth: 0 }}>
                  <div className="kr-caption">Latest commit</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <GitCommitHorizontal size={14} style={{ flexShrink: 0 }} aria-hidden="true" />
                    <span className="kr-mono" style={{ fontWeight: 600 }}>
                      {latestCommit.shortSha}
                    </span>
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: '0.82rem',
                      }}
                    >
                      {latestCommit.message}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <StatusBadge
                tone={
                  githubConn?.status === 'connected'
                    ? 'success'
                    : githubConn?.status === 'connected_demo'
                    ? 'info'
                    : 'warning'
                }
              >
                GitHub: {githubConn?.status ?? 'disconnected'}
              </StatusBadge>
              <StatusBadge
                tone={
                  vercelConn?.status === 'connected'
                    ? 'success'
                    : vercelConn?.status === 'connected_demo'
                    ? 'info'
                    : 'warning'
                }
              >
                Vercel: {vercelConn?.status ?? 'disconnected'}
              </StatusBadge>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard
          title="CI & Production Deployment"
          subtitle={snapshot.vercelProject.name}
          action={
            <Button variant="ghost" size="sm" onClick={() => onNavigate('deployments')}>
              Deployments
            </Button>
          }
        >
          <div style={{ display: 'grid', gap: 10 }}>
            <div className="kr-row-item">
              <div>
                <div className="kr-caption">Latest CI workflow</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                  {latestCi ? latestCi.name : 'No recent runs'}
                </div>
              </div>
              {latestCi && (
                <StatusBadge tone={latestCi.conclusion === 'success' ? 'success' : 'error'}>
                  {latestCi.conclusion ?? latestCi.status}
                </StatusBadge>
              )}
            </div>

            <div className="kr-row-item">
              <div>
                <div className="kr-caption">Production deployment</div>
                <div className="kr-mono" style={{ fontWeight: 600 }}>
                  {latestProd ? `${latestProd.id} (${latestProd.shortSha})` : 'None'}
                </div>
              </div>
              {latestProd && (
                <StatusBadge
                  tone={
                    latestProd.status === 'ready'
                      ? 'success'
                      : latestProd.status === 'error'
                      ? 'error'
                      : 'warning'
                  }
                >
                  {latestProd.status.toUpperCase()}
                </StatusBadge>
              )}
            </div>
          </div>
        </SurfaceCard>
      </div>

      <div className="kr-grid-2">
        <SurfaceCard
          title="Active Incidents"
          action={
            <Button variant="ghost" size="sm" onClick={() => onNavigate('incidents')}>
              Open Recovery Engine
            </Button>
          }
        >
          {snapshot.incidents.length === 0 ? (
            <div className="kr-caption">No incidents recorded.</div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {snapshot.incidents.map((inc) => (
                <div key={inc.id} className="kr-row-item">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <ShieldAlert size={14} style={{ color: 'var(--kr-error)' }} aria-hidden="true" />
                      <span className="kr-mono" style={{ fontWeight: 600 }}>
                        {inc.id}
                      </span>
                      <StatusBadge tone={inc.state === 'recovered' ? 'success' : 'error'}>
                        {INCIDENT_STATE_LABELS[inc.state]}
                      </StatusBadge>
                    </div>
                    <div style={{ fontSize: '0.84rem', marginTop: 4 }}>{inc.title}</div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate('incidents', inc.id)}
                  >
                    Inspect
                  </Button>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard
          title="Recent Correlated Activity"
          action={
            <Button variant="ghost" size="sm" onClick={() => onNavigate('timeline')}>
              Full Timeline
            </Button>
          }
        >
          <div style={{ display: 'grid', gap: 8 }}>
            {snapshot.timeline.slice(0, 4).map((ev) => (
              <div key={ev.id} className="kr-row-item">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 560 }}>{ev.title}</div>
                  <div className="kr-caption">
                    {ev.sourceLabel} · <span className="kr-mono">{ev.sourceId}</span>
                  </div>
                </div>
                <StatusBadge
                  tone={
                    ev.status === 'success'
                      ? 'success'
                      : ev.status === 'error'
                      ? 'error'
                      : ev.status === 'warning'
                      ? 'warning'
                      : 'info'
                  }
                >
                  {ev.status}
                </StatusBadge>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
