import * as vscode from 'vscode';

export interface DetectedWorkspace {
  detected: boolean;
  name: string;
  fsPath: string | null;
}

export function detectActiveWorkspace(): DetectedWorkspace {
  const firstFolder = vscode.workspace.workspaceFolders?.[0];
  if (!firstFolder) {
    return {
      detected: false,
      name: 'No Workspace Open',
      fsPath: null,
    };
  }
  return {
    detected: true,
    name: firstFolder.name,
    fsPath: firstFolder.uri.fsPath,
  };
}
