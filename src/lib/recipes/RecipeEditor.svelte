<script lang="ts">
  import { untrack } from 'svelte'
  import {
    measurementUnits,
    quantityKinds,
    quantityLabels,
    readRecipeForm,
    recipeEditorIntents,
    recipeStates,
    type RecipeForm,
    type RecipeState,
  } from './draft.ts'
  import { maxRecipeSlugLength, recipeSlugSuggestion } from './slugs.ts'
  import RecipeTagEditor from './RecipeTagEditor.svelte'

  let {
    values,
    revision,
    stale,
    categories,
    recipeState,
    canManageRecipe,
    slug,
  }: {
    values: RecipeForm
    revision: number | null
    stale: boolean
    categories: { id: string; label: string }[]
    recipeState: RecipeState
    canManageRecipe: boolean
    slug: string | null
  } = $props()
  const isDraft = $derived(recipeState === recipeStates.draft)
  let editorForm: HTMLFormElement

  export function readValues() {
    return readRecipeForm(new FormData(editorForm))
  }

  let title = $state(untrack(() => values.title))
  let nextKey = 0
  let groups = $state(
    untrack(() =>
      (values.ingredientGroups ?? []).map((name) => ({ name, key: nextKey++ })),
    ),
  )
  let ingredients = $state(
    untrack(() =>
      values.ingredients.map(({ groupPosition, ...ingredient }) => ({
        ...ingredient,
        key: nextKey++,
        groupKey: groupPosition
          ? (groups[Number(groupPosition)]?.key ?? null)
          : null,
      })),
    ),
  )
  let steps = $state(
    untrack(() =>
      values.steps.map((instruction) => ({ instruction, key: nextKey++ })),
    ),
  )

  function addIngredient(groupKey: number | null) {
    ingredients.push({
      key: nextKey++,
      name: '',
      kind: 'measured',
      amount: '',
      unit: '',
      groupKey,
    })
  }

  function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
    const [item] = items.splice(index, 1)
    items.splice(index + direction, 0, item)
  }

  function moveIngredient(
    rows: typeof ingredients,
    index: number,
    direction: -1 | 1,
  ) {
    const from = ingredients.findIndex(({ key }) => key === rows[index].key)
    const to = ingredients.findIndex(
      ({ key }) => key === rows[index + direction].key,
    )
    ;[ingredients[from], ingredients[to]] = [ingredients[to], ingredients[from]]
  }

  function assignIngredient(key: number, groupKey: number | null) {
    const [ingredient] = ingredients.splice(
      ingredients.findIndex((row) => row.key === key),
      1,
    )
    ingredient.groupKey = groupKey
    ingredients.push(ingredient)
  }

  function removeGroup(index: number) {
    const [group] = groups.splice(index, 1)
    const moved = ingredients.filter(({ groupKey }) => groupKey === group.key)
    ingredients = ingredients.filter(({ groupKey }) => groupKey !== group.key)
    for (const ingredient of moved) ingredient.groupKey = null
    ingredients.push(...moved)
  }
</script>

