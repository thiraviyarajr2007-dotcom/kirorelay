import React from 'react';
import { Lock, PlugZap, Shield } from 'lucide-react';
import type { WorkspaceSnapshot } from '@kirorelay/contracts';
import { Button, PermissionState, StatusBadge, SurfaceCard } from '@kirorelay/ui';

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
    <div style={{ display: 'grid', gap: 16 }}>
      <SurfaceCard
        subtle
        title="MCP & Provider Connections"
        subtitle="Least-privilege provider interfaces. KiroRelay never automatically edits your global Kiro configuration."
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Shield size={16} style={{ color: 'var(--kr-accent)' }} aria-hidden="true" />
          <span className="kr-caption" style={{ fontSize: '0.84rem' }}>
            {transportMode === 'vscode'
              ? 'Credentials are stored exclusively in IDE SecretStorage via native password prompts — never in browser localStorage.'
              : 'Standalone browser preview runs in Demo Mode. Live private repository monitoring requires the installed Kiro/VS Code extension.'}
          </span>
        </div>
      </SurfaceCard>

      <div className="kr-grid-2">
        {snapshot.connections.map((conn) => {
          const isConfigurableProvider = conn.provider === 'github' || conn.provider === 'vercel';
          return (
            <SurfaceCard
              key={conn.id}
              title={conn.displayName}
              subtitle={
                conn.lastSyncedAt
                  ? `Last synced ${new Date(conn.lastSyncedAt).toLocaleTimeString()}`
                  : 'Not yet synchronized'
              }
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
              <div style={{ display: 'grid', gap: 12 }}>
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
                  <div className="kr-caption" style={{ marginBottom: 4 }}>
                    Permission Scopes ({conn.readOnlyDefault ? 'Read-only default' : 'Read/Write'})
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {conn.permissionScope.map((scope) => (
                      <StatusBadge key={scope} tone="neutral">
                        <Lock size={10} />
                        <span className="kr-mono">{scope}</span>
                      </StatusBadge>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="kr-caption" style={{ marginBottom: 4 }}>
                    Available Tools
                  </div>
                  <div style={{ display: 'grid', gap: 6 }}>
                    {conn.tools.map((tool) => (
                      <div key={tool.name} className="kr-row-item">
                        <div>
                          <div className="kr-mono" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                            <PlugZap size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            {tool.name}
                          </div>
                          <div className="kr-caption">{tool.description}</div>
                        </div>
                        <StatusBadge tone={tool.access === 'read' ? 'info' : 'warning'}>
                          {tool.access === 'read' ? 'Read-only' : 'Approval required'}
                        </StatusBadge>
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
