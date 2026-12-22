import { cp, readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const client = resolve('dist/client');
const shell = await readFile(join(client, 'index.html'), 'utf8');
const landing = await readFile('dist/landing.html', 'utf8');
const types = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
};
const embedded = {};
for (const path of await readdir(client, { recursive: true, withFileTypes: true })) {
  if (!path.isFile() || path.name === 'index.html') continue;
  const file = join(path.parentPath, path.name);
  const name = file.slice(client.length);
  const type = types[path.name.slice(path.name.lastIndexOf('.'))];
  if (!type) throw new Error(`Unexpected asset type for ${name}`);
  embedded[name] = { type, bytes: (await readFile(file)).toString('base64') };
}

await mkdir('dist/server', { recursive: true });
await build({
  entryPoints: ['server/index.ts'],
  outfile: 'dist/server/index.js',
  platform: 'browser',
  target: 'es2022',
  format: 'esm',
  bundle: true,
  minify: true,
  legalComments: 'none',
  define: {
    UNDERLIST_SHELL: JSON.stringify(shell),
    UNDERLIST_LANDING: JSON.stringify(landing),
    UNDERLIST_ASSETS: JSON.stringify(embedded),
  },
});

// Sites consumes this manifest alongside dist/server/index.js.
try {
  const manifest = await readFile('.openai/hosting.json', 'utf8');
  await mkdir('dist/.openai', { recursive: true });
  await writeFile('dist/.openai/hosting.json', manifest);
  await cp('drizzle', 'dist/drizzle', { recursive: true });
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
