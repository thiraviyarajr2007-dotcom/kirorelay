import React, { useMemo, useState } from 'react';
import type { DeploymentEnvironment, DeploymentRecord, WorkspaceSnapshot } from '@kirorelay/contracts';
import {
  Button,
  EmptyState,
  LogViewer,
  MaterialIcon,
  SelectMenu,
  StatusBadge,
  SurfaceCard,
} from '@kirorelay/ui';

export interface DeploymentCenterScreenProps {
  snapshot: WorkspaceSnapshot;
  onOpenExternal: (url: string) => void;
  onOpenIncidents: (deploymentId?: string) => void;
  onSelectProject?: (projectId: string) => void;
}

export function DeploymentCenterScreen({
  snapshot,
  onOpenExternal,
  onOpenIncidents,
  onSelectProject,
}: DeploymentCenterScreenProps) {
  const [envFilter, setEnvFilter] = useState<'all' | DeploymentEnvironment>('all');
  const [selectedId, setSelectedId] = useState<string>(snapshot.deployments[0]?.id ?? '');

  const filteredDeployments = useMemo(() => {
    return snapshot.deployments.filter(
      (d) => envFilter === 'all' || d.environment === envFilter
    );
  }, [snapshot.deployments, envFilter]);

  const selectedDeployment: DeploymentRecord | undefined =
    filteredDeployments.find((d) => d.id === selectedId) ?? filteredDeployments[0];

  const correlatedCommit = selectedDeployment
    ? snapshot.commits.find((c) => c.sha === selectedDeployment.commitSha)
    : undefined;

  const projectOptions =
    snapshot.availableVercelProjects && snapshot.availableVercelProjects.length > 0
      ? snapshot.availableVercelProjects.map((p) => ({ value: p.id, label: p.name }))
      : [{ value: snapshot.vercelProject.id, label: snapshot.vercelProject.name }];

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Page Header */}
      <div className="kr-page-header">
        <div>
          <h1 className="kr-h1">Vercel Project: {snapshot.vercelProject.name}</h1>
          <div className="kr-caption" style={{ marginTop: 4 }}>
            {snapshot.vercelProject.framework} · Node {snapshot.vercelProject.nodeVersion} ·
            Read-only deployment telemetry
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {onSelectProject && projectOptions.length >= 1 && (
            <div style={{ width: 180 }}>
              <SelectMenu
                value={snapshot.vercelProject.id}
                onChange={onSelectProject}
                ariaLabel="Select Vercel project"
                options={projectOptions}
              />
            </div>
          )}
          <div style={{ display: 'inline-flex', gap: 6 }}>
            {(['all', 'production', 'preview'] as const).map((env) => (
              <Button
                key={env}
                variant={envFilter === env ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setEnvFilter(env)}
              >
                {env === 'all' ? 'All' : env === 'production' ? 'Production' : 'Preview'}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Standard Deployment History Table */}
      <div className="kr-table-wrap">
        {filteredDeployments.length === 0 ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              title="No deployments in this environment"
              description="Switch the environment filter to inspect other deployments."
            />
          </div>
        ) : (
          <table className="kr-table" aria-label="Deployment history">
            <thead>
              <tr>
                <th>Deployment</th>
                <th>Environment</th>
                <th>Branch / Commit</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeployments.map((dep) => {
                const isSelected = selectedDeployment?.id === dep.id;
                const rowClass =
                  dep.status === 'error'
                    ? 'kr-table-row-failed'
                    : isSelected
                    ? 'kr-table-row-selected'
                    : '';
                return (
                  <tr
                    key={dep.id}
                    className={rowClass}
                    onClick={() => setSelectedId(dep.id)}
                    aria-selected={isSelected}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <MaterialIcon
                          name={dep.status === 'error' ? 'error' : 'check_circle'}
                          size={16}
                        />
                        <span className="kr-mono" style={{ fontWeight: 600 }}>
                          {dep.id}
                        </span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge tone={dep.environment === 'production' ? 'info' : 'neutral'}>
                        {dep.environment}
                      </StatusBadge>
                    </td>
                    <td className="kr-mono">
                      {dep.branch} · {dep.shortSha}
                    </td>
                    <td className="kr-mono">{dep.durationSec ?? '--'}s</td>
                    <td>
                      <StatusBadge
                        tone={
                          dep.status === 'ready'
                            ? 'success'
                            : dep.status === 'error'
                            ? 'error'
                            : 'warning'
                        }
                      >
                        {dep.status.toUpperCase()}
                      </StatusBadge>
                    </td>
                    <td className="kr-caption">
                      {new Date(dep.createdAt).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Selected Deployment Inspector */}
      {selectedDeployment && (
        <SurfaceCard
          title={`Inspector · ${selectedDeployment.id}`}
          subtitle={`Created ${new Date(selectedDeployment.createdAt).toLocaleString()}`}
          action={
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {selectedDeployment.status === 'error' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenIncidents(selectedDeployment.id)}
                >
                  Open Incident Recovery
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onOpenExternal(selectedDeployment.inspectorUrl)}
              >
                <MaterialIcon name="open_in_new" size={16} />
                <span>Open Vercel Inspector</span>
              </Button>
            </div>
          }
        >
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="kr-context-bar">
              <dl className="kr-grid-5" style={{ margin: 0 }}>
                <div>
                  <dt className="kr-dl-label">Deployment ID</dt>
                  <dd className="kr-dl-value kr-mono">{selectedDeployment.id}</dd>
                </div>
                <div>
                  <dt className="kr-dl-label">Environment</dt>
                  <dd className="kr-dl-value">{selectedDeployment.environment}</dd>
                </div>
                <div>
                  <dt className="kr-dl-label">Branch</dt>
                  <dd className="kr-dl-value kr-mono">{selectedDeployment.branch}</dd>
                </div>
                <div>
                  <dt className="kr-dl-label">Correlated Commit</dt>
                  <dd className="kr-dl-value kr-mono">{selectedDeployment.shortSha}</dd>
                </div>
                <div>
                  <dt className="kr-dl-label">Commit Message</dt>
                  <dd className="kr-dl-value">
                    {correlatedCommit ? correlatedCommit.message : 'Not in local history'}
                  </dd>
                </div>
              </dl>
            </div>

            {selectedDeployment.errorSummary && (
              <div
                role="alert"
                className="kr-banner-danger"
                style={{ padding: '12px 16px' }}
              >
                <div style={{ color: 'var(--kr-error-fg)', fontSize: '0.84rem' }}>
                  <strong>{selectedDeployment.errorCode ?? 'BUILD_ERROR'}:</strong>{' '}
                  {selectedDeployment.errorSummary}
                </div>
              </div>
            )}

            <LogViewer lines={selectedDeployment.logs} />
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
