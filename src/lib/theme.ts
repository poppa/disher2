export const themeCookie = 'disher-theme';
export const themeLifetimeSeconds = 365 * 24 * 60 * 60;

export function themePreference(value: string | undefined) {
  return value === 'light' || value === 'dark' ? value : 'system';
}
