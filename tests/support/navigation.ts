import type { Page } from '@playwright/test'

// Client-side navigation preserves the document's time origin, even across redirects.
export function documentStart(page: Page) {
  return page.evaluate(() => performance.timeOrigin)
}
