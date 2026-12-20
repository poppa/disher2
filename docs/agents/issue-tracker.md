# GitHub issue tracker

Track Disher’s issues and specs in `poppa/disher2` with the `gh` CLI. Use `--repo poppa/disher2` on issue and pull request commands. Confirm the target with `gh repo view --repo poppa/disher2 --json nameWithOwner` before publishing a ticket. [Disher issues](https://github.com/poppa/disher2/issues)

## Issue operations

- Create an issue with `gh issue create --title "..." --body-file <path>`.
- Read an issue with `gh issue view <number> --json number,title,body,labels,comments`.
- Find issues with `gh issue list` and the relevant `--state` and `--label` filters.
- Add a sub-issue with `gh issue create --parent <parent> ...` or `gh issue edit <parent> --add-sub-issue <child>`. If sub-issues are unavailable, add `Part of #<parent>` to the child issue body.
- Use native issue dependencies with `gh issue create --blocked-by <n>,<n> ...` or `gh issue edit <child> --add-blocked-by <blocker>`. If native dependencies are unavailable, record them as `Blocked by: #<n>, #<n>` at the top of the child issue body.
- Count open blockers with `gh issue view <n> --json blockedBy --jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`. A ticket is unblocked when every blocker is closed.
- Add or remove labels with `gh issue edit <number> --add-label "..."` and `--remove-label "..."`.
- Comment with `gh issue comment <number> --body-file <path>`. When closing an issue, post the explanation first, then run `gh issue close <number>`.

When a skill says to publish to the issue tracker, create a GitHub issue. When it asks for a ticket, read the issue and its comments.

## Pull requests as a triage surface

**PRs as a request surface: no.**

If this setting is changed to `yes`, use the same labels and states for external pull requests. Read the PR body, comments, and diff with `gh pr view <number>`, `gh pr view <number> --comments`, and `gh pr diff <number>`. GitHub shares one number space for issues and pull requests.

## Wayfinding operations

- Use one issue labelled `wayfinder:map` for the map. Keep notes, decisions, and open questions in its body.
- Link each ticket as a sub-issue and use its `wayfinder:<type>` label. The types are `research`, `prototype`, `grilling`, and `task`.
- List open, unassigned children in map order, then check their blockers. Use `gh api --paginate repos/poppa/disher2/issues/<map>/sub_issues` for native sub-issues. When using the fallback, track children in a task list in the map issue and read their issue bodies for parent and blocker references.
- Claim a ticket with `gh issue edit <number> --add-assignee @me` before starting work.
- Resolve a ticket by commenting with the answer, closing it, and linking the decision in the map.
