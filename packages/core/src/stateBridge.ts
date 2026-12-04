import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  WorkspaceSnapshotSchema,
  type WorkspaceSnapshot,
} from '@kirorelay/contracts';
import { computeSha256Hex, redactSensitiveText } from './redaction.js';

export interface BridgeRegistryEntry {
  workspaceRoot: string;
  stateFilePath: string;
  repositoryFullName: string;
  projectId: string;
  provenance: 'demo' | 'live';
  updatedAt: string;
}

export interface BridgeRegistry {
  schemaVersion: '1.0.0';
  workspaces: Record<string, BridgeRegistryEntry>;
}

export function normalizeWorkspacePath(inputPath: string): string {
  const resolved = path.resolve(inputPath);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

export function getDefaultBridgeDir(): string {
  return process.env.KIRORELAY_BRIDGE_DIR || path.join(os.homedir(), '.kirorelay');
}

export function getRegistryFilePath(bridgeDir: string = getDefaultBridgeDir()): string {
  return path.join(bridgeDir, 'registry.json');
}

export function getWorkspaceStateFilePath(
  baseStorageDir: string,
  workspaceRoot: string
): string {
  const hash = computeSha256Hex(normalizeWorkspacePath(workspaceRoot)).slice(0, 16);
  return path.join(baseStorageDir, 'workspaces', hash, 'kirorelay-state.json');
}

function writeFileAtomicRestricted(targetPath: string, content: string): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, content, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, targetPath);
  if (process.platform !== 'win32') {
    try {
      fs.chmodSync(targetPath, 0o600);
    } catch {
      // Ignore chmod failures on filesystems without POSIX permissions
    }
  }
}

export function persistWorkspaceStateBridge(params: {
  baseStorageDir: string;
  workspaceRoot: string;
  snapshot: WorkspaceSnapshot;
  knownSecrets?: readonly string[];
  bridgeDir?: string;
}): string {
  const { baseStorageDir, workspaceRoot, snapshot, knownSecrets = [], bridgeDir } = params;
  const stateFilePath = getWorkspaceStateFilePath(baseStorageDir, workspaceRoot);
  const redactedJson = redactSensitiveText(JSON.stringify(snapshot, null, 2), knownSecrets);
  writeFileAtomicRestricted(stateFilePath, redactedJson);

  const registryPath = getRegistryFilePath(bridgeDir);
  let registry: BridgeRegistry = { schemaVersion: '1.0.0', workspaces: {} };
  if (fs.existsSync(registryPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(registryPath, 'utf8')) as Partial<BridgeRegistry>;
      if (existing.schemaVersion === '1.0.0' && existing.workspaces) {
        registry = { schemaVersion: '1.0.0', workspaces: { ...existing.workspaces } };
      }
    } catch {
      // Reset corrupt registry cleanly
    }
  }

  const key = normalizeWorkspacePath(workspaceRoot);
  registry.workspaces[key] = {
    workspaceRoot: path.resolve(workspaceRoot),
    stateFilePath,
    repositoryFullName: snapshot.repository.fullName,
    projectId: snapshot.vercelProject.id,
    provenance: snapshot.provenance,
    updatedAt: new Date().toISOString(),
  };

  writeFileAtomicRestricted(registryPath, JSON.stringify(registry, null, 2));
  return stateFilePath;
}

export interface LoadedBridgeState {
  ok: boolean;
  snapshot?: WorkspaceSnapshot;
  stateFilePath?: string;
  error?: string;
}

export function loadVerifiedBridgeSnapshot(options: {
  explicitStateFile?: string;
  workspaceRoot?: string;
  bridgeDir?: string;
  maxAgeMs?: number;
} = {}): LoadedBridgeState {
  const maxAgeMs = options.maxAgeMs ?? 24 * 60 * 60 * 1000;
  let stateFilePath = options.explicitStateFile ?? process.env.KIRORELAY_STATE_FILE;
  const workspaceRoot =
    options.workspaceRoot ?? process.env.KIRORELAY_WORKSPACE_ROOT ?? process.cwd();

  if (!stateFilePath) {
    const registryPath = getRegistryFilePath(options.bridgeDir);
    if (!fs.existsSync(registryPath)) {
      return {
        ok: false,
        error: `KiroRelay extension state registry not found at "${registryPath}". Open the workspace in Kiro with the KiroRelay extension active.`,
      };
    }
    try {
      const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8')) as BridgeRegistry;
      const normTarget = normalizeWorkspacePath(workspaceRoot);
      const exact = registry.workspaces?.[normTarget];
      if (exact) {
        stateFilePath = exact.stateFilePath;
      } else {
        // Match nearest ancestor workspace root
        const match = Object.entries(registry.workspaces ?? {}).find(([key]) =>
          normTarget.startsWith(key + path.sep)
        );
        if (match) {
          stateFilePath = match[1].stateFilePath;
        }
      }
    } catch (err) {
      return {
        ok: false,
        error: `Failed to read KiroRelay bridge registry: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  if (!stateFilePath || !fs.existsSync(stateFilePath)) {
    return {
      ok: false,
      error: `No KiroRelay state snapshot found for workspace "${workspaceRoot}".`,
    };
  }

  try {
    const parsedJson = JSON.parse(fs.readFileSync(stateFilePath, 'utf8')) as unknown;
    const validated = WorkspaceSnapshotSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        stateFilePath,
        error: `Invalid KiroRelay snapshot schema: ${validated.error.issues[0]?.message ?? 'validation failed'}.`,
      };
    }

    const snapshot = validated.data as unknown as WorkspaceSnapshot;
    const ageMs = Date.now() - Date.parse(snapshot.lastRefreshedAt);
    if (snapshot.provenance === 'live' && ageMs > maxAgeMs) {
      return {
        ok: false,
        stateFilePath,
        error: `Live state snapshot is stale (${Math.round(ageMs / 60000)}m old). Refresh KiroRelay in the IDE.`,
      };
    }

    // Cross-workspace isolation guard
    if (
      snapshot.provenance === 'live' &&
      snapshot.localStatus.workspaceRoot &&
      options.workspaceRoot
    ) {
      const snapRoot = normalizeWorkspacePath(snapshot.localStatus.workspaceRoot);
      const reqRoot = normalizeWorkspacePath(options.workspaceRoot);
      if (reqRoot !== snapRoot && !reqRoot.startsWith(snapRoot + path.sep)) {
        return {
          ok: false,
          stateFilePath,
          error: `Cross-workspace isolation guard: snapshot belongs to "${snapshot.localStatus.workspaceRoot}", not "${options.workspaceRoot}".`,
        };
      }
    }

    return { ok: true, snapshot, stateFilePath };
  } catch (err) {
    return {
      ok: false,
      stateFilePath,
      error: `Failed to load KiroRelay snapshot: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
