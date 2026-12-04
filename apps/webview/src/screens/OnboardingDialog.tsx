import React from 'react';
import { Button, Dialog, MaterialIcon, StatusBadge } from '@kirorelay/ui';

export interface OnboardingDialogProps {
  open: boolean;
  onStartDemo: () => void;
  onClose: () => void;
}

const STEPS = [
  {
    num: '1',
    title: '1. Workspace Detection',
    icon: 'folder_managed',
    description:
      'Detects your active repository and branch inside Kiro IDE, correlating local changes with remote commits and deployments.',
  },
  {
    num: '2',
    title: '2. Read-Only by Default & Least Privilege',
    icon: 'verified_user',
    description:
      'GitHub and Vercel integrations default to read-only scopes (repo:status, actions:read, deployments:read). Edits and commits always require human approval.',
  },
  {
    num: '3',
    title: '3. Production Recovery Engine (Demo)',
    icon: 'auto_fix_high',
    description:
      'Includes an isolated deterministic simulation using fictional acme-cloud/billing-edge data. Every simulated item is clearly labeled Demo.',
  },
  {
    num: '4',
    title: '4. Evidence-Based Verification',
    icon: 'task_alt',
    description:
      'KiroRelay never marks an incident as recovered until a subsequent deployment is verified in ready state.',
  },
];

export function OnboardingDialog({ open, onStartDemo, onClose }: OnboardingDialogProps) {
  return (
    <Dialog
      open={open}
      title="Welcome to KiroRelay"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Dismiss
          </Button>
          <Button variant="primary" onClick={onStartDemo}>
            Explore Isolated Demo
          </Button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <StatusBadge tone="demo">Demo Mode Ready</StatusBadge>
          <span className="kr-caption">No account or API tokens required</span>
        </div>

        <p style={{ margin: 0, color: 'var(--kr-text-primary)', fontSize: '0.875rem' }}>
          <strong>From code to production. Without leaving Kiro.</strong> KiroRelay unifies local
          Git state, GitHub commits and CI, Vercel deployments, and incident recovery inside your
          IDE.
        </p>

        <div className="kr-grid-2">
          {STEPS.map((step) => (
            <div key={step.num} className="kr-card-subtle" style={{ padding: 14, display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MaterialIcon name={step.icon} size={18} />
                <span style={{ fontWeight: 600, fontSize: '0.8125rem' }}>{step.title}</span>
              </div>
              <div className="kr-caption">{step.description}</div>
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
