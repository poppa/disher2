# Working on Disher

- Read [README.md](README.md) before setting up the app or changing recipe behavior, publication, categories, or access. It records the agreed stack and product scope.
- Read [GLOSSARY.md](GLOSSARY.md) when naming or changing a recipe concept. Use the same terms in docs, interfaces, and code.
- Capture agreed product behavior and stack choices in the README. Capture agreed domain terms in the glossary.

## Coding conventions

- Use TypeScript throughout the SvelteKit app. Style Svelte components with plain CSS.
- Give values with design or domain meaning names that describe their purpose. Use named constants for code values such as limits and timeouts. Keep self-explanatory literals inline, such as `0` in an empty-list check or `100%` for full width.
- Define shared CSS custom properties in a common stylesheet and component-specific properties in the component. Reference them in declarations, for example `padding: var(--pad-block) var(--pad-inline)` and `border-color: var(--border-color)`.
- Use npm for dependency changes and commit the updated lockfile. Keep Drizzle SQL migrations in Git alongside schema changes.
