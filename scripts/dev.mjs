import console from "node:console";
import process from "node:process";
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { parseArgs, parseEnv } from 'node:util';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';

const { values } = parseArgs({ options: {
  host: { type: 'string', default: '0.0.0.0' },
  port: { type: 'string', default: '3000' },
  strictPort: { type: 'boolean' },
} });

if (!existsSync('dist/server/index.js')) {
  const built = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' });
  if (built.status !== 0) process.exit(built.status ?? 1);
}

const localVars = existsSync('.dev.vars') ? parseEnv(await readFile('.dev.vars', 'utf8')) : {};
const mf = new Miniflare(convertV4MiniflareOptions({
  modules: true,
  scriptPath: 'dist/server/index.js',
  host: values.host,
  port: Number(values.port),
  compatibilityDate: '2026-12-01',
  d1Databases: { DB: '00000000-0000-4000-8000-000000000000' },
  resourcePersistencePath: '.wrangler/state/v3',
  enableDevRegistry: false,
  cf: false,
  bindings: localVars,
}));

process.once('SIGTERM', () => void mf.dispose());
process.once('SIGINT', () => void mf.dispose());
const db = await mf.getD1Database('DB');
await db.prepare(`CREATE TABLE IF NOT EXISTS d1_migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`).run();
const done = await db.prepare('SELECT name FROM d1_migrations').all();
const applied = new Set(done.results.map(row => row.name));
for (const name of (await readdir('drizzle')).filter(name => name.endsWith('.sql')).sort()) {
  if (applied.has(name)) continue;
  const sql = await readFile(`drizzle/${name}`, 'utf8');
  const steps = sql.split('--> statement-breakpoint').filter(step => step.trim());
  await db.batch([
    ...steps.map(step => db.prepare(step)),
    db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').bind(name),
  ]);
}
console.log(`Underlist ready at ${(await mf.ready).href}`);
