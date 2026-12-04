import React from 'react';
import type { WorkspaceSnapshot } from '@kirorelay/contracts';
import { Button, MaterialIcon, PermissionState, StatusBadge, SurfaceCard } from '@kirorelay/ui';

export interface ConnectionsScreenProps {
  snapshot: WorkspaceSnapshot;
  transportMode: 'vscode' | 'browser_mock';
  onConnect: (provider: 'github' | 'vercel') => void;
  onDisconnect: (provider: 'github' | 'vercel') => void;
  onTestConnection: (provider: 'github' | 'vercel') => void;
}

export function ConnectionsScreen({
  snapshot,
  transportMode,
  onConnect,
  onDisconnect,
  onTestConnection,
}: ConnectionsScreenProps) {
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="kr-page-header">
        <div>
          <h1 className="kr-h1">MCP & Provider Connections</h1>
          <div className="kr-caption" style={{ marginTop: 4 }}>
            Least-privilege provider interfaces. KiroRelay never modifies global Kiro settings
            without explicit consent.
          </div>
        </div>
      </div>

      <SurfaceCard subtle>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <MaterialIcon name="verified_user" size={18} />
          <span style={{ fontSize: '0.84rem', color: 'var(--kr-text-secondary)' }}>
            {transportMode === 'vscode'
              ? 'Credentials are stored exclusively in IDE SecretStorage via native password prompts — never in browser localStorage.'
              : 'Standalone browser preview runs in Demo Mode. Live private repository monitoring requires the installed Kiro/VS Code extension.'}
          </span>
        </div>
      </SurfaceCard>

      <div className="kr-grid-2">
        {snapshot.connections.map((conn) => {
          const isConfigurableProvider = conn.provider === 'github' || conn.provider === 'vercel';
          const hasError = conn.status === 'disconnected' || conn.status === 'error';
          return (
            <SurfaceCard
              key={conn.id}
              title={conn.displayName}
              subtitle={
                conn.lastSyncedAt
                  ? `Last synced ${new Date(conn.lastSyncedAt).toLocaleTimeString()}`
                  : 'Not yet synchronized'
              }
              className={hasError ? 'kr-card-error-border' : ''}
              action={
                <StatusBadge
                  tone={
                    conn.status === 'connected'
                      ? 'success'
                      : conn.status === 'connected_demo'
                      ? 'demo'
                      : conn.status === 'permission_required'
                      ? 'warning'
                      : 'error'
                  }
                >
                  {conn.status === 'connected_demo'
                    ? 'Connected (Demo)'
                    : conn.status === 'connected'
                    ? 'Connected (Live)'
                    : conn.status}
                </StatusBadge>
              }
            >
              <div style={{ display: 'grid', gap: 14 }}>
                {isConfigurableProvider && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onConnect(conn.provider as 'github' | 'vercel')}
                    >
                      {conn.status === 'connected' ? 'Reconnect Token' : 'Connect Token'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onTestConnection(conn.provider as 'github' | 'vercel')}
                    >
                      Test Connection
                    </Button>
                    {conn.status === 'connected' && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onDisconnect(conn.provider as 'github' | 'vercel')}
                      >
                        Disconnect
                      </Button>
                    )}
                  </div>
                )}

                {conn.lastError && (
                  <PermissionState title="Connection Notice" description={conn.lastError} />
                )}

                <div>
                  <div className="kr-caption" style={{ marginBottom: 6 }}>
                    Permission Scopes ({conn.readOnlyDefault ? 'Read-only default' : 'Read/Write'})
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {conn.permissionScope.map((scope) => (
                      <StatusBadge key={scope} tone="neutral">
                        <MaterialIcon name="lock" size={12} />
                        <span className="kr-mono">{scope}</span>
                      </StatusBadge>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="kr-caption" style={{ marginBottom: 6 }}>
                    Available Tools ({conn.tools.length})
                  </div>
                  <div className="kr-grid-2" style={{ gap: 8 }}>
                    {conn.tools.map((tool) => (
                      <div
                        key={tool.name}
                        className="kr-card-subtle"
                        style={{ padding: '10px 12px', display: 'grid', gap: 6 }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                          }}
                        >
                          <span className="kr-mono" style={{ fontSize: '0.76rem', fontWeight: 600 }}>
                            {tool.name}
                          </span>
                          <StatusBadge tone={tool.access === 'read' ? 'info' : 'warning'}>
                            {tool.access === 'read' ? 'Read-only' : 'Approval'}
                          </StatusBadge>
                        </div>
                        <div className="kr-caption">{tool.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </SurfaceCard>
          );
        })}
      </div>
    </div>
  );
}
