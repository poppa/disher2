import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client, escapeIdentifier } from 'pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('Set DATABASE_URL before running the browser tests.');

const testUrl = new URL(databaseUrl);
const name = `disher_e2e_${randomUUID().replaceAll('-', '')}`;
const identifier = escapeIdentifier(name);
testUrl.pathname = `/${name}`;

const client = new Client({ connectionString: databaseUrl });
await client.connect();
try {
  await client.query(`CREATE DATABASE ${identifier}`);
  let imagesDirectory: string | undefined;
  try {
    imagesDirectory = await mkdtemp(join(tmpdir(), 'disher-e2e-images-'));
    const env = {
      ...process.env, DATABASE_URL: testUrl.href, DISHER_E2E_DATABASE_URL: testUrl.href,
      RECIPE_IMAGE_DIR: imagesDirectory
    };
    for (const args of [['run', 'db:migrate'], ['exec', '--', 'playwright', 'test', ...process.argv.slice(2)]]) {
      const result = spawnSync('npm', args, { env, stdio: 'inherit' });
      if (result.error) throw result.error;
      if (result.status !== 0) {
        process.exitCode = result.status ?? 1;
        break;
      }
    }
  } finally {
    try {
      await client.query(`DROP DATABASE ${identifier} WITH (FORCE)`);
    } finally {
      if (imagesDirectory) await rm(imagesDirectory, { recursive: true, force: true });
    }
  }
} finally {
  await client.end();
}
