import { createServer } from 'node:net';
import type { ServerConfig } from './config.js';
import type { OpenAecRuntime } from './runtime.js';

export interface DoctorCheck { name: string; status: 'pass' | 'warn' | 'fail'; detail: string }

async function portAvailable(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.listen(port, host, () => server.close(() => resolve(true)));
  });
}

export async function runDoctor(config: ServerConfig, runtime: OpenAecRuntime): Promise<DoctorCheck[]> {
  const major = Number(process.versions.node.split('.')[0]);
  const checks: DoctorCheck[] = [{ name: 'Node.js', status: major >= 22 ? 'pass' : 'fail', detail: `v${process.versions.node}; version 22 or newer is required` }];
  checks.push({ name: 'Configuration', status: 'pass', detail: `${config.transport} transport in ${config.mode} mode` });
  const applications = await runtime.adapter.listApplications();
  checks.push({ name: 'Installed adapters', status: applications.length > 0 ? 'pass' : 'fail', detail: applications.map((item) => item.adapter).join(', ') || 'none' });
  checks.push({ name: 'Bridge connectivity', status: applications.some((item) => item.status === 'ready') ? 'pass' : 'warn', detail: applications.map((item) => `${item.application}:${item.status}`).join(', ') });
  if (config.transport === 'http') {
    checks.push({ name: 'HTTP authentication', status: config.httpToken === undefined ? 'fail' : 'pass', detail: config.httpToken === undefined ? 'token missing' : 'token configured (value redacted)' });
    checks.push({ name: 'Port availability', status: await portAvailable(config.host, config.port) ? 'pass' : 'fail', detail: `${config.host}:${String(config.port)}` });
  } else {
    checks.push({ name: 'MCP transport', status: 'pass', detail: 'stdio is ready; protocol output is isolated from logs' });
  }
  checks.push({ name: 'APS configuration', status: 'warn', detail: 'APS adapter is outside Phase 1; no secrets were inspected or printed' });
  return checks;
}
