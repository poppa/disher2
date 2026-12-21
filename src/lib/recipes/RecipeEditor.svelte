<script lang="ts">
  import { untrack } from 'svelte';
  import { measurementUnits, quantityKinds, quantityLabels, recipeEditorIntents, recipeStates, type RecipeForm, type RecipeState } from './draft.ts';

  let { values, revision, stale, categories, recipeState, canManageRecipe }: {
    values: RecipeForm;
    revision: number | null;
    stale: boolean;
    categories: { id: string; label: string }[];
    recipeState: RecipeState;
    canManageRecipe: boolean;
  } = $props();
  const isDraft = $derived(recipeState === recipeStates.draft);
  let nextKey = 0;
  let ingredients = $state(untrack(() => values.ingredients.map((ingredient) => ({ ...ingredient, key: nextKey++ }))));
  let steps = $state(untrack(() => values.steps.map((instruction) => ({ instruction, key: nextKey++ }))));

  function addIngredient() {
    ingredients.push({ key: nextKey++, name: '', kind: 'measured', amount: '', unit: '' });
  }

  function moveStep(index: number, direction: -1 | 1) {
    const target = index + direction;
    const [step] = steps.splice(index, 1);
    steps.splice(target, 0, step);
  }
</script>

<form method="POST" class="recipe-editor">
  {#if revision !== null}
    <input type="hidden" name="revision" value={revision} />
  {/if}

  <div class="draft-details">
    <label for="recipe-title">Recipe title</label>
    <input id="recipe-title" name="title" value={values.title} />

    <label for="recipe-category">Category</label>
    <select id="recipe-category" name="categoryId">
      <option value="" selected={!values.categoryId}>Choose a category</option>
      {#each categories as category (category.id)}
        <option value={category.id} selected={category.id === values.categoryId}>{category.label}</option>
      {/each}
    </select>

    <label for="recipe-description">Description</label>
    <textarea id="recipe-description" name="description">{values.description}</textarea>

    <label for="recipe-yield">Yield</label>
    <input id="recipe-yield" name="yield" value={values.yield} placeholder="4 servings" />

    <div class="times">
      <div>
        <label for="recipe-prep">Prep time (minutes)</label>
        <input id="recipe-prep" name="prepMinutes" type="number" min="0" step="1" value={values.prepMinutes} />
      </div>
      <div>
        <label for="recipe-cook">Cook time (minutes)</label>
        <input id="recipe-cook" name="cookMinutes" type="number" min="0" step="1" value={values.cookMinutes} />
      </div>
    </div>
  </div>

  <section class="recipe-part" aria-labelledby="ingredients-heading">
    <h2 id="ingredients-heading">Ingredients</h2>
    {#each ingredients as ingredient, index (ingredient.key)}
      <fieldset>
        <legend>Ingredient {index + 1}</legend>

        <label for={`ingredient-name-${ingredient.key}`}>Name</label>
        <input id={`ingredient-name-${ingredient.key}`} name="ingredientName" bind:value={ingredient.name} />

        <label for={`ingredient-kind-${ingredient.key}`}>Quantity type</label>
        <select id={`ingredient-kind-${ingredient.key}`} name="ingredientKind" bind:value={ingredient.kind}>
          {#each quantityKinds as kind (kind)}
            <option value={kind}>{quantityLabels[kind]}</option>
          {/each}
        </select>

        <label for={`ingredient-amount-${ingredient.key}`}>Amount</label>
        <input id={`ingredient-amount-${ingredient.key}`} name="ingredientAmount" bind:value={ingredient.amount}
          placeholder={ingredient.kind === 'qualitative' ? 'to taste' : '½ or 1.5'} />

        <div hidden={ingredient.kind !== 'measured'}>
          <label for={`ingredient-unit-${ingredient.key}`}>Unit</label>
          <select id={`ingredient-unit-${ingredient.key}`} name="ingredientUnit" bind:value={ingredient.unit}>
            <option value="">Choose a unit</option>
            {#each measurementUnits as unit (unit)}
              <option value={unit}>{unit}</option>
            {/each}
          </select>
        </div>

        <button type="button" class="secondary" onclick={() => ingredients.splice(index, 1)}>Remove ingredient</button>
      </fieldset>
    {/each}
    <button type="button" class="secondary" onclick={addIngredient}>Add ingredient</button>
  </section>

  <section class="recipe-part" aria-labelledby="steps-heading">
    <h2 id="steps-heading">Preparation steps</h2>
    {#each steps as step, index (step.key)}
      <fieldset>
        <legend>Step {index + 1}</legend>
        <textarea name="step" aria-label={`Step ${index + 1} instructions`} bind:value={step.instruction}></textarea>
        <div class="step-actions">
          <button type="button" class="secondary" disabled={index === 0} onclick={() => moveStep(index, -1)}>Move up</button>
          <button type="button" class="secondary" disabled={index === steps.length - 1} onclick={() => moveStep(index, 1)}>Move down</button>
          <button type="button" class="secondary" onclick={() => steps.splice(index, 1)}>Remove step</button>
        </div>
      </fieldset>
    {/each}
    <button type="button" class="secondary" onclick={() => steps.push({ key: nextKey++, instruction: '' })}>Add step</button>
  </section>

  <div class="draft-actions">
    <button class={{ secondary: isDraft && revision !== null }} disabled={stale}>
      {isDraft ? 'Save draft' : 'Save changes'}
    </button>
    {#if isDraft && canManageRecipe && revision !== null}
      <button name="intent" value={recipeEditorIntents.publish} disabled={stale}>Publish recipe</button>
    {/if}
  </div>

  {#if canManageRecipe && revision !== null}
    <div class="publication-actions">
      {#if isDraft}
        <details>
          <summary>Delete draft</summary>
          <p>Deleting this draft is permanent.</p>
          <button class="secondary" name="intent" value={recipeEditorIntents.deleteDraft} formnovalidate disabled={stale}>
            Delete draft permanently
          </button>
        </details>
      {:else}
        <button class="secondary" name="intent" value={recipeEditorIntents.unpublish} formnovalidate disabled={stale}>
          Unpublish recipe
        </button>
      {/if}
    </div>
  {/if}
</form>

<style>
  .recipe-editor,
  .recipe-part,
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

  .draft-details,
  .times,
  fieldset {
    gap: var(--space-small);
  }

  .times {
    --time-field-width: 9rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--time-field-width)), 1fr));
    column-gap: var(--space-medium);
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

  .step-actions,
  .draft-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-small);
  }

  .draft-actions button {
    flex: 1;
    inline-size: auto;
  }

  button.secondary {
    inline-size: fit-content;
    border-color: var(--color-border);
    background: var(--color-surface);
    color: var(--color-accent);
  }

  button.secondary:hover {
    background: var(--color-background);
  }

  button:disabled {
    --disabled-opacity: 0.6;
    opacity: var(--disabled-opacity);
    cursor: default;
  }
</style>
