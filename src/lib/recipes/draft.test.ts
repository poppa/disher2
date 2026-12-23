import { expect, test } from 'vitest'
import { emptyRecipeForm, validateDraft, type IngredientForm } from './draft.ts'

const measuredSalt: IngredientForm = {
  name: 'Salt',
  kind: 'measured',
  amount: '½',
  unit: 'tsp',
}

test.each(['½', '1/2', '1 1/2', '1½', '1.25', '1,25'])(
  'keeps the measured amount %s as entered',
  (amount) => {
    const result = validateDraft({
      ...emptyRecipeForm,
      ingredients: [{ ...measuredSalt, amount }],
    })
    expect(result).toMatchObject({
      ok: true,
      recipe: { ingredients: [{ amount, unit: 'tsp' }] },
    })
  },
)

test('accepts counts, qualitative quantities, and incomplete draft entries', () => {
  const ingredients = [
    { name: 'Eggs', kind: 'count', amount: '2', unit: '' },
    { name: 'Pepper', kind: 'qualitative', amount: 'to taste', unit: '' },
    { name: 'Stock', kind: 'measured', amount: '', unit: '' },
  ]
  expect(validateDraft({ ...emptyRecipeForm, ingredients })).toMatchObject({
    ok: true,
    recipe: {
      ingredients: ingredients.map((ingredient) => ({
        ...ingredient,
        unit: null,
      })),
    },
  })
  expect(validateDraft(emptyRecipeForm)).toMatchObject({ ok: true })
})

test.each(['2/0', '0', '-1', 'a dash', '1e3'])(
  'rejects %s as a measured amount',
  (amount) => {
    expect(
      validateDraft({
        ...emptyRecipeForm,
        ingredients: [{ ...measuredSalt, amount }],
      }).ok,
    ).toBe(false)
  },
)

test('rejects a unit outside the common list and invalid cooking times', () => {
  expect(
    validateDraft({
      ...emptyRecipeForm,
      ingredients: [{ ...measuredSalt, unit: 'bucket' }],
    }).ok,
  ).toBe(false)
  expect(validateDraft({ ...emptyRecipeForm, cookMinutes: '-1' }).ok).toBe(
    false,
  )
  expect(validateDraft({ ...emptyRecipeForm, prepMinutes: '1.5' }).ok).toBe(
    false,
  )
  expect(validateDraft({ ...emptyRecipeForm, prepMinutes: '0' })).toMatchObject(
    { ok: true, recipe: { prepMinutes: 0 } },
  )
})

test('draft ingredients can refer only to a group in the same recipe form', () => {
  const grouped = { ...emptyRecipeForm, ingredientGroups: ['Filling'] }
  expect(
    validateDraft({
      ...grouped,
      ingredients: [{ ...measuredSalt, groupPosition: '1' }],
    }),
  ).toEqual({
    ok: false,
    section: { ingredientIndex: 0 },
    message: 'This ingredient needs an existing ingredient group.',
  })
  expect(
    validateDraft({
      ...grouped,
      ingredients: [{ ...measuredSalt, groupPosition: '0' }],
    }),
  ).toMatchObject({
    ok: true,
    recipe: { ingredients: [{ groupPosition: 0 }] },
  })
})
