import { expect, test } from 'vitest'
import { emptyRecipeForm, recipeStates, type RecipeForm } from './draft.ts'
import { validatePublication, validateRecipeSave } from './publication.ts'

const ready: RecipeForm = {
  ...emptyRecipeForm,
  title: 'Tomato soup',
  categoryId: 'aa4a6ea2-acb4-4988-afd3-55a544d68575',
  ingredients: [{ name: 'Stock', kind: 'measured', amount: '1½', unit: 'dl' }],
  steps: ['Heat the stock.'],
}

test('a complete recipe can be published without optional details', () => {
  expect(validatePublication(ready)).toMatchObject({
    ok: true,
    recipe: {
      title: ready.title,
      categoryId: ready.categoryId,
      ingredients: ready.ingredients,
    },
  })
})

test.each([
  ['a title', 'details', { title: '  ' }, 'Enter a recipe title.'],
  [
    'an ingredient',
    'ingredients',
    { ingredients: [] },
    'Add at least one ingredient.',
  ],
  [
    'a preparation step',
    'steps',
    { steps: [] },
    'Add at least one preparation step.',
  ],
  [
    'a category',
    'details',
    { categoryId: '' },
    'Choose a category before publishing.',
  ],
] satisfies [string, string, Partial<RecipeForm>, string][])(
  'publication requires %s',
  (_requirement, section, details, message) => {
    expect(validatePublication({ ...ready, ...details })).toEqual({
      ok: false,
      section,
      message,
    })
  },
)

test('publication rejects an incomplete ingredient row or preparation step', () => {
  expect(
    validatePublication({
      ...ready,
      ingredients: [{ ...ready.ingredients[0], unit: '' }],
    }),
  ).toMatchObject({
    ok: false,
    message: expect.stringContaining('Measured quantities need a unit.'),
  })
  expect(
    validatePublication({ ...ready, steps: [...ready.steps, '  '] }),
  ).toEqual({
    ok: false,
    section: 'steps',
    message: 'Complete each preparation step.',
  })
})

test('a saved edit must keep a published recipe complete', () => {
  const removedCategory = { ...ready, categoryId: '' }
  expect(validateRecipeSave(removedCategory, recipeStates.draft).ok).toBe(true)
  expect(validateRecipeSave(removedCategory, recipeStates.published)).toEqual({
    ok: false,
    section: 'details',
    message: 'Choose a category before publishing.',
  })
  expect(
    validateRecipeSave(
      { ...ready, title: 'Pear soup' },
      recipeStates.published,
    ),
  ).toMatchObject({
    ok: true,
    recipe: { title: 'Pear soup' },
  })
})

test('publication requires a name for each populated group and allows empty groups', () => {
  const grouped = {
    ...ready,
    ingredientGroups: ['', ''],
    ingredients: [{ ...ready.ingredients[0], groupPosition: '0' }],
  }
  expect(validateRecipeSave(grouped, recipeStates.draft).ok).toBe(true)
  expect(validatePublication(grouped)).toEqual({
    ok: false,
    section: 'ingredients',
    message: 'Name each group that contains ingredients before publishing.',
  })
  expect(
    validatePublication({ ...grouped, ingredientGroups: ['Broth', ''] }).ok,
  ).toBe(true)
})
