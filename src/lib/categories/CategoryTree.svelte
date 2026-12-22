<script lang="ts">
  import type { CategoryNode } from '#lib/server/categories/tree.ts'

  let {
    nodes,
    hrefFor,
    selectedId,
  }: {
    nodes: readonly CategoryNode[]
    hrefFor: (id: string) => string
    selectedId?: string
  } = $props()
</script>

{#snippet categoryList(branches: readonly CategoryNode[])}
  <ul>
    {#each branches as node (node.id)}
      <li>
        <a
          href={hrefFor(node.id)}
          aria-current={selectedId === node.id ? 'page' : undefined}
        >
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
    --branch-indent: 8%;
    padding-inline-start: min(var(--branch-indent), var(--space-large));
  }

  a[aria-current='page'] {
    font-weight: var(--weight-emphasis);
  }
</style>
