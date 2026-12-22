import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { signInFromForm } from './support/sign-in.ts'
import {
  bounds,
  chooseTheme,
  desktopWidth,
  expectPageFits,
  expectTapTarget,
  phoneWidth,
  resize,
  tabletBreakpoint,
  tabletWidth,
  themeButton,
} from './support/layout.ts'

const lightPage = 'rgb(255, 249, 245)'
const darkPage = 'rgb(27, 20, 29)'

// Relative luminance of the opaque sRGB colors rendered by the browser.
function luminance(rgb: string) {
  const [red, green, blue] = rgb.match(/\d+/g)!.map((channel) => {
    const value = Number(channel) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return red * 0.2126 + green * 0.7152 + blue * 0.0722
}

function contrast(first: string, second: string) {
  const a = luminance(first)
  const b = luminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

test.describe('Theme button', () => {
  test.use({ hasTouch: true })

  test('each activation advances one preference even when the palette stays the same', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const theme = themeButton(page)
    const canvas = page.locator('html')
    async function expectTheme(label: string, background: string) {
      await expect(theme).toHaveAccessibleName(label)
      await expect(theme).toHaveAttribute('title', label)
      await expect(theme).toHaveText('')
      await expect(canvas).toHaveCSS('background-color', background)
    }

    await expectTheme('System theme. Switch to Light', lightPage)
    await theme.tap()
    await expectTheme('Light theme. Switch to Dark', lightPage)
    await theme.press('Enter')
    await expectTheme('Dark theme. Switch to System', darkPage)
    await expect(theme).toBeFocused()
    await theme.press('Space')
    await expectTheme('System theme. Switch to Light', lightPage)
    await expect(theme).toBeFocused()
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectTheme('System theme. Switch to Light', darkPage)
    await theme.click()
    await expectTheme('Light theme. Switch to Dark', lightPage)
  })
})

test('a direct visit paints the saved theme before client scripts run', async ({
  browser,
  page,
}) => {
  await page.goto('/')
  await chooseTheme(page, 'Dark')
  const initialPage = await browser.newPage({
    colorScheme: 'light',
    javaScriptEnabled: false,
    storageState: await page.context().storageState(),
  })
  try {
    await initialPage.goto('/recipes')
    await expect(initialPage.locator('html')).toHaveCSS(
      'background-color',
      darkPage,
    )
    await expect(themeButton(initialPage)).toHaveAccessibleName(
      'Dark theme. Switch to System',
    )
  } finally {
    await initialPage.close()
  }
})

test('the header keeps navigation visible and the theme button keyboard accessible in both palettes', async ({
  page,
}) => {
  const pageWidthLimit = 1200
  const narrowPhoneWidth = 320
  const headerTarget = 36
  const home = page.getByRole('link', { name: 'Disher', exact: true })
  const theme = themeButton(page)
  const browse = page.getByRole('link', { name: 'Browse recipes' })
  const signIn = page.getByRole('link', { name: 'Sign in', exact: true })
  await page.goto('/profile')
  for (const width of [
    narrowPhoneWidth,
    phoneWidth,
    tabletBreakpoint - 1,
    tabletBreakpoint,
    tabletWidth,
    desktopWidth,
  ]) {
    await resize(page, width)
    await expectTapTarget(home)
    const brand = await bounds(home)
    const button = await bounds(theme)
    expect(button.width).toBe(headerTarget)
    expect(brand.y + brand.height / 2).toBe(button.y + button.height / 2)
    for (const control of [browse, signIn, theme]) {
      const box = await bounds(control)
      expect(box.height).toBe(headerTarget)
      expect(box.y).toBe(button.y)
      await expect(control.locator('svg')).toBeVisible()
      await expect(control).toHaveCSS('border-top-style', 'solid')
      await expect(control).toHaveCSS(
        'border-top-left-radius',
        `${headerTarget / 2}px`,
      )
    }
    for (const [link, label] of [
      [browse, 'Browse recipes'],
      [signIn, 'Sign in'],
    ] as const) {
      const showLabel = width >= tabletBreakpoint
      await expect(link).toHaveAttribute('title', label)
      await expect(link).toHaveText(showLabel ? label : '', {
        useInnerText: true,
      })
      if (showLabel)
        expect((await bounds(link)).width).toBeGreaterThan(headerTarget)
      else expect((await bounds(link)).width).toBe(headerTarget)
    }
    expect((await bounds(page.getByRole('main'))).width).toBeLessThanOrEqual(
      pageWidthLimit,
    )
    await expectPageFits(page)
  }
  await page.keyboard.press('Tab')
  await expect(home).toBeFocused()
  for (const target of [browse, signIn, theme]) {
    await page.keyboard.press('Tab')
    await expect(target).toBeFocused()
  }
  const submit = page.getByRole('button', { name: 'Send sign-in link' })
  await expectTapTarget(submit)
  const textContrast = 4.5
  const controlContrast = 3
  for (const [choice, focus, button, label] of [
    ['system', 'rgb(33, 105, 81)', 'rgb(180, 63, 151)', 'rgb(255, 255, 255)'],
    ['dark', 'rgb(156, 222, 192)', 'rgb(231, 112, 171)', 'rgb(40, 30, 40)'],
  ]) {
    if (choice === 'dark') {
      await theme.press('Space')
      await theme.press('Space')
    }
    await expect(theme).toHaveAccessibleName(
      new RegExp(`^${choice} theme`, 'i'),
    )
    await expect(theme).toHaveCSS('outline-style', 'solid')
    await expect(theme).toHaveCSS('outline-color', focus)
    await expect(submit).toHaveCSS('background-color', button)
    await expect(submit).toHaveCSS('color', label)
    const background = await page
      .locator('html')
      .evaluate((node) => getComputedStyle(node).backgroundColor)
    const link = await browse.evaluate((node) => getComputedStyle(node).color)
    const field = await page.getByLabel('Email address').evaluate((node) => {
      const { color, backgroundColor, borderTopColor } = getComputedStyle(node)
      return { color, backgroundColor, borderTopColor }
    })
    expect(contrast(link, background)).toBeGreaterThanOrEqual(textContrast)
    expect(contrast(button, label)).toBeGreaterThanOrEqual(textContrast)
    expect(contrast(field.color, field.backgroundColor)).toBeGreaterThanOrEqual(
      textContrast,
    )
    expect(
      contrast(field.borderTopColor, field.backgroundColor),
    ).toBeGreaterThanOrEqual(controlContrast)
    expect(contrast(focus, background)).toBeGreaterThanOrEqual(controlContrast)
  }
})

test('System follows the device and manual themes survive navigation and sign-in in this browser', async ({
  page,
  browser,
  request,
}) => {
  const theme = themeButton(page)
  const canvas = page.locator('html')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/profile')
  await expect(theme).toHaveAccessibleName('System theme. Switch to Light')
  await expect(canvas).toHaveCSS('background-color', darkPage)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(canvas).toHaveCSS('background-color', lightPage)

  const email = `theme-${randomUUID()}@example.test`
  await page.getByLabel('Email address').fill(email)
  await chooseTheme(page, 'Dark')
  await expect(canvas).toHaveCSS('background-color', darkPage)
  await expect(page.getByLabel('Email address')).toHaveValue(email)
  await page.reload()
  await expect(theme).toHaveAccessibleName('Dark theme. Switch to System')
  await signInFromForm(page, request, email)
  await expect(canvas).toHaveCSS('background-color', darkPage)
  const drafts = page.getByRole('link', { name: 'Recipe drafts' })
  // Let the browser fetch the destination under the old theme before switching.
  await Promise.all([
    page.waitForResponse((response) =>
      new URL(response.url()).pathname.startsWith('/recipes/drafts/'),
    ),
    drafts.hover(),
  ])
  await chooseTheme(page, 'Light')
  await drafts.click()
  await expect(page).toHaveURL('/recipes/drafts')
  await expect(theme).toHaveAccessibleName('Light theme. Switch to Dark')
  await expect(canvas).toHaveCSS('background-color', lightPage)
  await resize(page, phoneWidth)
  const profile = page.getByRole('link', { name: 'Profile' })
  await expect(profile).toHaveAttribute('title', 'Profile')
  await expect(profile).toHaveText('', { useInnerText: true })
  await profile.click()
  await chooseTheme(page, 'Dark')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/')
  await expect(theme).toHaveAccessibleName('Dark theme. Switch to System')
  await page.getByRole('link', { name: 'Browse recipes' }).click()
  await expect(canvas).toHaveCSS('background-color', darkPage)

  const fresh = await browser.newPage({ colorScheme: 'light' })
  try {
    await fresh.goto('/recipes')
    await expect(themeButton(fresh)).toHaveAccessibleName(
      'System theme. Switch to Light',
    )
    await expect(fresh.locator('html')).toHaveCSS('background-color', lightPage)
  } finally {
    await fresh.close()
  }
  await chooseTheme(page, 'Light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(canvas).toHaveCSS('background-color', lightPage)
  await chooseTheme(page, 'System')
  await page.reload()
  await expect(theme).toHaveAccessibleName('System theme. Switch to Light')
  await expect(canvas).toHaveCSS('background-color', darkPage)
})
