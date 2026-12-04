import React, { useMemo, useState } from 'react';
import type { TimelineEventKind, WorkspaceSnapshot } from '@kirorelay/contracts';
import {
  EmptyState,
  SearchInput,
  SelectMenu,
  StatusBadge,
  SurfaceCard,
} from '@kirorelay/ui';

export interface TimelineScreenProps {
  snapshot: WorkspaceSnapshot;
}

export function TimelineScreen({ snapshot }: TimelineScreenProps) {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | TimelineEventKind>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'info' | 'success' | 'warning' | 'error'>('all');
  const [envFilter, setEnvFilter] = useState<'all' | 'production' | 'preview' | 'ci' | 'local'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.timeline.filter((ev) => {
      if (kindFilter !== 'all' && ev.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
      if (envFilter !== 'all' && ev.environment !== envFilter) return false;
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !ev.description.toLowerCase().includes(q) &&
        !ev.sourceId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot.timeline, search, kindFilter, statusFilter, envFilter]);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <SurfaceCard
        title="Unified Activity Timeline"
        subtitle="Chronological events across Local Git, GitHub, CI, Vercel deployments, and Incident Recovery"
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ flex: '1 1 200px', minWidth: 160 }}>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search timeline events or IDs..."
              ariaLabel="Search timeline"
            />
          </div>
          <div style={{ width: 155 }}>
            <SelectMenu
              value={kindFilter}
              onChange={setKindFilter}
              ariaLabel="Filter by event type"
              options={[
                { value: 'all', label: 'All event types' },
                { value: 'incident', label: 'Incidents' },
                { value: 'deployment', label: 'Deployments' },
                { value: 'ci_run', label: 'CI Runs' },
                { value: 'github_commit', label: 'Commits' },
                { value: 'pull_request', label: 'Pull Requests' },
                { value: 'recovery_verification', label: 'Verifications' },
              ]}
            />
          </div>
          <div style={{ width: 135 }}>
            <SelectMenu
              value={envFilter}
              onChange={setEnvFilter}
              ariaLabel="Filter by environment"
              options={[
                { value: 'all', label: 'All environments' },
                { value: 'production', label: 'Production' },
                { value: 'preview', label: 'Preview' },
                { value: 'ci', label: 'CI' },
                { value: 'local', label: 'Local' },
              ]}
            />
          </div>
          <div style={{ width: 120 }}>
            <SelectMenu
              value={statusFilter}
              onChange={setStatusFilter}
              ariaLabel="Filter by status"
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'error', label: 'Error' },
                { value: 'warning', label: 'Warning' },
                { value: 'success', label: 'Success' },
                { value: 'info', label: 'Info' },
              ]}
            />
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard title={`Events (${filtered.length})`}>
        {filtered.length === 0 ? (
          <EmptyState
            title="No matching timeline events"
            description="Adjust or clear your filters to see correlated project events."
            actionLabel="Clear filters"
            onAction={() => {
              setSearch('');
              setKindFilter('all');
              setStatusFilter('all');
              setEnvFilter('all');
            }}
          />
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {filtered.map((ev) => (
              <div key={ev.id} className="kr-row-item">
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600 }}>{ev.title}</span>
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
                    {ev.environment && (
                      <StatusBadge tone="neutral">{ev.environment}</StatusBadge>
                    )}
                  </div>
                  <div className="kr-caption" style={{ marginTop: 3 }}>
                    {ev.description}
                  </div>
                  <div className="kr-caption kr-mono" style={{ marginTop: 3 }}>
                    {ev.sourceLabel} · {ev.sourceId} · {ev.repository}
                  </div>
                </div>
                <span className="kr-caption kr-mono" style={{ whiteSpace: 'nowrap' }}>
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
