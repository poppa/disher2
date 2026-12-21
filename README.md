# Disher

Disher is a recipe site where people can share cooking instructions and anyone can read published recipes.

## Recipes and categories

A recipe needs a title, at least one ingredient, at least one preparation step, and one category to be published. Steps are ordered. The description, yield, prep time, and cook time are optional.

Authors type ingredient names. Ingredient quantities can be measurements such as 15 g of salt or 3 dl of veal stock, counts such as 2 eggs, or qualitative amounts such as salt to taste. For measurements, authors can enter fractions or decimals and choose from a common list of units including g, dl, tsp, and tbsp.

Authors can assign a recipe to any existing category. Browsing a category includes published recipes assigned to it and to any of its descendants. A recipe assigned to Pasta also appears when browsing its parent category, Main course.

Admins can create, rename, and reorganize categories. An Admin can delete a category only if it has no assigned recipes, including drafts, and no subcategories.

## Recipe lifecycle

- Authors can save incomplete recipes as drafts. Drafts are visible only to their owners and Admins.
- Recipe owners can publish directly. Saving an edit to a published recipe updates it publicly right away. The edited recipe must still meet the publication requirements.
- Recipe owners and Admins can unpublish recipes. Unpublishing returns a recipe to draft and removes it from public view, browsing, and search.
- Recipe owners and Admins can delete drafts. A published recipe must be unpublished before it can be deleted.

## Public discovery

Visitors can open published recipes, browse the recipe list and categories, and search by title. A recipe keeps the same public link when its title changes or when it is unpublished and later republished. The link shows the recipe to visitors only while it is published.

## Access

Anyone can sign up as a User. Signup and sign-in use a link sent by email. Admins assign Editor and Admin roles to existing accounts.

| Who | Capabilities |
| --- | --- |
| Visitor | Browse, search, and view published recipes without signing in. |
| User | Create, edit, publish, and unpublish their own recipes, and delete their own drafts. |
| Editor | Use all User capabilities and edit other people’s published recipes. |
| Admin | Access every feature, including managing roles and categories. |

## Shared ingredient list

The long-term goal is to let authors select an ingredient from a shared list, enter a custom ingredient name, or save a custom ingredient to the shared list for reuse.

## Technical stack

| Area | Choice |
| --- | --- |
| Application | One full-stack SvelteKit app in TypeScript, using SvelteKit’s Node adapter. |
| Runtime and dependencies | Node.js LTS and npm with a checked-in lockfile. |
| Data | PostgreSQL with Drizzle and versioned SQL migrations checked into Git. |
| Authentication | Better Auth handles email-link signup, sign-in, and sessions. Accounts and sessions live in the app’s database. |
| Email | Mailpit captures sign-in emails locally. Resend is the delivery provider for future real email, using a verified sending domain. |
| Testing | Playwright for browser flows and Vitest for focused application logic, both included in the initial app scaffold. |

## Local development

Use Node.js 24 LTS and Docker Compose. On a fresh checkout, copy `.env.example` to `.env` and set `BETTER_AUTH_SECRET` to the output of `openssl rand -hex 32`.

```sh
npm ci
docker compose up -d --wait
npm run db:migrate
npm run dev
```

Open [Disher](http://127.0.0.1:5177), request a sign-in link, and open the email in the [Mailpit inbox](http://127.0.0.1:8025). The first sign-in creates a User account. PostgreSQL uses port `55432` on the host. Hosting decisions can wait until a public release is planned.

Open **Browse recipes** to explore the public list without signing in. Search matches partial titles using the database's case rules. Choose a category to include its recipes and those in its subcategories. Searching within a category keeps that category selected.

After signing in, open **Recipe drafts** to start a draft or resume one you own. You can save the draft as you go, including partly entered ingredients and steps. Enter prep and cook times in whole minutes when you have them.

Save the draft, choose a category, and select **Publish recipe** when the recipe is ready. The published page opens at a stable link that visitors can use without signing in.

Open **Published recipes** under **Recipe drafts** or select **Edit recipe** on the published page to make corrections. Valid changes go live at the existing link. Select **Unpublish recipe** to return the last saved version to draft. You can republish it at the same link or delete the draft permanently. Admins can manage every recipe and see its owner in the recipe lists.

Editors can open someone else’s published recipe from **Browse recipes** and select **Edit recipe**. The original owner and Admins control publication and can access the draft.

To run the Node adapter build, stop the dev server and run `npm run build` followed by `npm start`.

### Checks

Run the browser tests with PostgreSQL and Mailpit running. Use `npm run test:e2e` to create, migrate, and remove a disposable database on the configured PostgreSQL instance. Sign-in emails for uniquely addressed test accounts appear in Mailpit.

```sh
npm run check
npm test
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium --only-shell
npm run test:e2e
```

### First local Admin

Sign in through Mailpit, then promote that account using its email address:

```sh
npm run admin:bootstrap -- you@example.test
```

Reload Disher and open **Manage account roles**. Find another account by its email address and assign Editor or Admin. The bootstrap command applies while the database has zero Admins. Use the role management page for subsequent assignments.

Open **Manage categories** to create a top-level category or choose a parent for a subcategory. Select a category in the tree to rename it, move it, or delete it once it is empty.

See the [glossary](GLOSSARY.md) for shared terminology and [AGENTS.md](AGENTS.md) for styling and coding conventions.
