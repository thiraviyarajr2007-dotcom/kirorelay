import React from 'react';
import { ShieldCheck, GitBranch, Sparkles, CheckCircle2 } from 'lucide-react';
import { Button, Dialog, StatusBadge } from '@kirorelay/ui';

export interface OnboardingDialogProps {
  open: boolean;
  onStartDemo: () => void;
  onClose: () => void;
}

export function OnboardingDialog({ open, onStartDemo, onClose }: OnboardingDialogProps) {
  return (
    <Dialog
      open={open}
      title="Welcome to KiroRelay"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Dismiss
          </Button>
          <Button variant="primary" onClick={onStartDemo}>
            Explore Isolated Demo
          </Button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <StatusBadge tone="demo">Demo Mode Ready</StatusBadge>
          <span className="kr-caption">No account or API tokens required</span>
        </div>

        <p style={{ margin: 0, color: 'var(--kr-text-primary)' }}>
          <strong>From code to production. Without leaving Kiro.</strong> KiroRelay unifies local
          Git state, GitHub commits and CI, Vercel deployments, and incident recovery inside your
          IDE.
        </p>

        <div style={{ display: 'grid', gap: 10 }}>
          <div className="kr-card-subtle" style={{ padding: 10, display: 'flex', gap: 10 }}>
            <GitBranch size={18} style={{ color: 'var(--kr-accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>1. Workspace Detection</div>
              <div className="kr-caption">
                Detects your active repository and branch inside the IDE, correlating local changes
                with remote commits and deployments.
              </div>
            </div>
          </div>

          <div className="kr-card-subtle" style={{ padding: 10, display: 'flex', gap: 10 }}>
            <ShieldCheck size={18} style={{ color: 'var(--kr-success)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                2. Read-Only by Default & Least Privilege
              </div>
              <div className="kr-caption">
                GitHub and Vercel integrations default to read-only scopes (<code>repo:status</code>,{' '}
                <code>actions:read</code>, <code>deployments:read</code>). Edits, commits, and
                pushes always require explicit human approval.
              </div>
            </div>
          </div>

          <div className="kr-card-subtle" style={{ padding: 10, display: 'flex', gap: 10 }}>
            <Sparkles size={18} style={{ color: 'var(--kr-accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                3. Production Recovery Engine (Demo)
              </div>
              <div className="kr-caption">
                This foundation phase includes a deterministic simulation using fictional{' '}
                <code>acme-cloud/billing-edge</code> data. Every simulated item is clearly labeled{' '}
                <strong>Demo</strong>.
              </div>
            </div>
          </div>

          <div className="kr-card-subtle" style={{ padding: 10, display: 'flex', gap: 10 }}>
            <CheckCircle2 size={18} style={{ color: 'var(--kr-success)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                4. Evidence-Based Verification
              </div>
              <div className="kr-caption">
                KiroRelay never marks an incident as recovered until a subsequent deployment is
                verified in <code>ready</code> state.
              </div>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
