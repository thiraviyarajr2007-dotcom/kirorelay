import React from 'react';
import type { ThemePreference, UserPreferences } from '@kirorelay/contracts';
import { Button, MaterialIcon, SelectMenu, StatusBadge, SurfaceCard } from '@kirorelay/ui';

export interface SettingsScreenProps {
  preferences: UserPreferences;
  transportMode: 'vscode' | 'browser_mock';
  onSavePreferences: (patch: Partial<UserPreferences>) => void;
  onResetDemo: () => void;
  onOpenOnboarding: () => void;
}

export function SettingsScreen({
  preferences,
  transportMode,
  onSavePreferences,
  onResetDemo,
  onOpenOnboarding,
}: SettingsScreenProps) {
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="kr-page-header">
        <div>
          <h1 className="kr-h1">Settings</h1>
          <div className="kr-caption" style={{ marginTop: 4 }}>
            Appearance, workspace polling, demo controls, and privacy guarantees
          </div>
        </div>
      </div>

      {/* 4 Summary Stat Tiles */}
      <div className="kr-grid-4">
        <div className="kr-stat-tile">
          <span className="kr-caption">Theme Mode</span>
          <div className="kr-stat-value" style={{ fontSize: '1.1rem' }}>
            {preferences.theme === 'follow-ide'
              ? 'Follow IDE'
              : preferences.theme === 'dark'
              ? 'Slate Dark'
              : 'Slate Light'}
          </div>
          <span className="kr-caption">Persists across reloads</span>
        </div>

        <div className="kr-stat-tile">
          <span className="kr-caption">Refresh Interval</span>
          <div className="kr-stat-value" style={{ fontSize: '1.1rem' }}>
            {preferences.refreshIntervalSec}s
          </div>
          <span className="kr-caption">Provider polling cadence</span>
        </div>

        <div className="kr-stat-tile">
          <span className="kr-caption">Secret Storage</span>
          <div className="kr-stat-value" style={{ fontSize: '1.1rem' }}>
            {transportMode === 'vscode' ? 'IDE Vault' : 'Isolated'}
          </div>
          <span className="kr-caption">Zero localStorage tokens</span>
        </div>

        <div className="kr-stat-tile">
          <span className="kr-caption">Provider Mode</span>
          <div className="kr-stat-value" style={{ fontSize: '1.1rem' }}>
            {preferences.demoModeEnabled ? 'Demo Fixture' : 'Live Telemetry'}
          </div>
          <span className="kr-caption">Transport: {transportMode}</span>
        </div>
      </div>

      <div className="kr-grid-2">
        <SurfaceCard title="Appearance & Theme" subtitle="KiroRelay Slate palette & accessibility">
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <label
                htmlFor="kr-theme-select"
                className="kr-caption"
                style={{ display: 'block', marginBottom: 6 }}
              >
                Theme Preference
              </label>
              <SelectMenu<ThemePreference>
                id="kr-theme-select"
                value={preferences.theme}
                onChange={(theme) => onSavePreferences({ theme })}
                ariaLabel="Theme preference"
                options={[
                  { value: 'light', label: 'KiroRelay Slate (Light)' },
                  { value: 'dark', label: 'Midnight Slate (Dark)' },
                  { value: 'follow-ide', label: 'Follow IDE Theme' },
                ]}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={preferences.reducedMotion}
                onChange={(e) => onSavePreferences({ reducedMotion: e.target.checked })}
              />
              <span>Force reduced motion (overrides animation springs)</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={preferences.highContrast}
                onChange={(e) => onSavePreferences({ highContrast: e.target.checked })}
              />
              <span>Increased border & text contrast</span>
            </label>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Workspace & Refresh" subtitle="Polling and notification behavior">
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <label
                htmlFor="kr-refresh-select"
                className="kr-caption"
                style={{ display: 'block', marginBottom: 6 }}
              >
                Refresh Interval
              </label>
              <SelectMenu
                id="kr-refresh-select"
                value={String(preferences.refreshIntervalSec)}
                onChange={(val) => onSavePreferences({ refreshIntervalSec: Number(val) })}
                ariaLabel="Refresh interval"
                options={[
                  { value: '30', label: 'Every 30 seconds' },
                  { value: '60', label: 'Every 60 seconds' },
                  { value: '300', label: 'Every 5 minutes' },
                ]}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={preferences.notificationsEnabled}
                onChange={(e) => onSavePreferences({ notificationsEnabled: e.target.checked })}
              />
              <span>Show incident & recovery notifications</span>
            </label>

            {transportMode === 'vscode' && (
              <div>
                <label
                  htmlFor="kr-team-id"
                  className="kr-caption"
                  style={{ display: 'block', marginBottom: 6 }}
                >
                  Vercel Team ID (optional, for team-scoped projects)
                </label>
                <input
                  id="kr-team-id"
                  type="text"
                  className="kr-input"
                  placeholder="team_..."
                  value={preferences.vercelTeamId ?? ''}
                  onChange={(e) => onSavePreferences({ vercelTeamId: e.target.value.trim() })}
                />
              </div>
            )}
          </div>
        </SurfaceCard>
      </div>

      <div className="kr-grid-2">
        <SurfaceCard
          title="Mode & Demo Controls"
          subtitle={
            preferences.demoModeEnabled
              ? 'Isolated deterministic fixture active'
              : 'Live provider telemetry active'
          }
        >
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <StatusBadge tone={preferences.demoModeEnabled ? 'demo' : 'success'}>
                {preferences.demoModeEnabled ? 'Demo Mode Active' : 'Live Mode Active'}
              </StatusBadge>
              <span className="kr-caption">
                Transport: <code className="kr-mono">{transportMode}</code>
              </span>
            </div>
            {transportMode === 'vscode' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={preferences.demoModeEnabled}
                  onChange={(e) => onSavePreferences({ demoModeEnabled: e.target.checked })}
                />
                <span>Use isolated Demo Mode instead of live provider polling</span>
              </label>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button variant="secondary" size="sm" onClick={onResetDemo}>
                <MaterialIcon name="restart_alt" size={16} />
                Reset Demo Scenario
              </Button>
              <Button variant="ghost" size="sm" onClick={onOpenOnboarding}>
                View Onboarding Guide
              </Button>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Security, Privacy & About" subtitle="KiroRelay v0.1.0 (MIT)">
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--kr-success)' }}>
              <MaterialIcon name="verified_user" size={18} />
              <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                No API tokens stored in browser localStorage
              </span>
            </div>
            <div className="kr-caption">
              Only non-sensitive UI preferences (theme, accessibility, refresh interval) are
              persisted locally. Live provider credentials use IDE{' '}
              <code>SecretStorage</code>.
            </div>
            <div className="kr-caption kr-mono">
              KiroRelay · Kiroween 2026 · MIT License
            </div>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
