import React, { useMemo, useState } from 'react';
import { ExternalLink, GitBranch, GitCommitHorizontal, GitPullRequest, PlayCircle } from 'lucide-react';
import type { GitCommit, WorkspaceSnapshot } from '@kirorelay/contracts';
import {
  Button,
  CodeDiffPreview,
  EmptyState,
  SearchInput,
  SelectMenu,
  StatusBadge,
  SurfaceCard,
  Tabs,
} from '@kirorelay/ui';

export interface GitHubHubScreenProps {
  snapshot: WorkspaceSnapshot;
  onOpenExternal: (url: string) => void;
}

type HubTab = 'commits' | 'pulls' | 'issues' | 'actions';

export function GitHubHubScreen({ snapshot, onOpenExternal }: GitHubHubScreenProps) {
  const [tab, setTab] = useState<HubTab>('commits');
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedCommit, setSelectedCommit] = useState<GitCommit | null>(
    snapshot.commits[0] ?? null
  );

  const branchOptions = useMemo(
    () => [
      { value: 'all', label: 'All branches' },
      ...snapshot.branches.map((b) => ({ value: b.name, label: b.name })),
    ],
    [snapshot.branches]
  );

  const filteredCommits = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = snapshot.commits.filter((c) => {
      if (branchFilter !== 'all' && c.branch !== branchFilter) return false;
      if (
        q &&
        !c.message.toLowerCase().includes(q) &&
        !c.shortSha.toLowerCase().includes(q) &&
        !c.authorHandle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return sortOrder === 'newest' ? list : [...list].reverse();
  }, [snapshot.commits, branchFilter, search, sortOrder]);

  const filteredPulls = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.pullRequests.filter(
      (pr) =>
        !q ||
        pr.title.toLowerCase().includes(q) ||
        String(pr.number).includes(q) ||
        pr.authorHandle.toLowerCase().includes(q)
    );
  }, [snapshot.pullRequests, search]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.issues.filter(
      (iss) => !q || iss.title.toLowerCase().includes(q) || String(iss.number).includes(q)
    );
  }, [snapshot.issues, search]);

  const filteredRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.workflowRuns.filter(
      (run) =>
        (branchFilter === 'all' || run.branch === branchFilter) &&
        (!q || run.name.toLowerCase().includes(q) || run.branch.toLowerCase().includes(q))
    );
  }, [snapshot.workflowRuns, branchFilter, search]);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <SurfaceCard
        title={snapshot.repository.fullName}
        subtitle={`${snapshot.repository.language} · Default branch: ${snapshot.repository.defaultBranch} · ${snapshot.branches.length} branches`}
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onOpenExternal(snapshot.repository.url)}
          >
            Open on GitHub
            <ExternalLink size={13} />
          </Button>
        }
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <Tabs
            ariaLabel="GitHub Hub sections"
            layoutGroupId="github-hub-tabs"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'commits', label: 'Commits', count: snapshot.commits.length },
              { id: 'pulls', label: 'Pull Requests', count: snapshot.pullRequests.length },
              { id: 'issues', label: 'Issues', count: snapshot.issues.length },
              { id: 'actions', label: 'Actions', count: snapshot.workflowRuns.length },
            ]}
          />
          <div style={{ flex: '1 1 180px', minWidth: 150 }}>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search commits, PRs, issues..."
              ariaLabel="Search GitHub records"
            />
          </div>
          <div style={{ width: 160 }}>
            <SelectMenu
              value={branchFilter}
              onChange={setBranchFilter}
              options={branchOptions}
              ariaLabel="Filter by branch"
            />
          </div>
          {tab === 'commits' && (
            <div style={{ width: 120 }}>
              <SelectMenu
                value={sortOrder}
                onChange={setSortOrder}
                ariaLabel="Sort commits"
                options={[
                  { value: 'newest', label: 'Newest first' },
                  { value: 'oldest', label: 'Oldest first' },
                ]}
              />
            </div>
          )}
        </div>
      </SurfaceCard>

      {tab === 'commits' && (
        <div className="kr-grid-2">
          <SurfaceCard title="Commits" subtitle={`${filteredCommits.length} matching`}>
            {filteredCommits.length === 0 ? (
              <EmptyState
                title="No commits match"
                description="Try clearing your search or switching the branch filter."
                actionLabel="Clear filters"
                onAction={() => {
                  setSearch('');
                  setBranchFilter('all');
                }}
              />
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {filteredCommits.map((commit) => {
                  const isSelected = selectedCommit?.sha === commit.sha;
                  return (
                    <button
                      key={commit.sha}
                      type="button"
                      className="kr-row-item"
                      onClick={() => setSelectedCommit(commit)}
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
                          <GitCommitHorizontal size={14} aria-hidden="true" />
                          <span className="kr-mono" style={{ fontWeight: 600 }}>
                            {commit.shortSha}
                          </span>
                          <span className="kr-caption kr-mono">{commit.branch}</span>
                        </div>
                        <div style={{ fontSize: '0.84rem', marginTop: 4 }}>{commit.message}</div>
                        <div className="kr-caption">
                          @{commit.authorHandle} · {commit.changedFiles.length} changed file(s)
                        </div>
                      </div>
                      <StatusBadge tone={commit.ciStatus === 'success' ? 'success' : 'warning'}>
                        CI {commit.ciStatus}
                      </StatusBadge>
                    </button>
                  );
                })}
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard
            title={selectedCommit ? `Commit ${selectedCommit.shortSha}` : 'Commit Inspector'}
            subtitle={selectedCommit?.message}
            action={
              selectedCommit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenExternal(selectedCommit.url)}
                >
                  Source
                  <ExternalLink size={13} />
                </Button>
              )
            }
          >
            {!selectedCommit ? (
              <EmptyState
                title="Select a commit"
                description="Choose a commit from the list to inspect changed files and patch previews."
              />
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {selectedCommit.changedFiles.map((file) => (
                  <div key={file.path} style={{ display: 'grid', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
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
          </SurfaceCard>
        </div>
      )}

      {tab === 'pulls' && (
        <SurfaceCard title="Pull Requests">
          {filteredPulls.length === 0 ? (
            <EmptyState title="No pull requests match" description="Adjust your search query." />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {filteredPulls.map((pr) => (
                <div key={pr.number} className="kr-row-item">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <GitPullRequest size={14} aria-hidden="true" />
                      <span className="kr-mono" style={{ fontWeight: 600 }}>
                        #{pr.number}
                      </span>
                      <span style={{ fontWeight: 560 }}>{pr.title}</span>
                    </div>
                    <div className="kr-caption" style={{ marginTop: 4 }}>
                      <GitBranch size={12} style={{ verticalAlign: 'middle' }} />{' '}
                      <span className="kr-mono">{pr.sourceBranch}</span> →{' '}
                      <span className="kr-mono">{pr.targetBranch}</span> · @{pr.authorHandle}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <StatusBadge tone={pr.state === 'merged' ? 'info' : 'success'}>
                      {pr.state}
                    </StatusBadge>
                    <Button variant="ghost" size="sm" onClick={() => onOpenExternal(pr.url)}>
                      <ExternalLink size={13} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      )}

      {tab === 'issues' && (
        <SurfaceCard title="Open Issues">
          {filteredIssues.length === 0 ? (
            <EmptyState title="No issues match" description="Adjust your search query." />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {filteredIssues.map((issue) => (
                <div key={issue.number} className="kr-row-item">
                  <div>
                    <div style={{ fontWeight: 560 }}>
                      <span className="kr-mono">#{issue.number}</span> {issue.title}
                    </div>
                    <div className="kr-caption" style={{ marginTop: 4 }}>
                      @{issue.authorHandle} · Labels: {issue.labels.join(', ')}
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => onOpenExternal(issue.url)}>
                    <ExternalLink size={13} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      )}

      {tab === 'actions' && (
        <SurfaceCard title="GitHub Actions Workflow Runs">
          {filteredRuns.length === 0 ? (
            <EmptyState title="No workflow runs match" description="Adjust your search or branch filter." />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {filteredRuns.map((run) => (
                <div key={run.id} className="kr-row-item">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <PlayCircle size={14} aria-hidden="true" />
                      <span style={{ fontWeight: 600 }}>{run.name}</span>
                    </div>
                    <div className="kr-caption kr-mono" style={{ marginTop: 4 }}>
                      {run.workflowFile} · {run.branch} · {run.commitSha.slice(0, 7)} · {run.durationSec}s
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <StatusBadge tone={run.conclusion === 'success' ? 'success' : 'error'}>
                      {run.conclusion ?? run.status}
                    </StatusBadge>
                    <Button variant="ghost" size="sm" onClick={() => onOpenExternal(run.url)}>
                      <ExternalLink size={13} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      )}
    </div>
  );
}
