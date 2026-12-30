import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

dotenv.config({ path: '.env.local' });
dotenv.config();

/**
 * Migrations need a session or direct connection. Supabase's transaction pooler
 * (port 6543) blocks Prisma's migration engine, so fall back to the session-mode
 * port (5432) on the same host when DIRECT_URL is not set.
 */
function migrationDatabaseUrl(): string | undefined {
  const direct = process.env['DIRECT_URL']?.trim();
  if (direct) return direct;
  const raw = process.env['DATABASE_URL']?.trim();
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.hostname.endsWith('.pooler.supabase.com') && url.port === '6543') {
      url.port = '5432';
      url.searchParams.delete('pgbouncer');
      return url.toString();
    }
  } catch {
    // Not a URL; pass it through unchanged.
  }
  return raw;
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: migrationDatabaseUrl(),
  },
});
