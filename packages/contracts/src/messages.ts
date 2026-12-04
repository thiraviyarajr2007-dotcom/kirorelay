import { z } from 'zod';
import type {
  IncidentState,
  ScreenId,
  UserPreferences,
  WorkspaceSnapshot,
} from './domain.js';

export type HostThemeKind = 'light' | 'dark';

export const IncidentStateSchema = z.enum([
  'detected',
  'evidence_collecting',
  'ready_for_investigation',
  'investigating',
  'fix_proposed',
  'awaiting_approval',
  'testing',
  'awaiting_deployment',
  'verifying',
  'recovered',
  'unresolved',
  'failed',
  'cancelled',
]);

export const PreferencePatchSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'follow-ide']).optional(),
    workspaceName: z.string().min(1).max(200).optional(),
    refreshIntervalSec: z.number().int().min(15).max(3600).optional(),
    notificationsEnabled: z.boolean().optional(),
    demoModeEnabled: z.boolean().optional(),
    onboardingCompleted: z.boolean().optional(),
    reducedMotion: z.boolean().optional(),
    highContrast: z.boolean().optional(),
    selectedVercelProjectId: z.string().min(1).max(120).optional(),
    vercelTeamId: z.string().max(120).optional(),
    healthCheckUrl: z
      .string()
      .url()
      .refine((u) => /^https:\/\//i.test(u), 'Only HTTPS health check URLs are allowed')
      .optional(),
  })
  .strict();

export const ProviderKindSchema = z.enum(['github', 'vercel']);

export const WebviewToHostMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('webview:ready') }).strict(),
  z.object({ type: z.literal('workspace:refresh') }).strict(),
  z.object({ type: z.literal('demo:reset') }).strict(),
  z.object({ type: z.literal('preferences:save'), payload: PreferencePatchSchema }).strict(),
  z
    .object({
      type: z.literal('incident:transition'),
      payload: z
        .object({
          incidentId: z.string().min(1).max(120),
          targetState: IncidentStateSchema,
          note: z.string().max(500).optional(),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('incident:approve_fix'),
      payload: z.object({ incidentId: z.string().min(1).max(120) }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('incident:export_context'),
      payload: z
        .object({
          incidentId: z.string().min(1).max(120),
          format: z.enum(['json', 'markdown']),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('external:open_url'),
      payload: z
        .object({
          url: z
            .string()
            .url()
            .refine((u) => /^https:\/\//i.test(u), 'Only HTTPS URLs are permitted'),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('provider:connect'),
      payload: z.object({ provider: ProviderKindSchema }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('provider:disconnect'),
      payload: z.object({ provider: ProviderKindSchema }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('provider:test_connection'),
      payload: z.object({ provider: ProviderKindSchema }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('vercel:select_project'),
      payload: z.object({ projectId: z.string().min(1).max(120) }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('kiro:open_investigation'),
      payload: z.object({ incidentId: z.string().min(1).max(120) }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('incident:record_working_tree_fix'),
      payload: z
        .object({
          incidentId: z.string().min(1).max(120),
          title: z.string().min(3).max(200).optional(),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('incident:run_authorized_test'),
      payload: z
        .object({
          incidentId: z.string().min(1).max(120),
          scriptName: z.enum(['test', 'typecheck', 'build']).default('test'),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('incident:record_recovery_commit'),
      payload: z.object({ incidentId: z.string().min(1).max(120) }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('incident:verify_live_recovery'),
      payload: z.object({ incidentId: z.string().min(1).max(120) }).strict(),
    })
    .strict(),
]);

export type WebviewToHostMessage = z.infer<typeof WebviewToHostMessageSchema>;

export type HostToWebviewMessage =
  | {
      type: 'snapshot:update';
      payload: WorkspaceSnapshot;
    }
  | {
      type: 'preferences:update';
      payload: UserPreferences;
    }
  | {
      type: 'theme:ide_changed';
      payload: { ideTheme: HostThemeKind };
    }
  | {
      type: 'navigation:open_screen';
      payload: { screen: ScreenId; entityId?: string };
    }
  | {
      type: 'notification:info';
      payload: { level: 'info' | 'success' | 'warning' | 'error'; message: string };
    };

export function isValidWebviewMessage(value: unknown): value is WebviewToHostMessage {
  return WebviewToHostMessageSchema.safeParse(value).success;
}

export type { IncidentState };
