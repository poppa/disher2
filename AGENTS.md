# Working on Disher

- Read [README.md](README.md) before setting up the app or changing recipe behavior, publication, categories, or access. It records the agreed stack and product scope.
- Read [GLOSSARY.md](GLOSSARY.md) when naming or changing a recipe concept. Use the same terms in docs, interfaces, and code.
- Capture agreed product behavior and stack choices in the README. Capture agreed domain terms in the glossary.

## Coding conventions

- Use TypeScript throughout the SvelteKit app. Style Svelte components with plain CSS.
- Format changed code with the project's Prettier configuration (`npx prettier --write <files>`). Run `npm run format:check`, `npm run lint`, and `npm run check` before handing off code changes.
- Give values with design or domain meaning names that describe their purpose. Use named constants for code values such as limits and timeouts. Keep self-explanatory literals inline, such as `0` in an empty-list check or `100%` for full width.
- Define shared CSS custom properties in a common stylesheet and component-specific properties in the component. Reference them in declarations, for example `padding: var(--pad-block) var(--pad-inline)` and `border-color: var(--border-color)`.
- Import interface icons individually from `@lucide/svelte/icons/<name>`. Use the shared `--icon-size` and `--icon-stroke` properties and override them locally as needed. Give icon-only controls an accessible name. Keep the custom Disher symbol and use `RatingStars.svelte` for rating graphics.
- Use npm for dependency changes and commit the updated lockfile. Keep Drizzle SQL migrations in Git alongside schema changes.

## Testing

- Use Playwright for browser flows such as email-link sign-in, publishing, and public recipe discovery. Assert user-visible outcomes.
- Use Vitest for focused application logic such as ingredient quantity validation and publication rules. Exercise behavior through the module’s public interface.

## Agent skills

### Issue tracker

Track Disher’s issues and specs in `poppa/disher2` on GitHub. See [Issue tracker](docs/agents/issue-tracker.md).

### Triage labels

Use the canonical Matt Pocock triage labels. See [Triage labels](docs/agents/triage-labels.md).

### Domain docs

Disher has a single domain glossary at the repo root. See [Domain docs](docs/agents/domain.md).
