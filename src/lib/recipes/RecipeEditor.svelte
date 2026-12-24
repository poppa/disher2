<script lang="ts">
  import { enhanceForm, followWithoutReset } from '#lib/forms.ts'
  import NotebookText from '@lucide/svelte/icons/notebook-text'
  import Tags from '@lucide/svelte/icons/tags'
  import Carrot from '@lucide/svelte/icons/carrot'
  import ListOrdered from '@lucide/svelte/icons/list-ordered'
  import Plus from '@lucide/svelte/icons/plus'
  import FormFeedback from './FormFeedback.svelte'
  import ItemActions from './ItemActions.svelte'
  import { onMount, tick, untrack } from 'svelte'
  import {
    measurementUnits,
    neighborAfterRemoval,
    quantityKinds,
    quantityLabels,
    readRecipeForm,
    recipeEditorIntents,
    recipeStates,
    type RecipeForm,
    type RecipeState,
    type RecipeSection,
    type RecipeIssue,
  } from './draft.ts'
  import { maxRecipeSlugLength, recipeSlugSuggestion } from './slugs.ts'
  import RecipeTagEditor from './RecipeTagEditor.svelte'

  let {
    values,
    issue,
    notice,
    revision,
    stale,
    categories,
    recipeState,
    canManageRecipe,
    slug,
  }: {
    values: RecipeForm
    issue?: RecipeIssue | null
    notice?: string
    revision: number | null
    stale: boolean
    categories: { id: string; label: string }[]
    recipeState: RecipeState
    canManageRecipe: boolean
    slug: string | null
  } = $props()
  const isDraft = $derived(recipeState === recipeStates.draft)
  let editorForm: HTMLFormElement
  let changed = $state(false)
  let actionHeight = $state(0)
  let viewportHeight = $state(0)
  const maxStickyShare = 1 / 3
  const scrollWithForm = $derived(
    viewportHeight > 0 && actionHeight > viewportHeight * maxStickyShare,
  )

  onMount(() => {
    // On phones the keyboard can shrink the visual viewport alone.
    const viewport = window.visualViewport ?? window
    function measureViewport() {
      viewportHeight = window.visualViewport?.height ?? window.innerHeight
    }
    measureViewport()
    viewport.addEventListener('resize', measureViewport)
    return () => viewport.removeEventListener('resize', measureViewport)
  })

  function enhanceEditor(form: HTMLFormElement) {
    return enhanceForm(form, (destination, data) => {
      if (isDraft && !data.has('intent')) {
        return followWithoutReset(destination)
      }
    })
  }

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
  // Bind the submitted row to its stable key before any reordering.
  const invalidIngredientKey = untrack(() =>
    typeof issue?.section === 'object'
      ? ingredients[issue.section.ingredientIndex]?.key
      : undefined,
  )
  let steps = $state(
    untrack(() =>
      values.steps.map((instruction) => ({ instruction, key: nextKey++ })),
    ),
  )

  type Entry = { key: number }
  const entryId = (key: number) => `entry-${key}`
  const addIngredientId = (groupKey: number | null) =>
    `add-ingredient-${groupKey ?? 'ungrouped'}`

  async function markChangedAndFocus(id: string) {
    changed = true
    await tick()
    const field = document.getElementById(id)
    field?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'nearest' })
  }

  function addEntry<T extends Entry>(entries: T[], entry: T) {
    entries.push(entry)
    void markChangedAndFocus(entryId(entry.key))
  }

  function removeEntry(
    rows: Entry[],
    index: number,
    fallback: string,
    remove: () => void,
  ) {
    const neighbor = neighborAfterRemoval(rows, index)
    remove()
    void markChangedAndFocus(neighbor ? entryId(neighbor.key) : fallback)
  }

  function addIngredient(groupKey: number | null) {
    addEntry(ingredients, {
      key: nextKey++,
      name: '',
      kind: 'measured',
      amount: '',
      unit: '',
      groupKey,
    })
  }

  // Ingredient rows are a section of the list. Only swap neighbors in that section.
  function moveEntry<T extends Entry>(
    entries: T[],
    index: number,
    direction: -1 | 1,
    rows = entries,
  ) {
    const item = rows[index]
    const neighbor = rows[index + direction]
    const from = entries.findIndex(({ key }) => key === item.key)
    const to = entries.findIndex(({ key }) => key === neighbor.key)
    entries[from] = neighbor
    entries[to] = item
    void markChangedAndFocus(entryId(item.key))
  }

  function assignIngredient(key: number, groupKey: number | null) {
    const [ingredient] = ingredients.splice(
      ingredients.findIndex((row) => row.key === key),
      1,
    )
    ingredient.groupKey = groupKey
    ingredients.push(ingredient)
    void markChangedAndFocus(entryId(key))
  }

  function removeGroup(index: number) {
    const [group] = groups.splice(index, 1)
    const moved = ingredients.filter(({ groupKey }) => groupKey === group.key)
    ingredients = ingredients.filter(({ groupKey }) => groupKey !== group.key)
    for (const ingredient of moved) ingredient.groupKey = null
    ingredients.push(...moved)
  }
