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

Anyone can sign up as a User. Admins assign Editor and Admin roles to existing accounts.

| Who | Capabilities |
| --- | --- |
| Visitor | Browse, search, and view published recipes without signing in. |
| User | Create, edit, publish, and unpublish their own recipes, and delete their own drafts. |
| Editor | Use all User capabilities and edit other people’s published recipes. |
| Admin | Access every feature, including managing roles and categories. |

## Shared ingredient list

The long-term goal is to let authors select an ingredient from a shared list, enter a custom ingredient name, or save a custom ingredient to the shared list for reuse.

## Project status

The initial product scope is agreed. The programming language, database, and other implementation choices are open.

See the [glossary](GLOSSARY.md) for shared terminology and [AGENTS.md](AGENTS.md) for agent guidance.
