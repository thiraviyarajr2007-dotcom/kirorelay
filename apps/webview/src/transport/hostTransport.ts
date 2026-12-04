import type {
  HostToWebviewMessage,
  UserPreferences,
  WebviewToHostMessage,
  WorkspaceSnapshot,
} from '@kirorelay/contracts';
import {
  approveProposedFix,
  buildRecoveryContextExport,
  formatRecoveryContextMarkdown,
} from '@kirorelay/core';
import { applyDemoIncidentTransition, createDemoSnapshot } from '@kirorelay/demo-data';

export interface HostTransport {
  readonly mode: 'vscode' | 'browser_mock';
  subscribe(listener: (msg: HostToWebviewMessage) => void): () => void;
  send(msg: WebviewToHostMessage): void;
}

interface VsCodeApi {
  postMessage(message: unknown): void;
}

declare global {
  interface Window {
    acquireVsCodeApi?: () => VsCodeApi;
    __KIRORELAY_INITIAL_SCREEN__?: string;
  }
}

const PREFS_STORAGE_KEY = 'kirorelay.preferences.v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  workspaceName: 'billing-edge (Demo Workspace)',
  refreshIntervalSec: 60,
  notificationsEnabled: true,
  demoModeEnabled: true,
  onboardingCompleted: false,
  reducedMotion: false,
  highContrast: false,
};

function loadBrowserPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      theme:
        parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'follow-ide'
          ? parsed.theme
          : DEFAULT_PREFERENCES.theme,
      refreshIntervalSec:
        typeof parsed.refreshIntervalSec === 'number'
          ? parsed.refreshIntervalSec
          : DEFAULT_PREFERENCES.refreshIntervalSec,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : DEFAULT_PREFERENCES.notificationsEnabled,
      demoModeEnabled:
        typeof parsed.demoModeEnabled === 'boolean'
          ? parsed.demoModeEnabled
          : DEFAULT_PREFERENCES.demoModeEnabled,
      onboardingCompleted:
        typeof parsed.onboardingCompleted === 'boolean'
          ? parsed.onboardingCompleted
          : DEFAULT_PREFERENCES.onboardingCompleted,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : DEFAULT_PREFERENCES.reducedMotion,
      highContrast:
        typeof parsed.highContrast === 'boolean'
          ? parsed.highContrast
          : DEFAULT_PREFERENCES.highContrast,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function saveBrowserPreferences(prefs: UserPreferences): void {
  try {
    // Only non-sensitive UI preferences are stored; API tokens are never placed here.
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

async function copyTextConfirmed(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

class VsCodeHostTransport implements HostTransport {
  readonly mode = 'vscode' as const;
  private api: VsCodeApi;
  private listeners = new Set<(msg: HostToWebviewMessage) => void>();

  constructor(api: VsCodeApi) {
    this.api = api;
    window.addEventListener('message', (event: MessageEvent<HostToWebviewMessage>) => {
      if (event.data && typeof event.data.type === 'string') {
        for (const l of this.listeners) {
          l(event.data);
        }
      }
    });
  }

  subscribe(listener: (msg: HostToWebviewMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  send(msg: WebviewToHostMessage): void {
    this.api.postMessage(msg);
  }
}

class BrowserMockTransport implements HostTransport {
  readonly mode = 'browser_mock' as const;
  private listeners = new Set<(msg: HostToWebviewMessage) => void>();
  private snapshot: WorkspaceSnapshot = createDemoSnapshot();
  private prefs: UserPreferences = loadBrowserPreferences();

  subscribe(listener: (msg: HostToWebviewMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(msg: HostToWebviewMessage): void {
    for (const l of this.listeners) {
      l(msg);
    }
  }

  send(msg: WebviewToHostMessage): void {
    switch (msg.type) {
      case 'webview:ready': {
        this.emit({ type: 'preferences:update', payload: this.prefs });
        this.emit({ type: 'snapshot:update', payload: this.snapshot });
        break;
      }
      case 'workspace:refresh': {
        this.snapshot = {
          ...this.snapshot,
          lastRefreshedAt: new Date().toISOString(),
        };
        this.emit({ type: 'snapshot:update', payload: this.snapshot });
        this.emit({
          type: 'notification:info',
          payload: { level: 'info', message: 'Demo workspace snapshot refreshed.' },
        });
        break;
      }
      case 'demo:reset': {
        this.snapshot = createDemoSnapshot();
        this.emit({ type: 'snapshot:update', payload: this.snapshot });
        this.emit({
          type: 'notification:info',
          payload: { level: 'success', message: 'Demo scenario reset to initial incident state.' },
        });
        break;
      }
      case 'preferences:save': {
        this.prefs = { ...this.prefs, ...msg.payload };
        saveBrowserPreferences(this.prefs);
        this.emit({ type: 'preferences:update', payload: this.prefs });
        break;
      }
      case 'provider:connect':
      case 'provider:disconnect':
      case 'provider:test_connection':
      case 'vercel:select_project': {
        this.emit({
          type: 'notification:info',
          payload: {
            level: 'warning',
            message:
              'Live private repository and Vercel monitoring requires the installed Kiro/VS Code extension (SecretStorage). Browser preview runs in Demo Mode.',
          },
        });
        break;
      }
      case 'kiro:open_investigation': {
        const inc = this.snapshot.incidents.find((i) => i.id === msg.payload.incidentId);
        if (!inc) break;
        const prompt = [
          `Investigate KiroRelay incident ${inc.id} (${inc.provenance} mode).`,
          `Use KiroRelay MCP tools kirorelay_get_active_incident and kirorelay_get_build_logs for ${inc.failedDeploymentId}.`,
        ].join(' ');
        void copyTextConfirmed(prompt).then((copied) => {
          this.emit({
            type: 'notification:info',
            payload: {
              level: copied ? 'info' : 'warning',
              message: copied
                ? 'Kiro MCP investigation prompt copied to clipboard.'
                : 'Clipboard write unavailable in this browser context.',
            },
          });
        });
        break;
      }
      case 'incident:approve_fix': {
        this.snapshot = {
          ...this.snapshot,
          incidents: this.snapshot.incidents.map((inc) => {
            if (inc.id !== msg.payload.incidentId) return inc;
            const res = approveProposedFix(inc);
            return res.ok && res.incident ? res.incident : inc;
          }),
        };
        this.emit({ type: 'snapshot:update', payload: this.snapshot });
        this.emit({
          type: 'notification:info',
          payload: { level: 'success', message: 'Proposed fix approved by developer (Demo Mode).' },
        });
        break;
      }
      case 'incident:transition': {
        const outcome = applyDemoIncidentTransition(
          this.snapshot,
          msg.payload.incidentId,
          msg.payload.targetState,
          msg.payload.note
        );
        if (!outcome.ok || !outcome.snapshot) {
          this.emit({
            type: 'notification:info',
            payload: { level: 'error', message: outcome.error ?? 'Invalid incident state transition.' },
          });
          break;
        }
        this.snapshot = outcome.snapshot;
        this.emit({ type: 'snapshot:update', payload: this.snapshot });
        break;
      }
      case 'incident:export_context': {
        const inc = this.snapshot.incidents.find((i) => i.id === msg.payload.incidentId);
        if (!inc) break;
        const dep = this.snapshot.deployments.find((d) => d.id === inc.failedDeploymentId);
        const commit = this.snapshot.commits.find((c) => c.sha === inc.correlatedCommitSha);
        const ctx = buildRecoveryContextExport(inc, dep, commit);
        const text =
          msg.payload.format === 'json'
            ? JSON.stringify(ctx, null, 2)
            : formatRecoveryContextMarkdown(ctx);
        void copyTextConfirmed(text).then((copied) => {
          this.emit({
            type: 'notification:info',
            payload: {
              level: copied ? 'success' : 'warning',
              message: copied
                ? `Recovery context (${msg.payload.format.toUpperCase()}) copied to clipboard.`
                : 'Clipboard write was blocked or unavailable.',
            },
          });
        });
        break;
      }
      case 'external:open_url': {
        if (/^https:\/\//i.test(msg.payload.url)) {
          window.open(msg.payload.url, '_blank', 'noopener,noreferrer');
        }
        break;
      }
    }
  }
}

let cachedVsCodeApi: VsCodeApi | null = null;
let cachedTransport: HostTransport | null = null;

export function createHostTransport(): HostTransport {
  if (cachedTransport) {
    return cachedTransport;
  }
  if (typeof window !== 'undefined' && typeof window.acquireVsCodeApi === 'function') {
    if (!cachedVsCodeApi) {
      cachedVsCodeApi = window.acquireVsCodeApi();
    }
    cachedTransport = new VsCodeHostTransport(cachedVsCodeApi);
    return cachedTransport;
  }
  cachedTransport = new BrowserMockTransport();
  return cachedTransport;
}
