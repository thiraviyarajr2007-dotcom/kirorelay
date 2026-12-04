import * as vscode from 'vscode';
import { KiroRelayController } from './relayController.js';

export function activate(context: vscode.ExtensionContext): void {
  const controller = new KiroRelayController(context);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('kirorelay.sidebarView', controller),
    vscode.window.onDidChangeActiveColorTheme(() => controller.notifyThemeChanged()),
    vscode.commands.registerCommand('kirorelay.openOperations', () =>
      controller.openOperationsPanel('pulse')
    ),
    vscode.commands.registerCommand('kirorelay.showProjectPulse', () =>
      controller.openOperationsPanel('pulse')
    ),
    vscode.commands.registerCommand('kirorelay.refreshProject', () =>
      void controller.refreshProject()
    ),
    vscode.commands.registerCommand('kirorelay.openIncidents', () =>
      controller.openOperationsPanel('incidents')
    ),
    vscode.commands.registerCommand('kirorelay.openDeploymentCenter', () =>
      controller.openOperationsPanel('deployments')
    ),
    vscode.commands.registerCommand('kirorelay.manageConnections', () =>
      controller.openOperationsPanel('connections')
    ),
    vscode.commands.registerCommand('kirorelay.startDemo', () => {
      controller.resetDemo();
      controller.openOperationsPanel('incidents');
    }),
    vscode.commands.registerCommand('kirorelay.exportRecoveryContext', () =>
      controller.exportPrimaryRecoveryContext()
    ),
    vscode.commands.registerCommand('kirorelay.connectGitHub', () =>
      controller.connectProvider('github')
    ),
    vscode.commands.registerCommand('kirorelay.connectVercel', () =>
      controller.connectProvider('vercel')
    )
  );
}

export function deactivate(): void {
  // Subscriptions are disposed automatically by VS Code
}
