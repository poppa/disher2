import { isUuid } from '#lib/uuid.ts'
import { maxRecipeTagLength, recipeTags, type RecipeTag } from './tags.ts'

export const recipeStates = { draft: 'draft', published: 'published' } as const
export type RecipeState = (typeof recipeStates)[keyof typeof recipeStates]
export const recipeEditorIntents = {
  publish: 'publish',
  unpublish: 'unpublish',
  deleteDraft: 'delete-draft',
} as const
export const initialRecipeRevision = 1
export const invalidCategoryMessage =
  'Choose an existing category from the list.'
export const quantityKinds = ['measured', 'count', 'qualitative'] as const
export const measurementUnits = [
  'g',
  'kg',
  'ml',
  'dl',
  'l',
  'tsp',
  'tbsp',
] as const

export type QuantityKind = (typeof quantityKinds)[number]
export type MeasurementUnit = (typeof measurementUnits)[number]

export const quantityLabels: Record<QuantityKind, string> = {
  measured: 'Measured',
  count: 'Count',
  qualitative: 'Qualitative',
}

export type IngredientForm = {
  name: string
  kind: string
  amount: string
  unit: string
  groupPosition?: string
  annotation?: string
}

export type RecipeForm = {
  title: string
  customSlug?: string
  categoryId: string
  description: string
  yield: string
  prepMinutes: string
  cookMinutes: string
  tags?: string[]
  ingredientGroups?: string[]
  ingredients: IngredientForm[]
  steps: string[]
}

export type RecipeDetails = Omit<
  RecipeForm,
  | 'customSlug'
  | 'categoryId'
  | 'prepMinutes'
  | 'cookMinutes'
  | 'ingredients'
  | 'ingredientGroups'
  | 'tags'
> & {
  categoryId: string | null
  prepMinutes: number | null
  cookMinutes: number | null
  tags: RecipeTag[]
  ingredientGroups: string[]
  ingredients: {
    name: string
    kind: QuantityKind
    amount: string
    unit: MeasurementUnit | null
    groupPosition: number | null
    annotation: string
  }[]
}

export const emptyRecipeForm: RecipeForm = {
  title: '',
  categoryId: '',
  description: '',
  yield: '',
  prepMinutes: '',
  cookMinutes: '',
  ingredients: [],
  steps: [],
}

// Focus the next item when removing a row, or the preceding one at the end.
export function neighborAfterRemoval<T>(
  items: readonly T[],
  index: number,
): T | undefined {
  return items[index + 1] ?? items[index - 1]
}

function text(value: FormDataEntryValue | null | undefined) {
  return typeof value === 'string' ? value : ''
}

export function readRecipeForm(form: FormData): RecipeForm {
  const kinds = form.getAll('ingredientKind')
  const amounts = form.getAll('ingredientAmount')
  const units = form.getAll('ingredientUnit')
  const groupPositions = form.getAll('ingredientGroup')
  const annotations = form.getAll('ingredientAnnotation')

  return {
    title: text(form.get('title')),
    customSlug: form.has('customSlug')
      ? text(form.get('customSlug'))
      : undefined,
    categoryId: text(form.get('categoryId')),
    description: text(form.get('description')),
    yield: text(form.get('yield')),
    prepMinutes: text(form.get('prepMinutes')),
    cookMinutes: text(form.get('cookMinutes')),
    tags: form.getAll('tag').map(text),
    ingredientGroups: form.getAll('ingredientGroupName').map(text),
    ingredients: form.getAll('ingredientName').map((name, index) => ({
      name: text(name),
      kind: text(kinds[index]),
      amount: text(amounts[index]),
      unit: text(units[index]),
      groupPosition: text(groupPositions[index]),
      annotation: text(annotations[index]),
    })),
    steps: form.getAll('step').map(text),
  }
}

