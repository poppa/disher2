import type { category } from '../db/schema.ts';

export type Category = typeof category.$inferSelect;
export type CategoryNode = Category & { children: CategoryNode[] };

export function isCategoryOrSubcategory(categories: readonly Category[], categoryId: string, candidateId: string) {
  const parents = new Map(categories.map(({ id, parentId }) => [id, parentId]));
  const visited = new Set<string>();
  let id: string | null = candidateId;
  while (id !== null && !visited.has(id)) {
    if (id === categoryId) return true;
    visited.add(id);
    id = parents.get(id) ?? null;
  }
  return false;
}

export function categoryTree(categories: readonly Category[]) {
  const nodes = new Map<string, CategoryNode>();
  for (const category of categories) nodes.set(category.id, { ...category, children: [] });

  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}

export function findCategoryBranch(nodes: readonly CategoryNode[], id: string): CategoryNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const descendant = findCategoryBranch(node.children, id);
    if (descendant) return descendant;
  }
}

export function categoryBranchIds(category: CategoryNode) {
  const ids: string[] = [];

  function visit(node: CategoryNode) {
    ids.push(node.id);
    for (const child of node.children) visit(child);
  }

  visit(category);
  return ids;
}

export function categoryChoices(tree: readonly CategoryNode[], excludedId?: string) {
  const choices: { id: string; label: string }[] = [];

  function visit(nodes: readonly CategoryNode[], parentLabel: string) {
    for (const node of nodes) {
      if (node.id === excludedId) continue;
      const label = parentLabel ? `${parentLabel} › ${node.name}` : node.name;
      choices.push({ id: node.id, label });
      visit(node.children, label);
    }
  }

  visit(tree, '');
  return choices;
}
