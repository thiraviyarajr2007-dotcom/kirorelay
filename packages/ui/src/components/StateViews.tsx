import React from 'react';
import { AlertTriangle, Inbox, Lock, RefreshCw } from 'lucide-react';
import { Button } from './Button.js';

export interface StateViewProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: StateViewProps) {
  return (
    <div
      className="kr-card-subtle"
      style={{ padding: 24, textAlign: 'center', display: 'grid', gap: 8, justifyItems: 'center' }}
    >
      <Inbox size={22} style={{ color: 'var(--kr-text-muted)' }} aria-hidden="true" />
      <div className="kr-h3">{title}</div>
      <div className="kr-caption" style={{ maxWidth: 420 }}>
        {description}
      </div>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} style={{ marginTop: 4 }}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({ title, description, actionLabel, onAction }: StateViewProps) {
  return (
    <div
      role="alert"
      className="kr-card"
      style={{
        padding: 20,
        borderColor: 'var(--kr-error-border)',
        background: 'var(--kr-error-bg)',
        display: 'grid',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--kr-error)' }}>
        <AlertTriangle size={18} aria-hidden="true" />
        <span className="kr-h3">{title}</span>
      </div>
      <div style={{ fontSize: '0.875rem', color: 'var(--kr-text-primary)' }}>{description}</div>
      {actionLabel && onAction && (
        <div>
          <Button variant="secondary" size="sm" onClick={onAction}>
            <RefreshCw size={14} />
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export function PermissionState({ title, description, actionLabel, onAction }: StateViewProps) {
  return (
    <div
      className="kr-card-subtle"
      style={{
        padding: 20,
        borderColor: 'var(--kr-warning-border)',
        display: 'grid',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--kr-warning)' }}>
        <Lock size={17} aria-hidden="true" />
        <span className="kr-h3">{title}</span>
      </div>
      <div className="kr-caption" style={{ fontSize: '0.84rem' }}>
        {description}
      </div>
      {actionLabel && onAction && (
        <div>
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export function SkeletonBlock({ height = 20, width = '100%' }: { height?: number; width?: string | number }) {
  return <div className="kr-skeleton" style={{ height, width }} aria-hidden="true" />;
}

export function LoadingState({ label = 'Loading workspace data...' }: { label?: string }) {
  return (
    <div className="kr-card" style={{ padding: 16, display: 'grid', gap: 10 }} aria-busy="true">
      <div className="kr-caption">{label}</div>
      <SkeletonBlock height={18} width="45%" />
      <SkeletonBlock height={14} width="85%" />
      <SkeletonBlock height={14} width="70%" />
    </div>
  );
}
