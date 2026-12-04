import React, { useMemo, useState } from 'react';
import { ExternalLink, Globe, ServerCrash, CheckCircle2 } from 'lucide-react';
import type { DeploymentEnvironment, DeploymentRecord, WorkspaceSnapshot } from '@kirorelay/contracts';
import {
  Button,
  EmptyState,
  LogViewer,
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
    <div style={{ display: 'grid', gap: 16 }}>
      <SurfaceCard
        title={`Vercel Project: ${snapshot.vercelProject.name}`}
        subtitle={`${snapshot.vercelProject.framework} · Node ${snapshot.vercelProject.nodeVersion} · Read-only monitoring`}
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {onSelectProject && projectOptions.length >= 1 && (
              <div style={{ width: 160 }}>
                <SelectMenu
                  value={snapshot.vercelProject.id}
                  onChange={onSelectProject}
                  ariaLabel="Select Vercel project"
                  options={projectOptions}
                />
              </div>
            )}
            <div style={{ width: 150 }}>
              <SelectMenu
                value={envFilter}
                onChange={setEnvFilter}
                ariaLabel="Filter deployment environment"
                options={[
                  { value: 'all', label: 'All environments' },
                  { value: 'production', label: 'Production' },
                  { value: 'preview', label: 'Preview' },
                ]}
              />
            </div>
          </div>
        }
      >
        <div className="kr-grid-2">
          <div style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
            {filteredDeployments.length === 0 ? (
              <EmptyState
                title="No deployments in this environment"
                description="Switch the environment filter to inspect other deployments."
              />
            ) : (
              filteredDeployments.map((dep) => {
                const isSelected = selectedDeployment?.id === dep.id;
                return (
                  <button
                    key={dep.id}
                    type="button"
                    className="kr-row-item"
                    onClick={() => setSelectedId(dep.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: isSelected ? 'var(--kr-accent)' : undefined,
                      background: isSelected ? 'var(--kr-accent-subtle)' : undefined,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {dep.status === 'error' ? (
                          <ServerCrash size={14} style={{ color: 'var(--kr-error)' }} aria-hidden="true" />
                        ) : (
                          <CheckCircle2 size={14} style={{ color: 'var(--kr-success)' }} aria-hidden="true" />
                        )}
                        <span className="kr-mono" style={{ fontWeight: 600 }}>
                          {dep.id}
                        </span>
                        <StatusBadge tone={dep.environment === 'production' ? 'info' : 'neutral'}>
                          {dep.environment}
                        </StatusBadge>
                      </div>
                      <div className="kr-caption kr-mono" style={{ marginTop: 4 }}>
                        {dep.branch} · {dep.shortSha} · {dep.durationSec ?? '--'}s
                      </div>
                    </div>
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
                  </button>
                );
              })
            )}
          </div>

          {selectedDeployment && (
            <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
              <div className="kr-card-subtle" style={{ padding: 12, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <div className="kr-h3 kr-mono">{selectedDeployment.id}</div>
                    <div className="kr-caption">
                      Created {new Date(selectedDeployment.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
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
                      <Globe size={13} />
                      Inspector
                      <ExternalLink size={12} />
                    </Button>
                  </div>
                </div>

                {selectedDeployment.errorSummary && (
                  <div
                    role="alert"
                    style={{
                      padding: 10,
                      borderRadius: 'var(--kr-radius-sm)',
                      background: 'var(--kr-error-bg)',
                      border: '1px solid var(--kr-error-border)',
                      color: 'var(--kr-error)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <strong>{selectedDeployment.errorCode ?? 'BUILD_ERROR'}:</strong>{' '}
                    {selectedDeployment.errorSummary}
                  </div>
                )}

                <div className="kr-caption">
                  Correlated GitHub Commit:{' '}
                  <span className="kr-mono" style={{ color: 'var(--kr-text-primary)', fontWeight: 600 }}>
                    {selectedDeployment.shortSha}
                  </span>{' '}
                  {correlatedCommit ? `— ${correlatedCommit.message}` : ''}
                </div>
              </div>

              <LogViewer lines={selectedDeployment.logs} />
            </div>
          )}
        </div>
      </SurfaceCard>
    </div>
  );
}
