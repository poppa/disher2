<script lang="ts">
  import RecipeEditorPanel from '#lib/recipes/RecipeEditorPanel.svelte';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
</script>

<RecipeEditorPanel {data} {form} notice={data.notice} />