{#snippet ingredientRows(rows: typeof ingredients)}
  {#each rows as ingredient, index (ingredient.key)}
    <fieldset class="ingredient-fields">
      <legend>Ingredient {index + 1}</legend>
      <input
        type="hidden"
        name="ingredientGroup"
        value={ingredient.groupKey === null
          ? ''
          : groups.findIndex(({ key }) => key === ingredient.groupKey)}
      />

      <label for={`ingredient-name-${ingredient.key}`}>Name</label>
      <input
        id={`ingredient-name-${ingredient.key}`}
        name="ingredientName"
        bind:value={ingredient.name}
      />

      {#if groups.length}
        <label for={`ingredient-group-${ingredient.key}`}>
          Ingredient group
        </label>
        <select
          id={`ingredient-group-${ingredient.key}`}
          onchange={({ currentTarget }) =>
            assignIngredient(
              ingredient.key,
              currentTarget.value ? Number(currentTarget.value) : null,
            )}
        >
          <option value="" selected={ingredient.groupKey === null}>
            Ungrouped
          </option>
          {#each groups as group, groupIndex (group.key)}
            <option
              value={group.key}
              selected={ingredient.groupKey === group.key}
            >
              {group.name || `Group ${groupIndex + 1}`}
            </option>
          {/each}
        </select>
      {/if}

      <label for={`ingredient-kind-${ingredient.key}`}>Quantity type</label>
      <select
        id={`ingredient-kind-${ingredient.key}`}
        name="ingredientKind"
        bind:value={ingredient.kind}
      >
        {#each quantityKinds as kind (kind)}
          <option value={kind}>{quantityLabels[kind]}</option>
        {/each}
      </select>

      <label for={`ingredient-amount-${ingredient.key}`}>Amount</label>
      <input
        id={`ingredient-amount-${ingredient.key}`}
        name="ingredientAmount"
        bind:value={ingredient.amount}
        placeholder={ingredient.kind === 'qualitative'
          ? 'to taste'
          : '½ or 1.5'}
      />

      <div class="unit" hidden={ingredient.kind !== 'measured'}>
        <label for={`ingredient-unit-${ingredient.key}`}>Unit</label>
        <select
          id={`ingredient-unit-${ingredient.key}`}
          name="ingredientUnit"
          bind:value={ingredient.unit}
        >
          <option value="">Choose a unit</option>
          {#each measurementUnits as unit (unit)}
            <option value={unit}>{unit}</option>
          {/each}
        </select>
      </div>

      <label for={`ingredient-annotation-${ingredient.key}`}>
        Annotation (optional)
      </label>
      <input
        id={`ingredient-annotation-${ingredient.key}`}
        name="ingredientAnnotation"
        bind:value={ingredient.annotation}
      />

      <div class="action-row">
        <button
          type="button"
          class="secondary"
          disabled={index === 0}
          onclick={() => moveIngredient(rows, index, -1)}
        >
          Move ingredient up
        </button>
        <button
          type="button"
          class="secondary"
          disabled={index === rows.length - 1}
          onclick={() => moveIngredient(rows, index, 1)}
        >
          Move ingredient down
        </button>
        <button
          type="button"
          class="secondary"
          onclick={() =>
            ingredients.splice(
              ingredients.findIndex(({ key }) => key === ingredient.key),
              1,
            )}
        >
          Remove ingredient
        </button>
      </div>
    </fieldset>
  {/each}
{/snippet}

<form bind:this={editorForm} method="POST" class="recipe-editor">
  {#if revision !== null}
    <input type="hidden" name="revision" value={revision} />
  {/if}

  <div class="draft-details">
    <label for="recipe-title">Recipe title</label>
    <input id="recipe-title" name="title" bind:value={title} />

    {#if canManageRecipe}
      <label for="recipe-slug">Recipe slug</label>
      <input
        id="recipe-slug"
        name="customSlug"
        value={values.customSlug ?? ''}
        maxlength={maxRecipeSlugLength}
        placeholder={slug ??
          (title.trim() ? recipeSlugSuggestion(title) : undefined)}
      />
    {/if}

    <label for="recipe-category">Category</label>
    <select id="recipe-category" name="categoryId">
      <option value="" selected={!values.categoryId}>Choose a category</option>
      {#each categories as category (category.id)}
        <option
          value={category.id}
          selected={category.id === values.categoryId}
        >
          {category.label}
        </option>
      {/each}
    </select>

    <label for="recipe-description">Description</label>
    <textarea id="recipe-description" name="description"
      >{values.description}</textarea
    >

    <label for="recipe-yield">Yield</label>
    <input
      id="recipe-yield"
      name="yield"
      value={values.yield}
      placeholder="4 servings"
    />

    <div class="times">
      <div>
        <label for="recipe-prep">Prep time (minutes)</label>
        <input
          id="recipe-prep"
          name="prepMinutes"
          type="number"
          min="0"
          step="1"
          value={values.prepMinutes}
        />
      </div>
      <div>
        <label for="recipe-cook">Cook time (minutes)</label>
        <input
          id="recipe-cook"
          name="cookMinutes"
          type="number"
          min="0"
          step="1"
          value={values.cookMinutes}
        />
      </div>
    </div>
  </div>

  <section class="recipe-part" aria-labelledby="recipe-tags-heading">
    <h2 id="recipe-tags-heading">Recipe tags</h2>
    <RecipeTagEditor names={values.tags ?? []} />
  </section>

  <section class="recipe-part" aria-labelledby="ingredients-heading">
    <h2 id="ingredients-heading">Ingredients</h2>
    <section class="ingredient-section" aria-label="Ungrouped ingredients">
      {#if groups.length}<h3>Ungrouped ingredients</h3>{/if}
      {@render ingredientRows(
        ingredients.filter(({ groupKey }) => groupKey === null),
      )}
      <button
        type="button"
        class="secondary"
        onclick={() => addIngredient(null)}
      >
        Add ingredient
      </button>
    </section>
    {#each groups as group, index (group.key)}
      <section
        class="ingredient-section"
        aria-label={group.name || `Ingredient group ${index + 1}`}
      >
        <label for={`group-name-${group.key}`}>Group name</label>
        <input
          id={`group-name-${group.key}`}
          name="ingredientGroupName"
          bind:value={group.name}
        />
        <div class="action-row">
          <button
            type="button"
            class="secondary"
            disabled={index === 0}
            onclick={() => moveItem(groups, index, -1)}
          >
            Move group up
          </button>
          <button
            type="button"
            class="secondary"
            disabled={index === groups.length - 1}
            onclick={() => moveItem(groups, index, 1)}
          >
            Move group down
          </button>
          <button
            type="button"
            class="secondary"
            onclick={() => removeGroup(index)}
          >
            Remove group
          </button>
        </div>
        {@render ingredientRows(
          ingredients.filter(({ groupKey }) => groupKey === group.key),
        )}
        <button
          type="button"
          class="secondary"
          onclick={() => addIngredient(group.key)}
        >
          Add to group
        </button>
      </section>
    {/each}
    <button
      type="button"
      class="secondary"
      onclick={() => groups.push({ key: nextKey++, name: '' })}
    >
      Add group
    </button>
  </section>

  <section class="recipe-part" aria-labelledby="steps-heading">
    <h2 id="steps-heading">Preparation steps</h2>
    {#each steps as step, index (step.key)}
      <fieldset>
        <legend>Step {index + 1}</legend>
        <textarea
          name="step"
          aria-label={`Step ${index + 1} instructions`}
          bind:value={step.instruction}></textarea>
        <div class="action-row">
          <button
            type="button"
            class="secondary"
            disabled={index === 0}
            onclick={() => moveItem(steps, index, -1)}
          >
            Move up
          </button>
          <button
            type="button"
            class="secondary"
            disabled={index === steps.length - 1}
            onclick={() => moveItem(steps, index, 1)}
          >
            Move down
          </button>
          <button
            type="button"
            class="secondary"
            onclick={() => steps.splice(index, 1)}
          >
            Remove step
          </button>
        </div>
      </fieldset>
    {/each}
    <button
      type="button"
      class="secondary"
      onclick={() => steps.push({ key: nextKey++, instruction: '' })}
    >
      Add step
    </button>
  </section>

  <div class="draft-actions">
    <button
      class={{ secondary: isDraft && revision !== null }}
      disabled={stale}
    >
      {isDraft ? 'Save draft' : 'Save changes'}
    </button>
    {#if isDraft && canManageRecipe && revision !== null}
      <button
        name="intent"
        value={recipeEditorIntents.publish}
        disabled={stale}
      >
        Publish recipe
      </button>
    {/if}
  </div>

  {#if canManageRecipe && revision !== null}
    <div class="publication-actions">
      {#if isDraft}
        <details>
          <summary>Delete draft</summary>
          <p>Deleting this draft is permanent.</p>
          <button
            class="secondary"
            name="intent"
            value={recipeEditorIntents.deleteDraft}
            formnovalidate
            disabled={stale}
          >
            Delete draft permanently
          </button>
        </details>
      {:else}
        <button
          class="secondary"
          name="intent"
          value={recipeEditorIntents.unpublish}
          formnovalidate
          disabled={stale}
        >
          Unpublish recipe
        </button>
      {/if}
    </div>
  {/if}
</form>

<style>
  .recipe-editor,
  .recipe-part,
  .ingredient-section,
  .draft-details,
  .times,
  fieldset {
    display: grid;
  }

  .recipe-editor,
  .recipe-part,
  .publication-actions {
    gap: var(--space-large);
  }

  .publication-actions summary {
    cursor: pointer;
    width: fit-content;
    color: var(--color-error);
  }

  .publication-actions p {
    margin-block: var(--space-small);
  }

  .recipe-part {
    border-block-start: var(--border-width) solid var(--color-border);
    padding-block-start: var(--space-medium);
  }

  .ingredient-section,
  .draft-details,
  .times,
  fieldset {
    gap: var(--space-small);
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-recipe-section);
  }

  fieldset {
    min-inline-size: 0;
    margin: 0;
    padding: var(--space-medium);
    border: var(--border-width) solid var(--color-border);
    border-radius: var(--radius-control);
  }

  legend {
    font-weight: var(--weight-emphasis);
  }

  textarea {
    --text-height: 5rem;
    min-block-size: var(--text-height);
    resize: vertical;
  }

  h3 {
    margin: 0;
  }

  .draft-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-small);
  }

  button.secondary {
    border-color: var(--color-border);
    background: var(--color-surface);
    color: var(--color-accent);
  }

  button.secondary:hover {
    background: var(--color-background);
  }

  @media (min-width: 40rem) {
    .times {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: var(--space-medium);
    }

    .draft-actions button {
      flex: 1;
      inline-size: auto;
    }

    .ingredient-fields {
      --label-width: 12rem;
      grid-template-columns: var(--label-width) minmax(0, 1fr);
      align-items: center;
    }

    .unit:not([hidden]) {
      display: contents;
    }

    fieldset .action-row {
      grid-column: 1 / -1;
    }
  }
</style>
