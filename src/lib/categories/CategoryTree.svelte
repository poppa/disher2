<script lang="ts">
  import type { CategoryNode } from '#lib/server/categories/tree.ts';

  let { nodes, hrefFor, selectedId }: {
    nodes: readonly CategoryNode[];
    hrefFor: (id: string) => string;
    selectedId?: string;
  } = $props();
</script>

{#snippet categoryList(branches: readonly CategoryNode[])}
  <ul>
    {#each branches as node (node.id)}
      <li>
        <a href={hrefFor(node.id)} aria-current={selectedId === node.id ? 'page' : undefined}>
          {node.name}
        </a>
        {#if node.children.length}
          {@render categoryList(node.children)}
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

{@render categoryList(nodes)}

<style>
  ul {
    margin-block: 0;
    padding-inline-start: var(--space-large);
  }

  li {
    margin-block: var(--space-small);
    overflow-wrap: anywhere;
  }

  a[aria-current='page'] {
    font-weight: var(--weight-emphasis);
  }
</style>
