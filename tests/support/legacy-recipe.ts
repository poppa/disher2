import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

const mvpMigrationCount = 4
const slugMigrationCount = 5
const fixtureOwner = 'legacy-recipe-owner'
const fixtureCategory = '80000000-0000-0000-0000-000000000001'
export const legacyRecipe = {
  id: '80000000-0000-0000-0000-000000000002',
  title: 'Archived ärtsoppa',
}
export const unpublishedBroth = {
  id: '80000000-0000-0000-0000-000000000003',
  title: 'Archived broth',
}
export const neverPublishedStew = {
  id: '80000000-0000-0000-0000-000000000004',
  title: 'Archived stew',
}
export const unpublishedBarley = {
  id: '80000000-0000-0000-0000-000000000005',
  title: 'Archived barley',
}

export async function seedLegacyRecipe(
  databaseUrl: string,
  fixtureDirectory: string,
) {
  const migrationsFolder = join(fixtureDirectory, 'mvp-migrations')
  await mkdir(join(migrationsFolder, 'meta'), { recursive: true })
  const journal = JSON.parse(
    await readFile('drizzle/meta/_journal.json', 'utf8'),
  )
  for (const { tag } of journal.entries.slice(0, slugMigrationCount)) {
    const file = `${tag}.sql`
    await copyFile(join('drizzle', file), join(migrationsFolder, file))
  }

  const db = drizzle(databaseUrl)
  async function migrateThrough(count: number) {
    const subset = { ...journal, entries: journal.entries.slice(0, count) }
    await writeFile(
      join(migrationsFolder, 'meta', '_journal.json'),
      JSON.stringify(subset),
    )
    await migrate(db, { migrationsFolder })
  }
  try {
    await migrateThrough(mvpMigrationCount)
    await db.$client.query(
      'insert into "user" (id, name, email) values ($1, $2, $3)',
      [fixtureOwner, 'Legacy recipe owner', 'legacy-recipe-owner@example.test'],
    )
    await db.$client.query('insert into category (id, name) values ($1, $2)', [
      fixtureCategory,
      'Archived recipes',
    ])
    for (const item of [
      legacyRecipe,
      unpublishedBroth,
      unpublishedBarley,
      neverPublishedStew,
    ]) {
      await db.$client.query(
        `insert into recipe (id, owner_id, category_id, state, title, description, yield_text, updated_at)
          values ($1, $2, $3, $4, $5, '', '', $6)`,
        [
          item.id,
          fixtureOwner,
          fixtureCategory,
          item === neverPublishedStew ? 'draft' : 'published',
          item.title,
          item === legacyRecipe ? '2024-01-01' : '2023-01-01',
        ],
      )
      await db.$client.query(
        'insert into recipe_step (recipe_id, position, instruction) values ($1, 0, $2)',
        [item.id, 'Simmer the peas.'],
      )
      await db.$client.query(
        `insert into recipe_ingredient (recipe_id, position, name, quantity_kind, amount, unit)
          values ($1, 0, 'Peas', 'measured', '4', 'dl')`,
        [item.id],
      )
    }
    await db.$client.query(
      `insert into recipe_ingredient (recipe_id, position, name, quantity_kind, amount, unit) values
        ($1, 1, 'Salt', 'qualitative', 'to taste', null)`,
      [legacyRecipe.id],
    )
    await migrateThrough(slugMigrationCount)
    await db.$client.query(
      "update recipe set state = 'draft' where id in ($1, $2)",
      [unpublishedBroth.id, unpublishedBarley.id],
    )
    await db.$client.query(
      "update recipe set pending_slug = 'stew' where id = $1",
      [neverPublishedStew.id],
    )
  } finally {
    await db.$client.end()
  }
}
