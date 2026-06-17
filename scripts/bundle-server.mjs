import { build } from 'esbuild';
import { rm } from 'node:fs/promises';
import { fileURLToPath, URL } from 'node:url';

const root = new URL('../', import.meta.url);
const outdir = fileURLToPath(new URL('apps/mcp-server/bundle/', root));
await rm(outdir, { recursive: true, force: true });

await build({
  entryPoints: [fileURLToPath(new URL('apps/mcp-server/src/cli.ts', root))],
  outdir,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  packages: 'bundle',
  external: [
    '@modelcontextprotocol/sdk/*',
    '@opentelemetry/api',
    'express',
    'zod',
    'zod/*'
  ],
  logLevel: 'info'
});
