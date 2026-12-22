import { roles, roleValues } from '#lib/roles.ts'
import {
  initialRecipeRevision,
  measurementUnits,
  quantityKinds,
  recipeStates,
} from '#lib/recipes/draft.ts'
import {
  halfPointsPerRatingPoint,
  ratingMaximum,
  ratingMinimum,
} from '#lib/recipes/ratings.ts'
import {
  maximumPromotionPriority,
  minimumPromotionPriority,
} from '#lib/recipes/promotions.ts'
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

export const userRole = pgEnum('user_role', roleValues)

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  role: userRole('role').notNull().default(roles.user),
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_user_id_idx').on(table.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', {
      withTimezone: true,
    }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('account_user_id_idx').on(table.userId)],
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
)

export const category = pgTable(
  'category',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    parentId: uuid('parent_id'),
  },
  (table) => [
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'category_parent_id_fk',
    }).onDelete('restrict'),
    index('category_parent_id_idx').on(table.parentId),
    check('category_name_not_blank', sql`btrim(${table.name}) <> ''`),
    check(
      'category_parent_differs_from_self',
      sql`${table.parentId} <> ${table.id}`,
    ),
  ],
)

export const recipeState = pgEnum('recipe_state', [
  recipeStates.draft,
  recipeStates.published,
])
export const ingredientQuantityKind = pgEnum(
  'ingredient_quantity_kind',
  quantityKinds,
)
export const recipeCategoryForeignKey = 'recipe_category_id_fk'

export const recipe = pgTable(
  'recipe',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id'),
    slug: text('slug').unique(),
    pendingSlug: text('pending_slug'),
    state: recipeState('state').notNull().default(recipeStates.draft),
    firstPublishedAt: timestamp('first_published_at', { withTimezone: true }),
    promotionPriority: integer('promotion_priority'),
    title: text('title').notNull(),
    description: text('description').notNull(),
    yield: text('yield_text').notNull(),
    prepMinutes: integer('prep_minutes'),
    cookMinutes: integer('cook_minutes'),
    revision: integer('revision').notNull().default(initialRecipeRevision),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.categoryId],
      foreignColumns: [category.id],
      name: recipeCategoryForeignKey,
    }).onDelete('restrict'),
    index('recipe_category_id_idx').on(table.categoryId),
    index('recipe_owner_state_idx').on(table.ownerId, table.state),
    check(
      'published_recipe_needs_category',
      sql`${table.state} <> ${sql.raw(`'${recipeStates.published}'`)} or ${table.categoryId} is not null`,
    ),
    check(
      'published_recipe_needs_slug',
      sql`${table.state} <> ${sql.raw(`'${recipeStates.published}'`)} or ${table.slug} is not null`,
    ),
    check(
      'published_recipe_needs_first_publication',
      sql`${table.state} <> ${sql.raw(`'${recipeStates.published}'`)} or ${table.firstPublishedAt} is not null`,
    ),
    check(
      'promotion_requires_publication',
      sql`${table.promotionPriority} is null or ${table.state} = ${sql.raw(`'${recipeStates.published}'`)}`,
    ),
    check(
      'promotion_priority_in_range',
      sql`${table.promotionPriority} between
    ${sql.raw(String(minimumPromotionPriority))} and ${sql.raw(String(maximumPromotionPriority))}`,
    ),
    check('recipe_prep_minutes_nonnegative', sql`${table.prepMinutes} >= 0`),
    check('recipe_cook_minutes_nonnegative', sql`${table.cookMinutes} >= 0`),
  ],
)

export const recipeSlug = pgTable(
  'recipe_slug',
  {
    slug: text('slug').primaryKey(),
    recipeId: uuid('recipe_id').references(() => recipe.id, {
      onDelete: 'set null',
    }),
  },
  (table) => [index('recipe_slug_recipe_id_idx').on(table.recipeId)],
)

export const recipeImage = pgTable(
  'recipe_image',
  {
    id: uuid('id').primaryKey(),
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    altText: text('alt_text').notNull().default(''),
    isCover: boolean('is_cover').notNull().default(false),
  },
  (table) => [
    index('recipe_image_order_idx').on(table.recipeId, table.position),
    uniqueIndex('recipe_image_cover_idx')
      .on(table.recipeId)
      .where(sql`${table.isCover}`),
  ],
)

export const recipeIngredientGroup = pgTable(
  'recipe_ingredient_group',
  {
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    name: text('name').notNull(),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.position] })],
)

export const recipeIngredient = pgTable(
  'recipe_ingredient',
  {
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    groupPosition: integer('group_position'),
    name: text('name').notNull(),
    kind: ingredientQuantityKind('quantity_kind').notNull(),
    amount: text('amount').notNull(),
    annotation: text('annotation').notNull().default(''),
    unit: text('unit', { enum: measurementUnits }),
  },
  (table) => [
    primaryKey({ columns: [table.recipeId, table.position] }),
    foreignKey({
      columns: [table.recipeId, table.groupPosition],
      foreignColumns: [
        recipeIngredientGroup.recipeId,
        recipeIngredientGroup.position,
      ],
      name: 'recipe_ingredient_group_fk',
    }).onDelete('cascade'),
  ],
)

export const recipeStep = pgTable(
  'recipe_step',
  {
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    instruction: text('instruction').notNull(),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.position] })],
)

export const recipeTag = pgTable('recipe_tag', {
  key: text('key').primaryKey(),
  publishedName: text('published_name'),
})

export const recipeTagAssignment = pgTable(
  'recipe_tag_assignment',
  {
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
    tagKey: text('tag_key')
      .notNull()
      .references(() => recipeTag.key),
    name: text('name').notNull(),
    position: integer('position').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.recipeId, table.tagKey] }),
    index('recipe_tag_assignment_tag_key_idx').on(table.tagKey),
  ],
)

export const recipeFavorite = pgTable(
  'recipe_favorite',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.recipeId] }),
    index('recipe_favorite_recipe_id_idx').on(table.recipeId),
  ],
)

export const recipeRating = pgTable(
  'recipe_rating',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
    halfPoints: integer('half_points').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.recipeId] }),
    index('recipe_rating_recipe_id_idx').on(table.recipeId),
    check(
      'recipe_rating_half_points_in_range',
      sql`${table.halfPoints} between
    ${sql.raw(String(ratingMinimum * halfPointsPerRatingPoint))} and ${sql.raw(String(ratingMaximum * halfPointsPerRatingPoint))}`,
    ),
  ],
)
