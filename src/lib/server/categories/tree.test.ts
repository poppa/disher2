import { expect, test } from 'vitest'
import {
  categoryBranchIds,
  categoryTree,
  findCategoryBranch,
  isCategoryOrSubcategory,
} from './tree.ts'

const categories = [
  { id: 'mains', name: 'Main course', parentId: null },
  { id: 'pasta', name: 'Pasta', parentId: 'mains' },
  { id: 'filled', name: 'Filled pasta', parentId: 'pasta' },
  { id: 'dessert', name: 'Dessert', parentId: null },
]

test('a category and its descendants are inside its own subtree', () => {
  expect(isCategoryOrSubcategory(categories, 'mains', 'mains')).toBe(true)
  expect(isCategoryOrSubcategory(categories, 'mains', 'filled')).toBe(true)
  expect(isCategoryOrSubcategory(categories, 'pasta', 'mains')).toBe(false)
  expect(isCategoryOrSubcategory(categories, 'mains', 'dessert')).toBe(false)
})

test('a category branch includes its root and nested descendants', () => {
  const tree = categoryTree(categories)
  const branch = findCategoryBranch(tree, 'mains')
  if (!branch) throw new Error('Main course is missing from the category tree.')

  expect(new Set(categoryBranchIds(branch))).toEqual(
    new Set(['mains', 'pasta', 'filled']),
  )
  expect(findCategoryBranch(tree, 'missing')).toBeUndefined()
})
