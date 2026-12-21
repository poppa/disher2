import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const mvpMigrationCount = 4;
const fixtureOwner = 'legacy-recipe-owner';
const fixtureCategory = '80000000-0000-0000-0000-000000000001';
export const legacyRecipe = {
  id: '80000000-0000-0000-0000-000000000002',
  title: 'Archived ärtsoppa'
};

export async function seedLegacyRecipe(databaseUrl: string, fixtureDirectory: string) {
  const migrationsFolder = join(fixtureDirectory, 'mvp-migrations');
  await mkdir(join(migrationsFolder, 'meta'), { recursive: true });
  const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8'));
  journal.entries = journal.entries.slice(0, mvpMigrationCount);
  await writeFile(join(migrationsFolder, 'meta', '_journal.json'), JSON.stringify(journal));
  for (const { tag } of journal.entries) {
    const file = `${tag}.sql`;
    await copyFile(join('drizzle', file), join(migrationsFolder, file));
  }

  const db = drizzle(databaseUrl);
  try {
    await migrate(db, { migrationsFolder });
    await db.$client.query('insert into "user" (id, name, email) values ($1, $2, $3)', [
      fixtureOwner, 'Legacy recipe owner', 'legacy-recipe-owner@example.test'
    ]);
    await db.$client.query('insert into category (id, name) values ($1, $2)', [fixtureCategory, 'Archived recipes']);
    await db.$client.query(
      "insert into recipe (id, owner_id, category_id, state, title, description, yield_text) values ($1, $2, $3, 'published', $4, '', '')",
      [legacyRecipe.id, fixtureOwner, fixtureCategory, legacyRecipe.title]
    );
    await db.$client.query(
      `insert into recipe_ingredient (recipe_id, position, name, quantity_kind, amount, unit) values
        ($1, 0, 'Peas', 'measured', '4', 'dl'), ($1, 1, 'Salt', 'qualitative', 'to taste', null)`, [legacyRecipe.id]
    );
    await db.$client.query(
      'insert into recipe_step (recipe_id, position, instruction) values ($1, 0, $2)', [legacyRecipe.id, 'Simmer the peas.']
    );
  } finally {
    await db.$client.end();
  }
}