</script>

{#snippet ingredientRows(groupKey: number | null)}
  {const rows = $derived(
    ingredients.filter((ingredient) => ingredient.groupKey === groupKey),
  )}
  {#each rows as ingredient, index (ingredient.key)}
    <fieldset aria-labelledby={`ingredient-heading-${ingredient.key}`}>
      <div class="item-heading">
        <h3 id={`ingredient-heading-${ingredient.key}`}>
          Ingredient {index + 1}
        </h3>
        <ItemActions
          item="ingredient"
          {index}
          count={rows.length}
          move={(direction) => moveEntry(ingredients, index, direction, rows)}
          remove={() =>
            removeEntry(
              rows,
              index,
              addIngredientId(ingredient.groupKey),
              () => {
                ingredients = ingredients.filter(
                  ({ key }) => key !== ingredient.key,
                )
              },
            )}
        />
      </div>
      {#if issue && ingredient.key === invalidIngredientKey}
        <FormFeedback error message={issue.message} />
      {/if}
      <input
        type="hidden"
        name="ingredientGroup"
        value={ingredient.groupKey === null
          ? ''
          : groups.findIndex(({ key }) => key === ingredient.groupKey)}
      />
      <div class="ingredient-fields">
        <div class="field">
          <label for={entryId(ingredient.key)}>Name</label>
          <input
            id={entryId(ingredient.key)}
            name="ingredientName"
            bind:value={ingredient.name}
          />
        </div>
        <div class="field">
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
        </div>
        <div class="quantity">
          <div class="field">
            <label for={`ingredient-amount-${ingredient.key}`}>Amount</label>
            <input
              id={`ingredient-amount-${ingredient.key}`}
              name="ingredientAmount"
              bind:value={ingredient.amount}
              placeholder={ingredient.kind === 'qualitative'
                ? 'to taste'
                : '½ or 1.5'}
            />
          </div>
          {#if ingredient.kind === 'measured'}
            <div class="field">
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
          {:else}
            <input type="hidden" name="ingredientUnit" value="" />
          {/if}
        </div>
      </div>
      <div class="details-row">
        {#if groups.length}
          <div class="field">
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
          </div>
        {/if}
        <div class="field">
          <label for={`ingredient-annotation-${ingredient.key}`}>
            Annotation (optional)
          </label>
          <input
            id={`ingredient-annotation-${ingredient.key}`}
            name="ingredientAnnotation"
            bind:value={ingredient.annotation}
          />
        </div>
      </div>
    </fieldset>
  {/each}
  <div class="ingredient-actions">
    <button
      id={addIngredientId(groupKey)}
      type="button"
      class="with-icon add-item"
      onclick={() => addIngredient(groupKey)}
    >
      <Plus />{groupKey === null ? 'Add ingredient' : 'Add ingredient to group'}
    </button>
  </div>
{/snippet}

{#snippet feedback(section: RecipeSection)}
  {#if issue?.section === section}<FormFeedback
      error
      message={issue.message}
    />{/if}
{/snippet}

<form
  oninput={() => (changed = true)}
  bind:this={editorForm}
  {@attach enhanceEditor}
  style:--action-height={`${scrollWithForm ? 0 : actionHeight}px`}
  method="POST"
  class="recipe-editor"
>
  {#if revision !== null}
    <input type="hidden" name="revision" value={revision} />
  {/if}

  <section class="recipe-part" aria-labelledby="details-heading">
    <h2 id="details-heading"><NotebookText />Recipe details</h2>
    {@render feedback('details')}
    <div class="field">
      <label for="recipe-title">Recipe title</label><input
        id="recipe-title"
        name="title"
        bind:value={title}
      />
    </div>
    <div class="details-row">
      {#if canManageRecipe}
        <div class="field">
          <label for="recipe-slug">Recipe slug</label><input
            id="recipe-slug"
            name="customSlug"
            value={values.customSlug ?? ''}
            maxlength={maxRecipeSlugLength}
            placeholder={slug ??
              (title.trim() ? recipeSlugSuggestion(title) : undefined)}
          />
        </div>
      {/if}
      <div class="field">
        <label for="recipe-category">Category</label><select
          id="recipe-category"
          name="categoryId"
        >
          <option value="" selected={!values.categoryId}>
            Choose a category
          </option>
          {#each categories as category (category.id)}
            <option
              value={category.id}
              selected={category.id === values.categoryId}
            >
              {category.label}
            </option>
          {/each}
        </select>
      </div>
    </div>
    <div class="field">
      <label for="recipe-description">Description</label><textarea
        id="recipe-description"
        name="description">{values.description}</textarea
      >
    </div>
    <div class="details-row">
      <div class="field">
        <label for="recipe-yield">Yield</label><input
          id="recipe-yield"
          name="yield"
          value={values.yield}
          placeholder="4 servings"
        />
      </div>
      <div class="field">
        <label for="recipe-prep">Prep time (minutes)</label><input
          id="recipe-prep"
          name="prepMinutes"
          type="number"
          min="0"
          step="1"
          value={values.prepMinutes}
        />
      </div>
      <div class="field">
        <label for="recipe-cook">Cook time (minutes)</label><input
          id="recipe-cook"
          name="cookMinutes"
          type="number"
          min="0"
          step="1"
          value={values.cookMinutes}
        />
      </div>
    </div>
  </section>

  <section class="recipe-part" aria-labelledby="recipe-tags-heading">
    <h2 id="recipe-tags-heading"><Tags />Recipe tags</h2>
    {@render feedback('tags')}
    <RecipeTagEditor
      names={values.tags ?? []}
      onedit={() => (changed = true)}
    />
  </section>

  <section class="recipe-part" aria-labelledby="ingredients-heading">
    <div class="item-heading">
      <h2 id="ingredients-heading"><Carrot />Ingredients</h2>
      <button
        id="add-group"
        type="button"
        class="with-icon add-item"
        onclick={() => addEntry(groups, { key: nextKey++, name: '' })}
      >
        <Plus />Add group
      </button>
    </div>
    {@render feedback('ingredients')}
    <section class="ingredient-section" aria-label="Ungrouped ingredients">
      {#if groups.length}<h3>Ungrouped ingredients</h3>{/if}
      {@render ingredientRows(null)}
    </section>
    {#each groups as group, index (group.key)}
      <section
        class="ingredient-section"
        aria-label={group.name || `Ingredient group ${index + 1}`}
      >
        <div class="item-heading">
          <label for={entryId(group.key)}>Group name</label>
          <ItemActions
            item="group"
            {index}
            count={groups.length}
            move={(direction) => moveEntry(groups, index, direction)}
            remove={() =>
              removeEntry(groups, index, 'add-group', () => removeGroup(index))}
          />
        </div>
        <input
          id={entryId(group.key)}
          name="ingredientGroupName"
          bind:value={group.name}
        />
        {@render ingredientRows(group.key)}
      </section>
    {/each}
  </section>

  <section class="recipe-part" aria-labelledby="steps-heading">
    <h2 id="steps-heading"><ListOrdered />Preparation steps</h2>
    {@render feedback('steps')}
    {#each steps as step, index (step.key)}
      <fieldset aria-labelledby={`step-heading-${step.key}`}>
        <div class="item-heading">
          <h3 id={`step-heading-${step.key}`}>Step {index + 1}</h3>
          <ItemActions
            item="step"
            {index}
            count={steps.length}
            move={(direction) => moveEntry(steps, index, direction)}
            remove={() =>
              removeEntry(steps, index, 'add-step', () =>
                steps.splice(index, 1),
              )}
          />
        </div>
        <textarea
          id={entryId(step.key)}
          name="step"
          aria-label={`Step ${index + 1} instructions`}
          bind:value={step.instruction}></textarea>
      </fieldset>
    {/each}
    <button
      id="add-step"
      type="button"
      class="with-icon add-item"
      onclick={() => addEntry(steps, { key: nextKey++, instruction: '' })}
    >
      <Plus />Add step
    </button>
  </section>

  <div
    class={['draft-actions', { 'scroll-with-form': scrollWithForm }]}
    bind:offsetHeight={actionHeight}
    role="group"
    aria-label="Recipe actions"
  >
    {#if notice && !changed}<FormFeedback message={notice} />{/if}
    <button
      aria-label={isDraft ? 'Save draft' : 'Save changes'}
      disabled={stale}
    >
      Save<span>{isDraft ? ' draft' : ' changes'}</span>
    </button>
    {#if isDraft && canManageRecipe && revision !== null}
      <button
        class="secondary"
        name="intent"
        value={recipeEditorIntents.publish}
        aria-label="Publish recipe"
        disabled={stale}
      >
        Publish <span>recipe</span>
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
            class="danger"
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
          class="danger"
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
  form.recipe-editor {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-large);
  }

  .recipe-editor :global(:focus) {
    scroll-margin-block: var(--space-medium)
      calc(var(--action-height) + var(--space-medium));
  }

  .details-row {
    display: grid;
    gap: var(--space-medium);
    align-items: end;
  }

  @media (min-width: 40rem) {
    .details-row {
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
    }
  }

  .publication-actions summary {
    cursor: pointer;
    width: fit-content;
    color: var(--color-error);
  }

  .publication-actions p {
    margin-block: var(--space-small);
  }

  .ingredient-section,
  fieldset,
  .ingredient-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-medium);
  }

  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }

  fieldset + fieldset {
    padding-block-start: var(--space-medium);
    border-block-start: var(--border-width) solid var(--section-line);
  }

  .ingredient-section + .ingredient-section {
    padding-block-start: var(--space-medium);
  }

  .item-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-small);
    flex-wrap: wrap;
  }

  .ingredient-actions {
    display: flex;
    align-items: center;
    gap: var(--space-small);
  }

  .ingredient-actions::before,
  .ingredient-actions::after {
    content: '';
    flex: 1;
    border-block-start: var(--border-width) solid var(--section-line);
  }

  @media (width < 24rem) {
    .item-heading h2 {
      --section-title-size: 1.125rem;
      --icon-size: var(--font-size-body);
      gap: var(--field-gap);
    }

    .item-heading .add-item,
    .ingredient-actions .add-item {
      --pad-inline: var(--space-small);
      --icon-size: var(--font-size-body);
      font-size: var(--field-label-size);
      gap: var(--field-gap);
    }
  }

  .quantity {
    --quantity-width: 7rem;
    display: grid;
    grid-template-columns: repeat(
      auto-fit,
      minmax(min(100%, var(--quantity-width)), 1fr)
    );
    gap: var(--space-small);
  }

  @media (min-width: 40rem) {
    .ingredient-fields {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .quantity {
      grid-column: 1 / -1;
      gap: var(--space-medium);
    }
  }

  @media (min-width: 64rem) {
    .ingredient-fields {
      --ingredient-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 2fr);
      grid-template-columns: var(--ingredient-columns);
    }
    .quantity {
      grid-column: auto;
    }
  }

  textarea {
    --text-height: 5rem;
    min-block-size: var(--text-height);
    resize: vertical;
  }

  h3 {
    font-size: var(--font-size-body);
    font-weight: var(--weight-emphasis);
    line-height: var(--line-height-body);
    margin: 0;
  }

  .draft-actions {
    --bar-layer: 1;
    position: sticky;
    inset-block-end: 0;
    z-index: var(--bar-layer);
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: var(--space-small);
    padding-block: var(--space-medium);
    border-block-start: var(--border-width) solid var(--color-divider);
    background: var(--color-surface);
  }

  .draft-actions :global([role='status']) {
    margin-inline-end: auto;
  }

  @media (width < 40rem) {
    .draft-actions :global([role='status']) {
      flex-basis: 100%;
    }

    .draft-actions span {
      display: none;
    }

    .draft-actions button {
      flex: 1 0 auto;
    }
  }

  .draft-actions.scroll-with-form {
    position: static;
  }
</style>
