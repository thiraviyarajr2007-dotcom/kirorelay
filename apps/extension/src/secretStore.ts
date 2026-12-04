import type * as vscode from 'vscode';

export type ProviderSecretKey = 'kirorelay.github.token' | 'kirorelay.vercel.token';

/**
 * Wraps VS Code SecretStorage so real provider tokens in Phase 2
 * are never stored in browser localStorage, globalState, or workspace files.
 */
export class ExtensionSecretStore {
  constructor(private readonly secrets: vscode.SecretStorage) {}

  async getToken(key: ProviderSecretKey): Promise<string | undefined> {
    return this.secrets.get(key);
  }

  async setToken(key: ProviderSecretKey, value: string): Promise<void> {
    await this.secrets.store(key, value);
  }

  async deleteToken(key: ProviderSecretKey): Promise<void> {
    await this.secrets.delete(key);
  }
}
