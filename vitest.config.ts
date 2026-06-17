import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@open-aec/audit-logger': fileURLToPath(new URL('./packages/audit-logger/src/index.ts', import.meta.url)),
      '@open-aec/contracts': fileURLToPath(new URL('./packages/contracts/src/index.ts', import.meta.url)),
      '@open-aec/coordinate-systems': fileURLToPath(new URL('./packages/coordinate-systems/src/index.ts', import.meta.url)),
      '@open-aec/geometry': fileURLToPath(new URL('./packages/geometry/src/index.ts', import.meta.url)),
      '@open-aec/safety-engine': fileURLToPath(new URL('./packages/safety-engine/src/index.ts', import.meta.url)),
      '@open-aec/shared-types': fileURLToPath(new URL('./packages/shared-types/src/index.ts', import.meta.url)),
      '@open-aec/test-fixtures': fileURLToPath(new URL('./packages/test-fixtures/src/index.ts', import.meta.url)),
      '@open-aec/tool-catalog': fileURLToPath(new URL('./packages/tool-catalog/src/index.ts', import.meta.url)),
      '@open-aec/units': fileURLToPath(new URL('./packages/units/src/index.ts', import.meta.url)),
      '@open-aec/validation': fileURLToPath(new URL('./packages/validation/src/index.ts', import.meta.url))
    }
  },
  test: {
    include: ['**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['packages/*/src/**/*.ts', 'apps/mcp-server/src/**/*.ts'],
      exclude: [
        'apps/mcp-server/src/index.ts',
        'apps/mcp-server/src/cli.ts',
        'apps/mcp-server/src/doctor.ts',
        'apps/mcp-server/src/transports.ts'
      ],
      thresholds: { lines: 75, functions: 75, statements: 75, branches: 65 }
    }
  }
});
