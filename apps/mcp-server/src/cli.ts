#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { AecError, asAecError } from '@open-aec/shared-types';
import { ServerConfigSchema, loadConfig, validateTransportSecurity } from './config.js';
import { runDoctor } from './doctor.js';
import { createRuntime } from './runtime.js';
import { runStdio, startHttp } from './transports.js';

async function main(): Promise<void> {
  const [command = 'serve', argument] = process.argv.slice(2);
  if (command === '--version' || command === '-v') {
    process.stdout.write('0.1.0\n');
    return;
  }
  if (command === '--help' || command === '-h' || command === 'help') {
    process.stdout.write('OpenAEC MCP\n\nCommands:\n  serve (default)\n  doctor\n  configure\n  list-adapters\n  validate-config [path]\n');
    return;
  }
  if (command === 'validate-config') {
    if (argument === undefined) throw new AecError({ code: 'INVALID_REQUEST', message: 'validate-config requires a JSON file path.', recoverable: true, suggestedAction: 'Pass the path to an OpenAEC MCP configuration file.' });
    const parsed = ServerConfigSchema.parse(JSON.parse(await readFile(argument, 'utf8')) as unknown);
    validateTransportSecurity(parsed);
    process.stdout.write('Configuration is valid.\n');
    return;
  }

  const config = await loadConfig();
  const runtime = createRuntime(config);
  if (command === 'configure') {
    process.stdout.write(`${JSON.stringify({ transport: 'stdio', host: '127.0.0.1', port: 3000, mode: 'inspect', allowRemoteBind: false, limits: config.limits }, null, 2)}\n`);
    return;
  }
  if (command === 'list-adapters') {
    process.stdout.write(`${JSON.stringify(await runtime.adapter.listApplications(), null, 2)}\n`);
    return;
  }
  if (command === 'doctor') {
    const checks = await runDoctor(config, runtime);
    process.stdout.write(`${JSON.stringify({ checks }, null, 2)}\n`);
    if (checks.some((check) => check.status === 'fail')) process.exitCode = 1;
    return;
  }
  if (command !== 'serve') throw new AecError({ code: 'INVALID_REQUEST', message: `Unknown command: ${command}`, recoverable: true, suggestedAction: 'Run open-aec-mcp --help.' });

  if (config.transport === 'stdio') {
    await runStdio(runtime);
  } else {
    const httpServer = await startHttp(runtime);
    const shutdown = () => httpServer.close(() => process.exit(0));
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
    process.stderr.write(`${JSON.stringify({ level: 'info', message: 'OpenAEC MCP Streamable HTTP ready', host: config.host, port: config.port })}\n`);
  }
}

main().catch((error: unknown) => {
  const aecError = asAecError(error);
  process.stderr.write(`${JSON.stringify(aecError.details)}\n`);
  process.exitCode = 1;
});
