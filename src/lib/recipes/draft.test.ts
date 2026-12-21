import { expect, test } from 'vitest';
import { emptyDraft, validateDraft, type IngredientForm } from './draft.ts';

const measuredSalt: IngredientForm = { name: 'Salt', kind: 'measured', amount: '½', unit: 'tsp' };

test.each(['½', '1/2', '1 1/2', '1½', '1.25', '1,25'])(
  'keeps the measured amount %s as entered', (amount) => {
    const result = validateDraft({ ...emptyDraft, ingredients: [{ ...measuredSalt, amount }] });
    expect(result).toMatchObject({ ok: true, draft: { ingredients: [{ amount, unit: 'tsp' }] } });
  }
);

test('accepts counts, qualitative quantities, and incomplete draft entries', () => {
  const ingredients = [
    { name: 'Eggs', kind: 'count', amount: '2', unit: '' },
    { name: 'Pepper', kind: 'qualitative', amount: 'to taste', unit: '' },
    { name: 'Stock', kind: 'measured', amount: '', unit: '' }
  ];
  expect(validateDraft({ ...emptyDraft, ingredients })).toMatchObject({
    ok: true,
    draft: { ingredients: ingredients.map(({ unit: _unit, ...ingredient }) => ({ ...ingredient, unit: null })) }
  });
  expect(validateDraft(emptyDraft)).toMatchObject({ ok: true });
});

test.each(['2/0', '0', '-1', 'a dash', '1e3'])('rejects %s as a measured amount', (amount) => {
  expect(validateDraft({ ...emptyDraft, ingredients: [{ ...measuredSalt, amount }] }).ok).toBe(false);
});

test('rejects a unit outside the common list and invalid cooking times', () => {
  expect(validateDraft({ ...emptyDraft, ingredients: [{ ...measuredSalt, unit: 'bucket' }] }).ok).toBe(false);
  expect(validateDraft({ ...emptyDraft, cookMinutes: '-1' }).ok).toBe(false);
  expect(validateDraft({ ...emptyDraft, prepMinutes: '1.5' }).ok).toBe(false);
  expect(validateDraft({ ...emptyDraft, prepMinutes: '0' })).toMatchObject({ ok: true, draft: { prepMinutes: 0 } });
});
