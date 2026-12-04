import React from 'react';
import type { ScreenId, WorkspaceSnapshot } from '@kirorelay/contracts';
import { deriveEvidenceProjectStatus } from '@kirorelay/core';
import { Button, MaterialIcon, StatusBadge, SurfaceCard } from '@kirorelay/ui';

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
  const latestCi = snapshot.workflowRuns[0];
  const latestProd = snapshot.deployments.find((d) => d.environment === 'production');
  const activeIncidents = snapshot.incidents.filter(
    (inc) => inc.state !== 'recovered' && inc.state !== 'cancelled'
  );
  const primaryIncident = activeIncidents[0] ?? snapshot.incidents[0];

  const githubConn = snapshot.connections.find((c) => c.provider === 'github');
  const vercelConn = snapshot.connections.find((c) => c.provider === 'vercel');
  const dirtyCount = snapshot.localStatus.dirtyFiles.length;

  const incidentSummaryLabel =
    activeIncidents.length === 1
      ? '1 active incident'
      : `${activeIncidents.length} active incidents`;

  const statusTone =
    status.level === 'healthy'
      ? 'success'
      : status.level === 'verifying' || status.level === 'partially_available' || status.level === 'stale'
      ? 'warning'
      : status.level === 'disconnected' || status.level === 'unknown'
      ? 'neutral'
      : 'error';

  const vercelDegraded =
    vercelConn?.status !== 'connected' ||
    latestProd?.status === 'error' ||
    latestProd?.status === 'canceled';

  const ciFailed = latestCi && latestCi.conclusion && latestCi.conclusion !== 'success';

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Critical / Status Alert Banner */}
      {activeIncidents.length > 0 && primaryIncident ? (
        <div className="kr-banner-danger" role="status">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
            <MaterialIcon
              name="warning"
              size={20}
              className="kr-banner-icon"
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: 'var(--kr-error-fg)', fontSize: '0.875rem' }}>
                {status.headline}
              </div>
              <div style={{ color: 'var(--kr-error-fg)', fontSize: '0.8125rem', marginTop: 2 }}>
                {status.rationale}
              </div>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onNavigate('incidents', primaryIncident.id)}
          >
            Investigate Incident
          </Button>
        </div>
      ) : (
        <div className="kr-banner-success" role="status">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
            <MaterialIcon name="check_circle" size={20} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: 'var(--kr-success-fg)', fontSize: '0.875rem' }}>
                {status.headline}
              </div>
              <div style={{ color: 'var(--kr-success-fg)', fontSize: '0.8125rem', marginTop: 2 }}>
                {status.rationale}
              </div>
            </div>
          </div>
          {status.level === 'disconnected' ? (
            <Button variant="primary" size="sm" onClick={() => onNavigate('connections')}>
              Connect Providers
            </Button>
          ) : primaryIncident ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigate('incidents', primaryIncident.id)}
            >
              View Incident Record
            </Button>
          ) : null}
        </div>
      )}

      {/* Operational Health Status Card */}
      <SurfaceCard
        title="Operational Health Status"
        subtitle="What requires my attention right now across local Git, GitHub, and Vercel"
        action={
          <button
            type="button"
            className="kr-btn kr-btn-ghost kr-btn-sm"
            style={{ color: 'var(--kr-accent-text)' }}
            onClick={() => onNavigate('connections')}
          >
            View diagnostics
          </button>
        }
      >
        <div style={{ display: 'grid', gap: 20 }}>
          {/* Workspace Context 5-col bar */}
          <div className="kr-context-bar">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 12,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.8125rem' }}>Workspace Context</span>
              <StatusBadge tone={statusTone}>{status.level.replace(/_/g, ' ')}</StatusBadge>
            </div>
            <dl className="kr-grid-5" style={{ margin: 0 }}>
              <div>
                <dt className="kr-dl-label">Current repository</dt>
                <dd className="kr-dl-value kr-mono">{snapshot.repository.fullName}</dd>
              </div>
              <div>
                <dt className="kr-dl-label">Current Git branch</dt>
                <dd className="kr-dl-value kr-mono">{snapshot.localStatus.branch}</dd>
              </div>
              <div>
                <dt className="kr-dl-label">Last refresh timestamp</dt>
                <dd className="kr-dl-value">
                  {new Date(snapshot.lastRefreshedAt).toLocaleTimeString()}
                </dd>
              </div>
              <div>
                <dt className="kr-dl-label">Demo or Live provenance</dt>
                <dd
                  className="kr-dl-value"
                  style={{
                    color:
                      snapshot.provenance === 'live'
                        ? 'var(--kr-success)'
                        : 'var(--kr-accent-text)',
                    fontWeight: 600,
                  }}
                >
                  {snapshot.provenance === 'live'
                    ? 'Live (Connected to Kiro IDE)'
                    : 'Demo (Isolated Fixture)'}
                </dd>
              </div>
              <div>
                <dt className="kr-dl-label">Active incident records</dt>
                <dd
                  className="kr-dl-value"
                  style={{
                    color: activeIncidents.length > 0 ? 'var(--kr-error)' : 'var(--kr-success)',
                    fontWeight: 600,
                  }}
                >
                  {incidentSummaryLabel}
                </dd>
              </div>
            </dl>
          </div>

          {/* 4 Stat Tiles */}
          <div className="kr-grid-4">
            <div className="kr-stat-tile">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kr-caption">Local Tree Status</span>
                <MaterialIcon
                  name={dirtyCount === 0 ? 'check_circle' : 'edit_note'}
                  size={18}
                />
              </div>
              <div className="kr-stat-value">
                {dirtyCount === 0 ? 'Clean' : `${dirtyCount} Changed`}
              </div>
              <div className="kr-caption kr-mono">
                {snapshot.localStatus.ahead} ahead · {snapshot.localStatus.behind} behind ·{' '}
                {dirtyCount} uncommitted
              </div>
            </div>

            <div className="kr-stat-tile">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kr-caption">GitHub Connection</span>
                <MaterialIcon
                  name={githubConn?.status === 'disconnected' ? 'link_off' : 'check_circle'}
                  size={18}
                />
              </div>
              <div className="kr-stat-value">
                {githubConn?.status === 'connected'
                  ? 'Connected'
                  : githubConn?.status === 'connected_demo'
                  ? 'Demo Ready'
                  : 'Disconnected'}
              </div>
              <div className="kr-caption kr-mono">
                {githubConn?.displayName ?? 'github.com'} ·{' '}
                {snapshot.commits[0]?.shortSha ?? 'no commits'}
              </div>
            </div>

            <div
              className={`kr-stat-tile ${vercelDegraded ? 'kr-stat-tile-warning' : ''}`.trim()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kr-caption">Vercel Connection</span>
                <MaterialIcon
                  name={vercelDegraded ? 'warning' : 'check_circle'}
                  size={18}
                />
              </div>
              <div
                className="kr-stat-value"
                style={{ color: vercelDegraded ? 'var(--kr-warning-fg)' : undefined }}
              >
                {latestProd?.status === 'error'
                  ? 'Degraded'
                  : vercelConn?.status === 'connected'
                  ? 'Connected'
                  : vercelConn?.status === 'connected_demo'
                  ? 'Demo Ready'
                  : 'Disconnected'}
              </div>
              <div className="kr-caption kr-mono">
                {latestProd
                  ? `${latestProd.id} · ${latestProd.status}`
                  : vercelConn?.lastError ?? 'No deployments'}
              </div>
            </div>

            <div className={`kr-stat-tile ${ciFailed ? 'kr-stat-tile-danger' : ''}`.trim()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kr-caption">Latest CI Workflow</span>
                <MaterialIcon name={ciFailed ? 'error' : 'check_circle'} size={18} />
              </div>
              <div
                className="kr-stat-value"
                style={{ color: ciFailed ? 'var(--kr-error-fg)' : undefined }}
              >
                {latestCi
                  ? ciFailed
                    ? 'Failed'
                    : latestCi.conclusion ?? latestCi.status
                  : 'None'}
              </div>
              <div className="kr-caption kr-mono">
                {latestCi
                  ? `${latestCi.name} · ${latestCi.branch} · ${latestCi.durationSec}s`
                  : 'No workflow runs'}
              </div>
            </div>
          </div>

          {/* Recent Correlated Activity */}
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                Recent Correlated Activity
              </span>
              <button
                type="button"
                className="kr-btn kr-btn-ghost kr-btn-sm"
                style={{ color: 'var(--kr-accent-text)' }}
                onClick={() => onNavigate('timeline')}
              >
                Full timeline
              </button>
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              {snapshot.timeline.slice(0, 4).map((ev) => {
                const dotColor =
                  ev.status === 'error'
                    ? 'var(--kr-error)'
                    : ev.status === 'success'
                    ? 'var(--kr-success)'
                    : ev.status === 'warning'
                    ? 'var(--kr-warning)'
                    : 'var(--kr-accent)';
                return (
                  <div key={ev.id} className="kr-row-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: dotColor,
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      />
                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.8125rem' }}>{ev.title}</span>{' '}
                        <span className="kr-caption">{ev.description}</span>
                      </div>
                    </div>
                    <span className="kr-caption kr-mono" style={{ flexShrink: 0 }}>
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Bottom Action Bar */}
      <div className="kr-bottom-bar">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: activeIncidents.length > 0 ? 'var(--kr-error)' : 'var(--kr-success)',
            fontSize: '0.8125rem',
            fontWeight: 500,
          }}
        >
          <MaterialIcon name={activeIncidents.length > 0 ? 'timeline' : 'verified'} size={18} />
          <span>{incidentSummaryLabel}</span>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" onClick={onRefresh}>
            <MaterialIcon name="refresh" size={16} />
            Refresh
          </Button>
          {primaryIncident && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigate('incidents', primaryIncident.id)}
            >
              {activeIncidents.length > 0 ? 'Investigate Incident' : 'View Incident Record'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
