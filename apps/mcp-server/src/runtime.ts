import { isAbsolute, relative, resolve } from 'node:path';
import type { AuditLogger } from '@open-aec/audit-logger';
import { MemoryAuditLogger, RotatingJsonAuditLogger } from '@open-aec/audit-logger';
import type { AecAdapter, Policy, ValidationReport } from '@open-aec/contracts';
import { PolicySchema } from '@open-aec/contracts';
import { SafetyEngine } from '@open-aec/safety-engine';
import { AecError } from '@open-aec/shared-types';
import { FakeAdapter } from '@open-aec/test-fixtures';
import { ValidationEngine } from '@open-aec/validation';
import type { ServerConfig } from './config.js';

export interface OpenAecRuntime {
  adapter: AecAdapter;
  audit: AuditLogger;
  safety: SafetyEngine;
  validation: ValidationEngine;
  validationReports: Map<string, ValidationReport>;
  config: ServerConfig;
}

export function createRuntime(config: ServerConfig, overrides: Partial<Pick<OpenAecRuntime, 'adapter' | 'audit'>> = {}): OpenAecRuntime {
  const policy: Policy = PolicySchema.parse({
    mode: config.mode,
    ...config.limits,
    approvalTtlMs: 300_000,
    allowedAdapters: ['fake'],
    allowedToolGroups: ['aec.system', 'aec.document', 'aec.geometry', 'aec.transaction', 'aec.validation']
  });
  let fileAudit: AuditLogger | undefined;
  if (config.auditFile !== undefined) {
    const auditPath = resolve(process.cwd(), config.auditFile);
    const fromWorkspace = relative(process.cwd(), auditPath);
    if (fromWorkspace.startsWith('..') || isAbsolute(fromWorkspace)) {
      throw new AecError({ code: 'PATH_NOT_ALLOWED', message: 'Audit log path must remain inside the configured working directory.', suggestedAction: 'Choose a relative auditFile path within the OpenAEC MCP working directory.' });
    }
    fileAudit = new RotatingJsonAuditLogger(auditPath);
  }
  const audit = overrides.audit ?? fileAudit ?? new MemoryAuditLogger();
  return {
    adapter: overrides.adapter ?? new FakeAdapter(),
    audit,
    safety: new SafetyEngine(policy),
    validation: new ValidationEngine(),
    validationReports: new Map(),
    config
  };
}
