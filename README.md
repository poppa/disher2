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

## Landing page and profile

### Navigation and sign-in

The public landing page at `/` shows the same recipes to visitors and signed-in accounts. The Disher logo links home. The header includes **Browse recipes** for the full catalog at `/recipes` and a link to `/profile` labeled **Sign in** for visitors or **Profile** for signed-in accounts.

Visitors can request an email link at `/profile`. Successful sign-in links open the account view, and failed links return to the sign-in form with an error. Both views use `/profile`. Signed-out visitors opening **Favorites** also go to `/profile`. Signing out returns to `/`.

### Landing page listings

1. **Featured recipes** includes every promoted recipe, highest priority first. For equal priorities, the recipe first published more recently comes first. The top recipe appears as the [landing page hero](#landing-page-hero). Any remaining promotions appear in order under **More featured recipes**.
2. **Latest recipes** shows up to 10 recipes in descending order of first publication. It excludes all featured recipes, including the hero.

Both sections break ties in first publication time alphabetically by title. Each recipe appears only once. Hide empty sections and their headings. With no promotions, the page starts with **Latest recipes**. With no published recipes, it shows “No published recipes yet.”

### Landing page hero

The hero sits directly below the header. It carries a small **Featured** label, the category, full recipe title, description preview and [public rating summary](#public-rating-summary). The entire hero is one link to the recipe, with a visible **View recipe** cue and a single keyboard focus stop.

- Show up to three lines of the description, ending with an ellipsis if truncated. Omit an empty description. The recipe page shows the full text.
- Below `40rem`, the hero spans the viewport edge to edge. Show a 4:3 crop above a separate text panel.
- At `40rem` and wider, align the hero’s outer edges with the recipe grid. On hover, the hero border uses the same accent color as the recipe cards. A centered crop of the web-sized cover fills the area inside the border. Place the text on the left over a dark gradient that keeps the text and stars legible even on bright photos.
- A recipe without a cover keeps its place. Use a full-width panel with the two-tone Disher symbol and the same recipe details.

### First publication

Disher records when a recipe first goes public. Edits, promotion changes, unpublishing, and republication preserve that time. A draft stays off the landing page until it is published.

Earlier versions recorded only the last saved time. The upgrade uses that time once to estimate first publication for existing published recipes and drafts that retain a public slug from an earlier publication. A draft with no evidence of past publication gets its first publication time when it goes live.

### Managing promotions

Only Editors and Admins can promote a published recipe, including their own. They can change the priority or remove a promotion created by any Editor or Admin. These controls are on the published recipe page and save independently of recipe edits.

Each recipe can have one active promotion. Priority is a whole number from 1 to 100 and defaults to 1. Only Editors and Admins see the number. **Remove promotion** ends the promotion, and the recipe becomes eligible for **Latest recipes** again.

A promotion stays active until someone removes it or the recipe is unpublished. Republishing restores eligibility for **Latest recipes** at the original first publication time. An Editor or Admin must promote the recipe again for it to appear in **Featured recipes**.

## Recipe links, images, and ingredient groups

### Recipe slugs

- Published recipe links use a slug, such as `/recipes/beetroot-tartar`. Slugs use lowercase ASCII letters, digits, and hyphens. The suggestion converts accented letters where possible, so `ärtsoppa` becomes `artsoppa`.
- In drafts, the suggested slug follows the title until the recipe owner or an Admin customizes it. Disher reserves a slug when it goes live. If a generated slug is taken, Disher adds a numbered suffix such as `-2`. If a custom slug is taken, the editor asks for a different one. `drafts` and UUID-shaped values are reserved for routing.
- The recipe owner and Admins can explicitly rename a slug after first publication. Title edits keep the current slug. While a recipe is published, its UUID link and all previous slugs redirect directly to its current slug. Every slug that has gone live stays reserved for that recipe, including after permanent deletion. Its public URLs return 404 while the recipe is a draft or after it is deleted.
- The upgrade assigns slugs to recipes that are already published. Recipes keep their internal UUIDs.

### Recipe images

- Images are optional. Disher accepts JPEG, PNG, and WebP uploads of up to 10 MiB per file, with up to 12 images per recipe.
- **Manage images** opens in the same tab as the saved recipe’s editor. **Back to recipe editor** restores unsaved edits if the recipe is still at the same revision. Gallery actions save independently of the recipe text.
- Recipe owners and Admins can manage images, and Editors can manage images on other people’s published recipes. Uploads, reordering, cover selection and alt text changes save on success. Removing an image requires inline confirmation.
- The cover image supplies the card thumbnail, the initial main photo on the recipe page and the landing page hero when the recipe leads **Featured recipes**. The first image in gallery order serves as the cover when no cover is set or the selected cover is removed.
- The local image directory defaults to `.data/recipe-images`. Set `RECIPE_IMAGE_DIR` to configure another directory outside the public static assets. PostgreSQL holds each image’s recipe association, order, optional alt text, and cover selection. Disher serves generated thumbnail and web-sized images with embedded metadata removed. Image access follows the recipe’s permissions, including draft privacy after unpublishing.
- The Node startup command sets a request body limit that accommodates a 10 MiB file and multipart form overhead. Set `BODY_SIZE_LIMIT` to override it. [SvelteKit Node adapter](https://svelte.dev/docs/kit/adapter-node#BODY_SIZE_LIMIT)

#### Viewing the recipe gallery

Each visit to a published recipe starts with its cover as the main photo. With no images, omit the photo area. With one image, show the full photo without thumbnails.

- With two or more images, fill the gallery frame with a centered crop of the main photo. Keep the frame size stable when switching between portrait and landscape photos. Show every thumbnail, including the cover, in saved gallery order and let them wrap below the frame.
- Clicking or tapping a thumbnail replaces the main photo in place. The choice lasts only for the current page view. The recipe URL, saved cover, gallery order, listing cards and landing page hero stay unchanged. The main photo has no separate larger view.
- Use a button for each thumbnail. Readers can Tab between buttons and select one with Enter or Space. Keep focus on the activated button. Give each button an accessible name using the image description or its position in the gallery. Mark the displayed photo’s thumbnail with a distinct border and expose its selected state to screen readers.
- Keep the current photo visible while another loads. Only the most recent choice may replace it. Update the main photo, its alt text and the selected thumbnail together when the image is ready. If loading fails, keep the current photo and selection, show a short message and let the reader try again.

### Ingredient groups

- A recipe can have optional, single-level named groups such as Dough and Filling. Each ingredient belongs to one group or to the ungrouped list. The recipe owner and Admins can edit groups, and Editors can edit them on other people’s published recipes.
- Ungrouped ingredients appear first. Authors can order the named groups and the ingredients within each section. Existing recipes start with their ingredients ungrouped in the same order. Removing a group returns its ingredients to the ungrouped list in their relative order.
- Drafts can contain empty groups. Published recipes display named groups that contain ingredients. The publication requirement of at least one ingredient applies across the whole recipe.

## Tags, ingredient annotations, favorites, and ratings

### Recipe tags

- Recipes can have optional, reusable tags, including names with more than one word. Matching ignores case and accents, trims surrounding whitespace, and treats runs of whitespace as a single space. The first published use sets the tag's displayed spelling and capitalization. Entering `cafe` can reuse a tag displayed as `Café`.
- Disher reuses exact matches and suggests closely similar existing tags for possible typos. An author can choose a suggestion or explicitly create a distinct tag. Shared suggestions draw from tags currently used on published recipes. Draft-only tags are visible in their drafts under the existing draft permissions.
- Visitors can select a tag on a published recipe to browse other published recipes with that tag. Browse recipes can combine one tag filter with title search and category. Authors correct tags by editing the tags assigned to the recipe.

### Ingredient annotations

Each ingredient entry can have an optional plain-text annotation, such as “at room temperature” for 200 g of butter. Published recipes show the annotation alongside that entry’s name and quantity. Tags and annotations follow the existing recipe editing rules, including Editor access on other people’s published recipes.

### Favorites and ratings

- Signed-in accounts can favorite and unfavorite published recipes, including their own. Each account’s private **Favorites** page shows saved recipes alphabetically by title. Favoriting and rating are separate actions.
- A compact **Save** button and **View Favorites** link share a centered row below the recipe metadata, separated by a vertical divider. When the recipe is saved, the outlined heart fills and the label changes to **Saved**. Press it again to remove the recipe from Favorites. The controls stay in the recipe header even when there’s no metadata.
- A signed-in account can give a published recipe one current rating from 1 to 5 in half-point increments, including its own recipes. The person can change or remove their rating and see their own score.
- Individual ratings are private to the accounts that submitted them. Everyone can see the rating summary for a published recipe.
- Unpublishing hides the recipe from Favorites lists and public view. Previously saved favorites and ratings become visible again when the recipe is republished. Permanent deletion removes both.

#### Public rating summary

Show the same read-only summary in the landing page hero and near the title on the published recipe page. Keep ordinary recipe cards free of ratings.

Display five gold stars alongside the one-decimal average and rating count. Round the displayed average to the nearest half star for the graphic only. Fill stars from the left and outline the unfilled stars. For example, 4.2 shows four full stars and one outline, while 4.3 shows four full stars and one half-filled star. With no ratings, show five outlines and **No ratings yet**.

#### Your rating

Signed-in readers rate a recipe with five interactive stars below the instructions. Start with their saved rating or five outlines if they have none. Show the score beside **Your rating**.

- Clicking or tapping the left half of the fourth star selects 3.5 and the right half selects 4. Apply this pattern across the row, with the entire first star selecting the minimum score of 1. Arrow keys move in half-point steps between 1 and 5.
- Clicking, tapping or choosing a score with the keyboard saves it immediately. If the reader changes their choice quickly, the last choice wins. Hovering only previews a score.
- **Remove rating** clears the saved rating and returns the control to five outlines. The public summary updates after a successful change. Without JavaScript, use **Save rating** to submit a selection.

## Access

Anyone can sign up as a User. Signup and sign-in use a link sent by email. Admins assign Editor and Admin roles to existing accounts.

| Who | Capabilities |
| --- | --- |
| Visitor | Browse, search, and view published recipes without signing in. |
| User | Create, edit, publish, and unpublish their own recipes, and delete their own drafts. |
| Editor | Use all User capabilities, edit other people’s published recipes, and manage promotions for any published recipe. |
| Admin | Access every feature, including managing roles and categories. |

## Shared ingredient list

The long-term goal is to let authors select an ingredient from a shared list, enter a custom ingredient name, or save a custom ingredient to the shared list for reuse.

## Layout and themes

The same themes and responsive layout rules apply to all pages, including sign-in, recipe editing and Admin tools.

### Brand and palette

The header uses the two-tone symbol from [the favicon](graphics/logo-favicon.svg) in both themes. The outer mark uses Disher’s primary magenta (`#B43F97`) and the inner circle uses pink (`#E770AB`). The **Disher** wordmark uses the theme’s main text color. Use Georgia for headings and the system sans-serif font for body text and controls.

![Light and dark palettes side by side, showing the Disher mark, recipe text, links and primary buttons. The table gives the colors for each role.](docs/palette.svg)

| Role | Light | Dark |
| --- | --- | --- |
| Page background | Warm paper `#FFF9F5` | Deep plum `#1B141D` |
| Cards and form panels | White `#FFFFFF` | Plum `#2A202C` |
| Main text | Ink `#281E28` | Soft white `#FFF7F8` |
| Secondary text | `#695766` | `#CDBDCB` |
| Links and focus rings | Herb green `#216951` | Mint `#9CDEC0` |
| Primary button | Magenta `#B43F97` | Pink `#E770AB` |
| Primary button text | White `#FFFFFF` | Ink `#281E28` |
| Rating star fills and outlines | Deep gold `#996400` | Bright gold `#FFD166` |

Use bright gold `#FFD166` over the hero’s dark photo gradient in both themes. Maintain at least 3:1 contrast between the stars and the background immediately behind them.

### Icons

Use [Lucide for Svelte](https://lucide.dev/guide/svelte) (`@lucide/svelte`) for interface icons. Keep the two-tone Disher symbol for the logo, favicon, and recipe placeholders. Icons inherit the surrounding text color. Shared `--icon-size` and `--icon-stroke` properties in `src/app.css` keep icons consistent across themes. Components can override these values locally.

Keep the accessible name on the link or button when an icon is decorative. `RatingStars.svelte` draws the public score and the personal rating using the same full, half-filled, and outlined stars.

### Theme and navigation

The header keeps the Disher brand, **Browse recipes**, **Sign in** or **Profile**, and the theme button on one row. Below `40rem`, the two navigation links and the theme button appear as three outlined circles, each 36 × 36 CSS pixels. From `40rem`, the links expand to include their labels beside the icons inside the same rounded border. Each link keeps its title and accessible name at every width.

The theme button stays circular and icon-only. Each click, tap, Enter or Space press advances one step through **System → Light → Dark → System**. The icon shows the current preference. The button’s `title` attribute and accessible name identify both the current preference and the next choice.

| Preference | Icon | Title and accessible name |
| --- | --- | --- |
| System | Monitor | System theme. Switch to Light |
| Light | Sun | Light theme. Switch to Dark |
| Dark | Moon | Dark theme. Switch to System |

**System** is the default. It follows device changes immediately and keeps the monitor icon in either palette. A browser cookie remembers a manual choice across visits, sign-ins and sign-outs. Disher renders the selected theme before the page first appears and renews the cookie for a year on each visit. Choosing **System** clears the override.

### Responsive layout

Center the page within a maximum width of `75rem`. Use the same card grid for **More featured recipes**, **Latest recipes**, **Browse recipes** and **Favorites**, keeping the existing order within each section.

| Viewport width | Cards per row | Recipe instructions |
| --- | --- | --- |
| Mobile, below `40rem` | 1 | Ingredients above steps |
| Tablet, from `40rem` to below `64rem` | 2 | Ingredients above steps |
| Desktop, `64rem` and wider | 3 | Ingredients on the left, steps on the right |

- **Recipe cards** show a 4:3 crop of the cover above the linked title and category. When a recipe has no photo, use a subtle two-tone Disher symbol on a plain background in the same space.
- **Browse recipes** keeps title search and active filters visible above the cards. The category tree expands and collapses there.
- **Recipe pages** limit the height of the main photo. See [Viewing the recipe gallery](#viewing-the-recipe-gallery) for cropping, thumbnail layout and selection.
- **Preparation steps** appear as numbered circles connected by a vertical line. Anyone can check or uncheck a step by selecting its circle or instructions, or by pressing Space with the checkbox focused. Completed steps show a check mark and slightly dimmed text. Progress lasts only for the current recipe view.
- **Recipe metadata** groups the available yield, prep time and cook time on a tinted background. Each accent-colored label starts with an icon. Below `24rem`, each detail gets its own row.
- **Ratings and promotion controls** share a lightly tinted footer that reaches both sides and the bottom of the recipe panel. Keep the priority label, number field and promotion actions in one compact row. Place the two groups side by side when space allows and stack them on smaller screens.
- **Sign-in, profile, recipe editor and Admin panels** span the full content width from `40rem` and run edge to edge on phones. Stack fields and actions on phones, with the [recipe editor layout](#recipe-editor-and-image-management) keeping related controls together where they fit. Keep draft and management lists compact.

Long content wraps without horizontal page scrolling. Body text needs at least 4.5:1 contrast against its background. Focus rings and essential control edges need at least 3:1 contrast against their surroundings. Standalone tap targets measure at least 44 × 44 CSS pixels, except for the two header navigation links and theme button, which use a 36 × 36 CSS pixel minimum.

### Recipe editor and image management

**New draft**, **Edit draft** and **Edit recipe** share one editor. **Manage images** uses the same styling and saves each gallery change independently.

#### Sections and fields

Keep the recipe on one scrolling page with clear headings for **Recipe details**, **Recipe tags**, **Ingredients** and **Preparation steps**. Give each section and the separate image upload form the same 9% herb-green or mint tint as the recipe metadata. Separate repeated items with space and thin dividers. Give inputs, selects and text areas strong borders, white backgrounds in light mode and deep plum backgrounds in dark mode. Keep labels visible above fields.

- Group **Yield**, **Prep time** and **Cook time** on one row where space allows.
- On wide screens, place **Name**, **Quantity type**, **Amount** and **Unit** on one row, with **Ingredient group** and **Annotation** below. Show Unit only for measured quantities and the group selector only when groups exist.
- On phones, give Name and Annotation the full width. Keep Amount and Unit together when they fit. Stack other fields as needed.

#### Adding, moving and removing items

Changes to ingredients, groups, steps and tags take effect when the author saves or publishes the recipe.

- Use compact, lightly tinted buttons with a plus icon and text for **Add ingredient**, **Add ingredient to group**, **Add group** and **Add step**. Let the buttons fit their labels.
- Place **Add group** beside the **Ingredients** heading. Center **Add ingredient** and **Add ingredient to group** between divider lines at the end of their respective lists.
- Place neutral up and down arrows and a separate red trash icon beside each ingredient, group and step heading. Use Lucide icons, descriptive titles and accessible names. Keep 44 × 44 CSS pixel tap targets on phones too.
- Hide both arrows for a single item in a list. For longer lists, show both and disable unavailable directions. Apply this to ingredients within each group or the ungrouped list, groups, steps and images.
- Focus the first field of a new ingredient, group or step. Keep focus with the item after moving it. After removal, focus the nearest remaining item or the corresponding Add button. Removing a group still [preserves its ingredients](#ingredient-groups).
- Show assigned tags as chips that wrap onto additional lines. Give each chip an × and an accessible name such as **Remove Weeknight dinner**. Tapping anywhere on a chip removes the tag. Distinguish suggestions from the action to create a new tag.

#### Saving and feedback

Keep a compact action bar at the bottom of the viewport while the recipe editor is in view. Use a solid brand-colored **Save draft** or **Save changes** button and an outlined **Publish recipe** button when publication is available. Keep **Unpublish recipe** and **Delete draft** separate at the end of the form.

On phones, show **Save** and **Publish** on one row with their full accessible names. Allow wrapping at high zoom. Keep focused fields visible above the bar. If the bar would obscure a field, let it scroll with the form.

Use a strong accent focus ring and distinct hover and disabled states. Pair feedback text with an icon. Show draft save confirmation beside Save and gallery feedback near the affected controls. Place errors beside the relevant field or section when identifiable. Bring form-wide warnings, including a newer saved version, into view at the top.

#### Manage images

Keep [gallery actions](#recipe-images) independent of the recipe Save bar. Make **Add image** the prominent upload action. Place each thumbnail beside its alt text and controls on wide screens and above them on phones. Use compact reorder arrows and labeled **Save alt text** and **Set as cover** buttons.

Show a **Cover image** badge on the active cover. When the first image supplies the cover automatically, add “First image used automatically” and keep **Set as cover** available so the author can retain that cover after reordering.

Keep **Remove image** separate from the arrows. Open one inline confirmation at a time beside the thumbnail, with a permanent-removal warning, **Confirm removal** and **Cancel**. Only **Confirm removal** deletes the image. Cancel or Escape closes the confirmation and returns focus to **Remove image**.

## Technical stack

| Area | Choice |
| --- | --- |
| Application | One full-stack SvelteKit app in TypeScript, using SvelteKit’s Node adapter. |
| Forms | SvelteKit’s `enhance` handles POST forms through Svelte attachments. The same server actions accept native form submissions. Recipe search uses GET so filtered results have shareable URLs. |
| Interface icons | [Lucide for Svelte](#icons) with individual icon imports. |
| Runtime and dependencies | Node.js LTS and npm with a checked-in lockfile. |
| Formatting and linting | Prettier with the Svelte plugin formats the code. ESLint checks JavaScript, TypeScript, and Svelte. |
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

Open [Disher](http://127.0.0.1:5177), select **Sign in**, request a sign-in link, and open the email in the [Mailpit inbox](http://127.0.0.1:8025). The first sign-in creates a User account. PostgreSQL uses port `55432` on the host. Hosting decisions can wait until a public release is planned.

Open **Browse recipes** to explore the public list without signing in. Search matches partial titles using the database's case rules. Choose a category to include its recipes and those in its subcategories. Searching within a category keeps that category selected.

After signing in, open **Recipe drafts** to start a draft or resume one you own. You can save the draft as you go, including partly entered ingredients and steps. Enter prep and cook times in whole minutes when you have them.

Save the draft, choose a category, and select **Publish recipe** when the recipe is ready. The published page opens at a stable link that visitors can use without signing in.

Open **Published recipes** under **Recipe drafts** or select **Edit recipe** on the published page to make corrections. Valid changes go live at the existing link. Select **Unpublish recipe** to return the last saved version to draft. You can republish it at the same link or delete the draft permanently. Admins can manage every recipe and see its owner in the recipe lists.

Editors can open someone else’s published recipe from **Browse recipes** and select **Edit recipe**. The recipe owner and Admins control publication and can access the draft.

To run the Node adapter build, stop the dev server and run `npm run build` followed by `npm start`.

### Formatting and linting

Use the project’s local Prettier installation for format on save, including `.svelte` files. Enable ESLint diagnostics for TypeScript and Svelte. The repository provides both configurations, so you can keep your personal editor settings for other projects.

Prettier uses two spaces, an 80-column print width, single quotes, trailing commas, and semicolons only where required. See [`.prettierrc`](.prettierrc) for the shared settings.

Run `npm run format` to format the project or `npx prettier --write src/app.css` to format a single file. The formatter skips Markdown, the npm lockfile, migrations, and generated output.

### Checks

Run `npm run format:check` to check formatting without writing files, `npm run lint` for ESLint, and `npm run check` for Svelte and TypeScript diagnostics.

Run the browser tests with PostgreSQL and Mailpit running. Use `npm run test:e2e` to create, migrate, and remove a disposable database on the configured PostgreSQL instance. Sign-in emails for uniquely addressed test accounts appear in Mailpit.

```sh
npm run format:check
npm run lint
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

Open **Profile** and reload the page to see **Manage account roles**. Find another account by its email address and assign Editor or Admin. The bootstrap command applies while the database has zero Admins. Use the role management page for subsequent assignments.

Open **Manage categories** to create a top-level category or choose a parent for a subcategory. Select a category in the tree to rename it, move it, or delete it once it is empty.

See the [glossary](GLOSSARY.md) for shared terminology and [AGENTS.md](AGENTS.md) for styling and coding conventions.
