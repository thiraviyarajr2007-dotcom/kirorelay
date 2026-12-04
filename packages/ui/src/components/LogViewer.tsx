import React, { useMemo, useState } from 'react';
import type { BuildLogLine } from '@kirorelay/contracts';
import { SearchInput } from './SearchInput.js';
import { SelectMenu } from './SelectMenu.js';

export interface LogViewerProps {
  lines: BuildLogLine[];
  emptyMessage?: string;
}

export function LogViewer({
  lines,
  emptyMessage = 'No log lines match the current filter.',
}: LogViewerProps) {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'error' | 'warn' | 'info'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lines.filter((line) => {
      if (levelFilter !== 'all' && line.level !== levelFilter) {
        return false;
      }
      if (q && !line.text.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [lines, query, levelFilter]);

  return (
    <div className="kr-log-viewer">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          padding: '8px 10px',
          borderBottom: '1px solid var(--kr-border)',
          background: 'var(--kr-bg-structural)',
        }}
      >
        <div style={{ flex: '1 1 180px', minWidth: 140 }}>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Filter build logs..."
            ariaLabel="Filter build logs"
          />
        </div>
        <div style={{ width: 130 }}>
          <SelectMenu
            value={levelFilter}
            onChange={setLevelFilter}
            ariaLabel="Filter log level"
            options={[
              { value: 'all', label: 'All levels' },
              { value: 'error', label: 'Errors only' },
              { value: 'warn', label: 'Warnings' },
              { value: 'info', label: 'Info' },
            ]}
          />
        </div>
      </div>

      <div className="kr-log-scroll" role="region" aria-label="Build log output" tabIndex={0}>
        {filtered.length === 0 ? (
          <div className="kr-caption" style={{ padding: 16 }}>
            {emptyMessage}
          </div>
        ) : (
          filtered.map((line) => {
            const levelClass =
              line.level === 'error'
                ? 'kr-log-line-error'
                : line.level === 'warn'
                ? 'kr-log-line-warn'
                : '';
            const highlightClass = line.isHighlighted ? 'kr-log-line-highlight' : '';
            return (
              <div
                key={`${line.lineNumber}-${line.timestamp}`}
                className={`kr-log-line ${levelClass} ${highlightClass}`.trim()}
              >
                <span className="kr-caption kr-mono" style={{ textAlign: 'right' }}>
                  {line.lineNumber}
                </span>
                <span className="kr-caption kr-mono">{line.timestamp}</span>
                <span style={{ whiteSpace: 'pre' }}>{line.text}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
