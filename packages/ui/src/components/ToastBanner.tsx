import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { Button } from './Button.js';

export interface ToastBannerProps {
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
  onDismiss: () => void;
}

export function ToastBanner({ level, message, onDismiss }: ToastBannerProps) {
  const Icon =
    level === 'success' ? CheckCircle2 : level === 'warning' || level === 'error' ? AlertTriangle : Info;
  const toneClass =
    level === 'success'
      ? 'kr-badge-success'
      : level === 'warning'
      ? 'kr-badge-warning'
      : level === 'error'
      ? 'kr-badge-error'
      : 'kr-badge-info';

  return (
    <div
      role="status"
      aria-live="polite"
      className={toneClass}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '8px 12px',
        borderRadius: 'var(--kr-radius-md)',
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <Icon size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
        <span style={{ fontSize: '0.8125rem', fontWeight: 540 }}>{message}</span>
      </div>
      <Button variant="ghost" size="icon" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={14} />
      </Button>
    </div>
  );
}
