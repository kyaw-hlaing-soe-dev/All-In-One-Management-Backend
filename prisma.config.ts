import { migrationUrl } from './src/config/database.config.js';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig } from 'prisma/config';

const files =
  process.env.APP_ENV === 'test'
    ? ['.env.test.local']
    : ['production', 'staging'].includes(
          process.env.APP_ENV ?? process.env.NODE_ENV ?? '',
        )
      ? []
      : ['.env.local', '.env'];
for (const name of files) {
  const file = new URL(name, import.meta.url);
  if (existsSync(file)) loadEnvFile(file);
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node --import tsx prisma/seed.ts' },
  datasource: { url: migrationUrl() },
});
