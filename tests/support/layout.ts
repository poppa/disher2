import { expect, type Locator, type Page } from '@playwright/test'

export const coverRatio = 4 / 3
export const phoneWidth = 390
export const tabletWidth = 768
export const desktopWidth = 1440
export const tabletBreakpoint = 640
export const desktopBreakpoint = 1024
const viewportHeight = 900
const minimumTarget = 44

export async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: viewportHeight })
}

export async function bounds(locator: Locator) {
  await expect(locator).toBeVisible()
  const box = await locator.boundingBox()
  if (!box) throw new Error(`Missing bounds for ${locator}`)
  return box
}

// Measure the space available to children, excluding borders and padding.
export async function contentBounds(locator: Locator) {
  await expect(locator).toBeVisible()
  return locator.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    const left =
      parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)
    const right =
      parseFloat(style.borderRightWidth) + parseFloat(style.paddingRight)
    const top = parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop)
    const bottom =
      parseFloat(style.borderBottomWidth) + parseFloat(style.paddingBottom)
    return {
      x: box.x + left,
      y: box.y + top,
      width: box.width - left - right,
      height: box.height - top - bottom,
    }
  })
}

export async function expectTapTarget(locator: Locator) {
  const box = await bounds(locator)
  expect(box.height).toBeGreaterThanOrEqual(minimumTarget)
  expect(box.width).toBeGreaterThanOrEqual(minimumTarget)
}

export async function expectPageFits(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow, page.url()).toBe(0)
}

export function themeButton(page: Page) {
  return page.getByRole('button', { name: /theme\. Switch to/ })
}

export async function chooseTheme(
  page: Page,
  preference: 'System' | 'Light' | 'Dark',
) {
  const button = themeButton(page)
  const target = new RegExp(`^${preference} theme`)
  const maxPresses = 2
  for (let press = 0; press < maxPresses; press++) {
    if (target.test((await button.getAttribute('title')) ?? '')) break
    await button.click()
  }
  await expect(button).toHaveAccessibleName(target)
}

// Relative luminance of the opaque sRGB colors rendered by the browser.
function luminance(rgb: string) {
  const [red, green, blue] = rgb.match(/\d+/g)!.map((channel) => {
    const value = Number(channel) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return red * 0.2126 + green * 0.7152 + blue * 0.0722
}

export function contrast(first: string, second: string) {
  const a = luminance(first)
  const b = luminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
