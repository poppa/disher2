import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier/flat'
import svelte from 'eslint-plugin-svelte'
import globals from 'globals'
import ts from 'typescript-eslint'

export default defineConfig(
  globalIgnores([
    '.svelte-kit/**',
    '.data/**',
    'build/**',
    'playwright-report/**',
    'test-results/**',
    'drizzle/**',
    'vite.config.ts.timestamp-*',
  ]),
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { extraFileExtensions: ['.svelte'] },
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: {
      // Disher runs at the site root and uses shared, root-relative hrefs.
      'svelte/no-navigation-without-resolve': ['error', { ignoreLinks: true }],
    },
  },
  prettier,
  svelte.configs.prettier,
)