const decimalAmount = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/
const fractionalAmount = /^(?:(\d+)\s+)?(\d+)\s*[/⁄]\s*(\d+)$/
const vulgarFractionAmount = /^\d*\s*[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]$/
const nonZeroDigit = /[1-9]/
const maxStoredMinutes = 2_147_483_647

function positiveAmount(amount: string) {
  if (decimalAmount.test(amount)) return nonZeroDigit.test(amount)

  const fraction = fractionalAmount.exec(amount)
  if (fraction) {
    const [, whole = '', numerator, denominator] = fraction
    return (
      nonZeroDigit.test(whole + numerator) && nonZeroDigit.test(denominator)
    )
  }

  return vulgarFractionAmount.test(amount)
}

function minutes(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return null
  const amount = Number(trimmed)
  return /^\d+$/.test(trimmed) && amount <= maxStoredMinutes ? amount : NaN
}

function isQuantityKind(kind: string): kind is QuantityKind {
  return quantityKinds.some((option) => option === kind)
}

function isMeasurementUnit(unit: string): unit is MeasurementUnit {
  return measurementUnits.some((option) => option === unit)
}

export type RecipeSection =
  'details' | 'tags' | 'ingredients' | 'steps' | { ingredientIndex: number }
export type RecipeIssue = { message: string; section?: RecipeSection }
export type RecipeValidation =
  { ok: true; recipe: RecipeDetails } | ({ ok: false } & Required<RecipeIssue>)

export function validateDraft(values: RecipeForm): RecipeValidation {
  const categoryId = values.categoryId || null
  if (categoryId && !isUuid(categoryId))
    return { ok: false, section: 'details', message: invalidCategoryMessage }

  const tags = recipeTags(values.tags ?? [])
  if (tags.some(({ name }) => name.length > maxRecipeTagLength)) {
    return {
      ok: false,
      section: 'tags',
      message: `Enter tag names with at most ${maxRecipeTagLength} characters.`,
    }
  }

  const prepMinutes = minutes(values.prepMinutes)
  const cookMinutes = minutes(values.cookMinutes)
  if (Number.isNaN(prepMinutes) || Number.isNaN(cookMinutes)) {
    return {
      ok: false,
      section: 'details',
      message:
        'Enter prep and cook times as whole minutes or leave them blank.',
    }
  }

  const ingredients: RecipeDetails['ingredients'] = []
  const ingredientGroups = (values.ingredientGroups ?? []).map((name) =>
    name.trim(),
  )
  for (const [index, entry] of values.ingredients.entries()) {
    const section = { ingredientIndex: index }
    const { kind } = entry
    const amount = entry.amount.trim()
    const enteredUnit = kind === 'measured' ? entry.unit : ''
    const unit = isMeasurementUnit(enteredUnit) ? enteredUnit : null
    const groupPosition = entry.groupPosition
      ? Number(entry.groupPosition)
      : null

    if (!isQuantityKind(kind))
      return {
        ok: false,
        section,
        message: 'This ingredient needs a quantity type.',
      }
    if (kind !== 'qualitative' && amount && !positiveAmount(amount)) {
      return {
        ok: false,
        section,
        message:
          'This ingredient needs a positive amount, such as 2, 1.5, or 1/2.',
      }
    }
    if (enteredUnit && !unit)
      return {
        ok: false,
        section,
        message: 'This ingredient needs a unit from the list.',
      }
    if (
      groupPosition !== null &&
      (!/^\d+$/.test(entry.groupPosition ?? '') ||
        groupPosition >= ingredientGroups.length)
    ) {
      return {
        ok: false,
        section,
        message: 'This ingredient needs an existing ingredient group.',
      }
    }

    ingredients.push({
      name: entry.name.trim(),
      kind,
      amount,
      unit,
      groupPosition,
      annotation: entry.annotation?.replaceAll('\0', '').trim() ?? '',
    })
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
      tags,
      ingredientGroups,
      ingredients,
      steps: values.steps.map((step) => step.trim()),
    },
  }
}
