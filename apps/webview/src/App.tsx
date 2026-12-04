import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  GitBranch,
  HelpCircle,
  Moon,
  Plug,
  Rocket,
  Settings,
  ShieldAlert,
  Sun,
} from 'lucide-react';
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

const NAV_ITEMS: Array<{
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'pulse', label: 'Project Pulse', icon: Activity },
  { id: 'incidents', label: 'Incident Recovery', icon: ShieldAlert },
  { id: 'github', label: 'GitHub Hub', icon: GitBranch },
  { id: 'deployments', label: 'Deployments', icon: Rocket },
  { id: 'timeline', label: 'Activity Timeline', icon: Clock },
  { id: 'connections', label: 'MCP Connections', icon: Plug },
  { id: 'settings', label: 'Settings', icon: Settings },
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

  const isLiveMode = snapshot?.provenance === 'live';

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

  return (
    <MotionConfig reducedMotion={preferences.reducedMotion ? 'always' : 'user'}>
      <div className="kr-shell" data-theme={resolvedTheme}>
        <header className="kr-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <KiroRelayLogo size={22} />
            <span style={{ fontWeight: 650, letterSpacing: '-0.02em', fontSize: '0.98rem' }}>
              KiroRelay
            </span>
            <StatusBadge tone={isLiveMode ? 'success' : 'demo'}>
              {isLiveMode ? 'Live Mode' : 'Demo Mode'}
            </StatusBadge>
            {snapshot && (
              <span className="kr-caption kr-mono kr-hide-narrow">
                {snapshot.repository.fullName} ({snapshot.localStatus.branch})
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleThemeQuick}
              aria-label={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} theme`}
              title={`Theme: ${resolvedTheme === 'light' ? 'Arctic Blue' : 'Midnight Blue'}`}
            >
              {resolvedTheme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOnboardingOpen(true)}
              aria-label="Open onboarding guide"
              title="About KiroRelay & Demo"
            >
              <HelpCircle size={16} />
            </Button>
          </div>
        </header>

        <nav className="kr-compact-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeScreen === item.id;
            return (
              <Button
                key={item.id}
                variant={active ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setActiveScreen(item.id)}
              >
                {item.label}
              </Button>
            );
          })}
        </nav>

        <div className="kr-body-layout">
          <aside className="kr-sidebar" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="kr-nav-item"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveScreen(item.id)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Icon size={16} aria-hidden />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'incidents' && activeIncidentCount > 0 && (
                    <StatusBadge tone="error">{activeIncidentCount}</StatusBadge>
                  )}
                </button>
              );
            })}
          </aside>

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
