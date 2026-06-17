import { describe, expect, it } from 'vitest';
import { toolsForCapabilities } from './index.js';

describe('capability-filtered tool catalog', () => {
  it('does not advertise tools whose verified capability is unavailable', () => {
    const names = toolsForCapabilities({ 'system.read': true, 'document.read': true, 'geometry.create.line': false, 'validation.read': true }).map((tool) => tool.name);
    expect(names).not.toContain('aec.geometry.create_line_plan');
    expect(names).toContain('aec.system.list_applications');
  });
});

