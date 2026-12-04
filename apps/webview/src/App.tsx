import React, { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type {
  HostThemeKind,
  IncidentState,
  ScreenId,
  UserPreferences,
  WorkspaceSnapshot,
} from '@kirorelay/contracts';
import {
  Button,
  KiroRelayLogo,
  LoadingState,
  MaterialIcon,
  StatusBadge,
  ToastBanner,
} from '@kirorelay/ui';
import {
  createHostTransport,
  DEFAULT_PREFERENCES,
} from './transport/hostTransport.js';
import { OnboardingDialog } from './screens/OnboardingDialog.js';
import { ProjectPulseScreen } from './screens/ProjectPulseScreen.js';
import { GitHubHubScreen } from './screens/GitHubHubScreen.js';
import { DeploymentCenterScreen } from './screens/DeploymentCenterScreen.js';
import { IncidentRecoveryScreen } from './screens/IncidentRecoveryScreen.js';
import { TimelineScreen } from './screens/TimelineScreen.js';
import { ConnectionsScreen } from './screens/ConnectionsScreen.js';
import { SettingsScreen } from './screens/SettingsScreen.js';

interface NavItem {
  id: ScreenId;
  label: string;
  icon: string;
  group: 'primary' | 'secondary' | 'bottom';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'pulse', label: 'Project Pulse', icon: 'sensors', group: 'primary' },
  { id: 'incidents', label: 'Incident Recovery', icon: 'troubleshoot', group: 'primary' },
  { id: 'github', label: 'GitHub Hub', icon: 'code', group: 'primary' },
  { id: 'deployments', label: 'Deployments', icon: 'rocket_launch', group: 'primary' },
  { id: 'timeline', label: 'Activity Timeline', icon: 'timeline', group: 'secondary' },
  { id: 'connections', label: 'MCP Connections', icon: 'hub', group: 'secondary' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'bottom' },
];

