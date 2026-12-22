export const minimumPromotionPriority = 1
export const maximumPromotionPriority = 100
export const defaultPromotionPriority = minimumPromotionPriority
export const promotionIntents = {
  save: 'save-promotion',
  remove: 'remove-promotion',
} as const
export const promotionAnchor = 'promotion'
export const invalidPromotionPriorityMessage = `Enter a whole number from ${minimumPromotionPriority} to ${maximumPromotionPriority} for promotion priority.`

export function parsePromotionPriority(value: unknown) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return
  const priority = Number(value)
  if (
    priority >= minimumPromotionPriority &&
    priority <= maximumPromotionPriority
  )
    return priority
}
