import { isUuid } from '#lib/uuid.ts';

export const recipeStates = { draft: 'draft', published: 'published' } as const;
export type RecipeState = (typeof recipeStates)[keyof typeof recipeStates];
export const recipeEditorIntents = { publish: 'publish', unpublish: 'unpublish', deleteDraft: 'delete-draft' } as const;
export const initialRecipeRevision = 1;
export const invalidCategoryMessage = 'Choose an existing category from the list.';
export const quantityKinds = ['measured', 'count', 'qualitative'] as const;
export const measurementUnits = ['g', 'kg', 'ml', 'dl', 'l', 'tsp', 'tbsp'] as const;

export type QuantityKind = (typeof quantityKinds)[number];
export type MeasurementUnit = (typeof measurementUnits)[number];

export const quantityLabels: Record<QuantityKind, string> = {
  measured: 'Measured',
  count: 'Count',
  qualitative: 'Qualitative'
};

export type IngredientForm = { name: string; kind: string; amount: string; unit: string };

export type RecipeForm = {
  title: string;
  categoryId: string;
  description: string;
  yield: string;
  prepMinutes: string;
  cookMinutes: string;
  ingredients: IngredientForm[];
  steps: string[];
};

export type RecipeDetails = Omit<RecipeForm, 'categoryId' | 'prepMinutes' | 'cookMinutes' | 'ingredients'> & {
  categoryId: string | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  ingredients: { name: string; kind: QuantityKind; amount: string; unit: MeasurementUnit | null }[];
};

export const emptyRecipeForm: RecipeForm = {
  title: '', categoryId: '', description: '', yield: '', prepMinutes: '', cookMinutes: '', ingredients: [], steps: []
};

function text(value: FormDataEntryValue | null | undefined) {
  return typeof value === 'string' ? value : '';
}

export function readRecipeForm(form: FormData): RecipeForm {
  const kinds = form.getAll('ingredientKind');
  const amounts = form.getAll('ingredientAmount');
  const units = form.getAll('ingredientUnit');

  return {
    title: text(form.get('title')),
    categoryId: text(form.get('categoryId')),
    description: text(form.get('description')),
    yield: text(form.get('yield')),
    prepMinutes: text(form.get('prepMinutes')),
    cookMinutes: text(form.get('cookMinutes')),
    ingredients: form.getAll('ingredientName').map((name, index) => ({
      name: text(name), kind: text(kinds[index]), amount: text(amounts[index]), unit: text(units[index])
    })),
    steps: form.getAll('step').map(text)
  };
}

const decimalAmount = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
const fractionalAmount = /^(?:(\d+)\s+)?(\d+)\s*[\/⁄]\s*(\d+)$/;
const vulgarFractionAmount = /^\d*\s*[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]$/;
const nonZeroDigit = /[1-9]/;
const maxStoredMinutes = 2_147_483_647;

function positiveAmount(amount: string) {
  if (decimalAmount.test(amount)) return nonZeroDigit.test(amount);

  const fraction = fractionalAmount.exec(amount);
  if (fraction) {
    const [, whole = '', numerator, denominator] = fraction;
    return nonZeroDigit.test(whole + numerator) && nonZeroDigit.test(denominator);
  }

  return vulgarFractionAmount.test(amount);
}

function minutes(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const amount = Number(trimmed);
  return /^\d+$/.test(trimmed) && amount <= maxStoredMinutes ? amount : NaN;
}

function isQuantityKind(kind: string): kind is QuantityKind {
  return quantityKinds.some((option) => option === kind);
}

function isMeasurementUnit(unit: string): unit is MeasurementUnit {
  return measurementUnits.some((option) => option === unit);
}

export type RecipeValidation = { ok: true; recipe: RecipeDetails } | { ok: false; message: string };

export function validateDraft(values: RecipeForm): RecipeValidation {
  const categoryId = values.categoryId || null;
  if (categoryId && !isUuid(categoryId)) return { ok: false, message: invalidCategoryMessage };

  const prepMinutes = minutes(values.prepMinutes);
  const cookMinutes = minutes(values.cookMinutes);
  if (Number.isNaN(prepMinutes) || Number.isNaN(cookMinutes)) {
    return { ok: false, message: 'Enter prep and cook times as whole minutes or leave them blank.' };
  }

  const ingredients: RecipeDetails['ingredients'] = [];
  for (const [index, entry] of values.ingredients.entries()) {
    const label = `Ingredient ${index + 1}`;
    const { kind } = entry;
    const amount = entry.amount.trim();
    const enteredUnit = kind === 'measured' ? entry.unit : '';
    const unit = isMeasurementUnit(enteredUnit) ? enteredUnit : null;

    if (!isQuantityKind(kind)) return { ok: false, message: `${label} needs a quantity type.` };
    if (kind !== 'qualitative' && amount && !positiveAmount(amount)) {
      return { ok: false, message: `${label} needs a positive amount, such as 2, 1.5, or 1/2.` };
    }
    if (enteredUnit && !unit) return { ok: false, message: `${label} needs a unit from the list.` };

    ingredients.push({ name: entry.name.trim(), kind, amount, unit });
  }

  return {
    ok: true,
    recipe: {
      title: values.title.trim(),
      categoryId,
      description: values.description.trim(),
      yield: values.yield.trim(),
      prepMinutes,
      cookMinutes,
      ingredients,
      steps: values.steps.map((step) => step.trim())
    }
  };
}
