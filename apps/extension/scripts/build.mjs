import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const extRoot = path.resolve(__dirname, '..');
const webviewDist = path.resolve(extRoot, '..', 'webview', 'dist');
const targetMediaWebview = path.resolve(extRoot, 'media', 'webview');
const mcpCliEntry = path.resolve(extRoot, '..', '..', 'packages', 'mcp-server', 'src', 'cli.ts');
const targetMediaMcp = path.resolve(extRoot, 'media', 'mcp', 'cli.mjs');

await esbuild.build({
  entryPoints: [path.resolve(extRoot, 'src', 'extension.ts')],
  bundle: true,
  outfile: path.resolve(extRoot, 'dist', 'extension.js'),
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  sourcemap: true,
});

if (fs.existsSync(mcpCliEntry)) {
  fs.mkdirSync(path.dirname(targetMediaMcp), { recursive: true });
  await esbuild.build({
    entryPoints: [mcpCliEntry],
    bundle: true,
    outfile: targetMediaMcp,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
  });
  console.log('Bundled MCP server into extension media/mcp/cli.mjs.');
}

if (fs.existsSync(webviewDist)) {
  fs.rmSync(targetMediaWebview, { recursive: true, force: true });
  fs.cpSync(webviewDist, targetMediaWebview, { recursive: true });
  console.log('Copied webview dist into extension media/webview.');
} else {
  console.warn('Warning: apps/webview/dist not found; run webview build first.');
}