export function App() {
  const transport = useMemo(() => createHostTransport(), []);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [ideTheme, setIdeTheme] = useState<HostThemeKind>('light');
  const [activeScreen, setActiveScreen] = useState<ScreenId>(() => {
    const initial = window.__KIRORELAY_INITIAL_SCREEN__;
    if (
      initial === 'pulse' ||
      initial === 'incidents' ||
      initial === 'github' ||
      initial === 'deployments' ||
      initial === 'timeline' ||
      initial === 'connections' ||
      initial === 'settings'
    ) {
      return initial;
    }
    return 'pulse';
  });
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    level: 'info' | 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = transport.subscribe((msg) => {
      switch (msg.type) {
        case 'snapshot:update':
          setSnapshot(msg.payload);
          break;
        case 'preferences:update':
          setPreferences(msg.payload);
          if (!msg.payload.onboardingCompleted) {
            setOnboardingOpen(true);
          }
          break;
        case 'theme:ide_changed':
          setIdeTheme(msg.payload.ideTheme);
          break;
        case 'navigation:open_screen':
          setActiveScreen(msg.payload.screen);
          if (msg.payload.entityId) {
            setSelectedIncidentId(msg.payload.entityId);
          }
          break;
        case 'notification:info':
          setToast(msg.payload);
          break;
      }
    });
    transport.send({ type: 'webview:ready' });
    return unsubscribe;
  }, [transport]);

  const resolvedTheme: 'light' | 'dark' =
    preferences.theme === 'follow-ide' ? ideTheme : preferences.theme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.classList.toggle('kr-reduced-motion', preferences.reducedMotion);
    document.documentElement.classList.toggle('kr-high-contrast', preferences.highContrast);
  }, [resolvedTheme, preferences.reducedMotion, preferences.highContrast]);

  const activeIncidentCount =
    snapshot?.incidents.filter((i) => i.state !== 'recovered' && i.state !== 'cancelled').length ?? 0;

  const connectedCount =
    snapshot?.connections.filter((c) => c.status === 'connected').length ?? 0;

  const isLiveMode = snapshot?.provenance === 'live';

  const activeNav =
    NAV_ITEMS.find((item) => item.id === activeScreen) ?? {
      id: 'pulse' as ScreenId,
      label: 'Project Pulse',
      icon: 'sensors',
      group: 'primary' as const,
    };
  const activeIncident =
    snapshot?.incidents.find((i) => i.id === selectedIncidentId) ?? snapshot?.incidents[0] ?? null;

  const savePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
    transport.send({ type: 'preferences:save', payload: patch });
  };

  const toggleThemeQuick = () => {
    const next = resolvedTheme === 'light' ? 'dark' : 'light';
    savePreferences({ theme: next });
  };

  const handleTransition = (incidentId: string, targetState: IncidentState, note?: string) => {
    transport.send({
      type: 'incident:transition',
      payload: { incidentId, targetState, note },
    });
  };

  const renderRailButton = (item: NavItem) => {
    const active = activeScreen === item.id;
    return (
      <button
        key={item.id}
        type="button"
        className="kr-rail-btn"
        aria-label={item.label}
        title={item.label}
        aria-current={active ? 'page' : undefined}
        onClick={() => setActiveScreen(item.id)}
      >
        <MaterialIcon name={item.icon} size={20} filled={active} />
        {item.id === 'incidents' && activeIncidentCount > 0 && (
          <span className="kr-rail-badge kr-rail-badge-danger" aria-hidden="true">
            {activeIncidentCount}
          </span>
        )}
        {item.id === 'connections' && connectedCount > 0 && (
          <span className="kr-rail-badge kr-rail-badge-neutral" aria-hidden="true">
            {connectedCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <MotionConfig reducedMotion={preferences.reducedMotion ? 'always' : 'user'}>
      <div className="kr-shell" data-theme={resolvedTheme}>
        <aside className="kr-rail" aria-label="Primary navigation">
          <button
            type="button"
            className="kr-rail-brand"
            aria-label="KiroRelay Home"
            title="KiroRelay — Project Pulse"
            onClick={() => setActiveScreen('pulse')}
          >
            <KiroRelayLogo size={36} />
          </button>

          <div className="kr-rail-group">
            {NAV_ITEMS.filter((i) => i.group === 'primary').map(renderRailButton)}
          </div>

          <div className="kr-rail-divider" role="separator" />

          <div className="kr-rail-group">
            {NAV_ITEMS.filter((i) => i.group === 'secondary').map(renderRailButton)}
          </div>

          <div className="kr-rail-spacer" />

          <div className="kr-rail-group">
            {NAV_ITEMS.filter((i) => i.group === 'bottom').map(renderRailButton)}
          </div>
        </aside>

        <div className="kr-workspace">
          <header className="kr-topbar">
            <div className="kr-topbar-left">
              <div className="kr-breadcrumb">
                <span className="kr-breadcrumb-root">KiroRelay</span>
                <span className="kr-breadcrumb-sep" aria-hidden="true">/</span>
                {activeScreen === 'incidents' && activeIncident ? (
                  <>
                    <StatusBadge tone="error" className="kr-mono">
                      {activeIncident.id}
                    </StatusBadge>
                    {snapshot && (
                      <span className="kr-breadcrumb-page kr-mono kr-hide-narrow">
                        {snapshot.repository.fullName} · {snapshot.localStatus.branch} ·{' '}
                        {isLiveMode ? 'Live' : 'Demo'}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="kr-breadcrumb-page">{activeNav.label}</span>
                )}
              </div>

              <nav className="kr-topbar-links" aria-label="Workspace sections">
                {NAV_ITEMS.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`kr-topbar-link ${
                      activeScreen === item.id ? 'kr-topbar-link-active' : ''
                    }`.trim()}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveScreen(item.id);
                    }}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="kr-topbar-actions">
              <span
                className={`kr-status-pill ${
                  isLiveMode ? 'kr-status-pill-live' : 'kr-status-pill-demo'
                }`}
              >
                <span className="kr-status-dot" aria-hidden="true" />
                <span>{isLiveMode ? 'Live · Kiro IDE' : 'Demo Mode'}</span>
              </span>

              <Button
                variant="secondary"
                size="icon"
                onClick={toggleThemeQuick}
                aria-label={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} theme`}
                title={`Theme: ${resolvedTheme === 'light' ? 'KiroRelay Slate Light' : 'KiroRelay Slate Dark'}`}
              >
                <MaterialIcon name={resolvedTheme === 'light' ? 'dark_mode' : 'light_mode'} size={18} />
              </Button>

              <Button
                variant="secondary"
                size="icon"
                onClick={() => transport.send({ type: 'workspace:refresh' })}
                aria-label="Refresh workspace"
                title="Refresh workspace"
              >
                <MaterialIcon name="refresh" size={18} />
              </Button>

              <Button
                variant="secondary"
                size="icon"
                onClick={() => setOnboardingOpen(true)}
                aria-label="Open onboarding guide"
                title="About KiroRelay & Demo"
              >
                <MaterialIcon name="help" size={18} />
              </Button>
            </div>
          </header>

          <nav className="kr-compact-nav" aria-label="Compact navigation">
            {NAV_ITEMS.map((item) => (
              <Button
                key={item.id}
                variant={activeScreen === item.id ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setActiveScreen(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </nav>

          <main className="kr-main">
            {toast && (
              <ToastBanner
                level={toast.level}
                message={toast.message}
                onDismiss={() => setToast(null)}
              />
            )}

            {!snapshot ? (
              <LoadingState label="Loading KiroRelay workspace..." />
            ) : (
              <>
                {activeScreen === 'pulse' && (
                  <ProjectPulseScreen
                    snapshot={snapshot}
                    onNavigate={(screen, incidentId) => {
                      if (incidentId) setSelectedIncidentId(incidentId);
                      setActiveScreen(screen);
                    }}
                    onRefresh={() => transport.send({ type: 'workspace:refresh' })}
                  />
                )}
                {activeScreen === 'incidents' && (
                  <IncidentRecoveryScreen
                    snapshot={snapshot}
                    selectedIncidentId={selectedIncidentId}
                    onSelectIncident={setSelectedIncidentId}
                    onTransition={handleTransition}
                    onApproveFix={(incidentId) =>
                      transport.send({
                        type: 'incident:approve_fix',
                        payload: { incidentId },
                      })
                    }
                    onRecordWorkingTreeFix={(incidentId) =>
                      transport.send({
                        type: 'incident:record_working_tree_fix',
                        payload: { incidentId },
                      })
                    }
                    onRunAuthorizedTest={(incidentId, scriptName) =>
                      transport.send({
                        type: 'incident:run_authorized_test',
                        payload: { incidentId, scriptName },
                      })
                    }
                    onRecordRecoveryCommit={(incidentId) =>
                      transport.send({
                        type: 'incident:record_recovery_commit',
                        payload: { incidentId },
                      })
                    }
                    onVerifyLiveRecovery={(incidentId) =>
                      transport.send({
                        type: 'incident:verify_live_recovery',
                        payload: { incidentId },
                      })
                    }
                    onExportContext={(incidentId, format) =>
                      transport.send({
                        type: 'incident:export_context',
                        payload: { incidentId, format },
                      })
                    }
                    onOpenKiroInvestigation={(incidentId) =>
                      transport.send({
                        type: 'kiro:open_investigation',
                        payload: { incidentId },
                      })
                    }
                    onResetDemo={() => transport.send({ type: 'demo:reset' })}
                  />
                )}
                {activeScreen === 'github' && (
                  <GitHubHubScreen
                    snapshot={snapshot}
                    onOpenExternal={(url) =>
                      transport.send({ type: 'external:open_url', payload: { url } })
                    }
                  />
                )}
                {activeScreen === 'deployments' && (
                  <DeploymentCenterScreen
                    snapshot={snapshot}
                    onOpenExternal={(url) =>
                      transport.send({ type: 'external:open_url', payload: { url } })
                    }
                    onOpenIncidents={(deploymentId) => {
                      const matched = snapshot.incidents.find(
                        (i) => i.failedDeploymentId === deploymentId
                      );
                      if (matched) setSelectedIncidentId(matched.id);
                      setActiveScreen('incidents');
                    }}
                    onSelectProject={(projectId) =>
                      transport.send({ type: 'vercel:select_project', payload: { projectId } })
                    }
                  />
                )}
                {activeScreen === 'timeline' && <TimelineScreen snapshot={snapshot} />}
                {activeScreen === 'connections' && (
                  <ConnectionsScreen
                    snapshot={snapshot}
                    transportMode={transport.mode}
                    onConnect={(provider) =>
                      transport.send({ type: 'provider:connect', payload: { provider } })
                    }
                    onDisconnect={(provider) =>
                      transport.send({ type: 'provider:disconnect', payload: { provider } })
                    }
                    onTestConnection={(provider) =>
                      transport.send({ type: 'provider:test_connection', payload: { provider } })
                    }
                  />
                )}
                {activeScreen === 'settings' && (
                  <SettingsScreen
                    preferences={preferences}
                    transportMode={transport.mode}
                    onSavePreferences={savePreferences}
                    onResetDemo={() => transport.send({ type: 'demo:reset' })}
                    onOpenOnboarding={() => setOnboardingOpen(true)}
                  />
                )}
              </>
            )}
          </main>
        </div>

        <OnboardingDialog
          open={onboardingOpen}
          onStartDemo={() => {
            savePreferences({ onboardingCompleted: true });
            setOnboardingOpen(false);
          }}
          onClose={() => {
            savePreferences({ onboardingCompleted: true });
            setOnboardingOpen(false);
          }}
        />
      </div>
    </MotionConfig>
  );
}
