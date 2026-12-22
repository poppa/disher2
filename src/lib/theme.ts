export const themeCookie = 'disher-theme'
export const themeLifetimeSeconds = 365 * 24 * 60 * 60

export const themes = {
  system: { name: 'System', next: 'light' },
  light: { name: 'Light', next: 'dark' },
  dark: { name: 'Dark', next: 'system' },
} as const

export function themePreference(
  value: string | undefined,
): keyof typeof themes {
  return value === 'light' || value === 'dark' ? value : 'system'
}
