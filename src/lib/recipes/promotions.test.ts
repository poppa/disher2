import { expect, test } from 'vitest'
import {
  defaultPromotionPriority,
  parsePromotionPriority,
} from './promotions.ts'

test('promotion priority defaults to 1 and accepts whole numbers through 100', () => {
  expect(defaultPromotionPriority).toBe(1)
  expect(parsePromotionPriority('1')).toBe(1)
  expect(parsePromotionPriority('45')).toBe(45)
  expect(parsePromotionPriority('100')).toBe(100)
})

test.each(['', '0', '-1', '101', '1.5', '12abc', '1e2', null])(
  'rejects invalid promotion priority %s',
  (value) => {
    expect(parsePromotionPriority(value)).toBeUndefined()
  },
)
