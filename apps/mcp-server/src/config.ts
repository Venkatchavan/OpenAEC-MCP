import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { OperatingModeSchema, AecError } from '@open-aec/shared-types';
import { z } from 'zod';

export const ServerConfigSchema = z.object({
  transport: z.enum(['stdio', 'http']).default('stdio'),
  host: z.string().default('127.0.0.1'),
  port: z.number().int().min(1024).max(65535).default(3000),
  mode: OperatingModeSchema.default('inspect'),
  httpToken: z.string().min(32).optional(),
  allowRemoteBind: z.boolean().default(false),
  auditFile: z.string().optional(),
  limits: z.object({
    maxObjectsPerWrite: z.number().int().positive().default(100),
    maxObjectsPerDelete: z.number().int().nonnegative().default(0),
    maxQueryResults: z.number().int().positive().max(10_000).default(500),
    maxOperationDurationMs: z.number().int().min(100).default(30_000)
  }).default({ maxObjectsPerWrite: 100, maxObjectsPerDelete: 0, maxQueryResults: 500, maxOperationDurationMs: 30_000 })
});
export type ServerConfig = z.infer<typeof ServerConfigSchema>;

const loopbackHosts = new Set(['127.0.0.1', '::1', 'localhost']);

export async function loadConfig(filePath = process.env['OPENAEC_CONFIG']): Promise<ServerConfig> {
  let fileConfig: unknown = {};
  if (filePath !== undefined && filePath !== '') {
    const absolute = resolve(filePath);
    try {
      fileConfig = JSON.parse(await readFile(absolute, 'utf8')) as unknown;
    } catch {
      throw new AecError({ code: 'INVALID_REQUEST', message: 'Configuration file could not be read or parsed.', recoverable: true, suggestedAction: 'Run open-aec-mcp validate-config with a valid JSON file.' });
    }
  }

  const base = typeof fileConfig === 'object' && fileConfig !== null ? fileConfig as Record<string, unknown> : {};
  const parsed = ServerConfigSchema.parse({
    ...base,
    ...(process.env['OPENAEC_TRANSPORT'] === undefined ? {} : { transport: process.env['OPENAEC_TRANSPORT'] }),
    ...(process.env['OPENAEC_HOST'] === undefined ? {} : { host: process.env['OPENAEC_HOST'] }),
    ...(process.env['OPENAEC_PORT'] === undefined ? {} : { port: Number(process.env['OPENAEC_PORT']) }),
    ...(process.env['OPENAEC_MODE'] === undefined ? {} : { mode: process.env['OPENAEC_MODE'] }),
    ...(process.env['OPENAEC_HTTP_TOKEN'] === undefined ? {} : { httpToken: process.env['OPENAEC_HTTP_TOKEN'] })
  });
  validateTransportSecurity(parsed);
  return parsed;
}

export function validateTransportSecurity(config: ServerConfig): void {
  if (!loopbackHosts.has(config.host) && !config.allowRemoteBind) {
    throw new AecError({ code: 'PERMISSION_DENIED', message: 'Public or non-loopback binding is disabled by default.', suggestedAction: 'Use 127.0.0.1, ::1, or localhost. For a secured remote deployment, explicitly set allowRemoteBind after configuring a trusted gateway.' });
  }
  if (config.transport === 'http' && config.httpToken === undefined) {
    throw new AecError({ code: 'PERMISSION_DENIED', message: 'Streamable HTTP requires a bearer token of at least 32 characters.', recoverable: true, suggestedAction: 'Set OPENAEC_HTTP_TOKEN to a securely generated random value.' });
  }
}
