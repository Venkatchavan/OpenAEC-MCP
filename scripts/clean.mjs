import { rm } from 'node:fs/promises';
import { glob } from 'node:fs/promises';

for await (const directory of glob(['apps/*/dist', 'apps/*/bundle', 'packages/*/dist', 'coverage'])) {
  await rm(directory, { recursive: true, force: true });
}
