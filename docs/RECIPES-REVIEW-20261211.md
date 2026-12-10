# Recipe branch review — 2026-12-11

Reviewed `origin/claude/myeongga-recipes` at `47fb3f5`, based on `3ef1fc2`.
Review workspace: `codex/myeongga-recipes-review`. The original workspace and its uncommitted changes were preserved.

## Verified

- `npm ci` completed.
- `npm test`: 100 passed, 0 failed (61.05 seconds). This includes six recipe tests covering costs, references/cycles, archive/restore/history, kitchen projection and access control.
- Fresh isolated local configuration (`myengga-local`) and local D1 migrations 0001–0006 applied successfully. No production records or credentials were copied.
- `npm run deploy:check` completed with `--dry-run: exiting now`. No deployment or push.
- Actual local browser loaded `/admin/recipes`, menu search, Galbijjim editor, S/L sections and ingredient row insertion.

## Findings requiring correction before merge

1. Mobile editor overflow: at a 390px viewport, adding an S ingredient row produced document width 634px and a 573.44px ingredient row. Its right edge reached 620.23px. Quantity, note and remove controls extend beyond the viewport. `dist/recipes-admin.html` fixes `.rc-line` to five columns with minimum widths and has no narrow-screen override.
2. Black theme readability: `.rc-editor` uses a translucent white background with inherited light text. In the actual mobile screenshot, labels and headings were faint on gray; `.rc-cost` is also hardcoded gray. Use theme-aware surfaces/text for this new screen.
3. Local main cannot fast-forward to origin/main: local main `bf91f9a` has three commits absent upstream and is seven commits behind `3ef1fc2`. A read-only merge preview against the recipe branch reports conflicts in `dist/admin.html`, `dist/admin.js`, `dist/fonts/print/README.md`, `dist/fonts/print/sources.json`, and `server/worker.mjs`. Preserve existing kitchen account/printing/manual work when resolving.

The provided instruction requires asking before further existing-code/structure changes. No fixes or merge were performed pending that confirmation. Only this review document was added.

## Still pending

- Correct the recipe editor mobile layout and Black/White theme styling, then verify at 390px and tablet width.
- Full browser save workflow: two ingredients, prep, S/L costs and copy, archive/restore, referenced-ingredient rejection, image chooser/upload, history.
- Actual order-account browser login, four-language switching, printing and response inspection. Kitchen price projection and staff access were covered by automated fixtures, not a real browser login in this review.
- Resolve main divergence/conflicts in an isolated integration branch, test the combined result, and merge only once it is reviewable and approved under the supplied rule.
- Push, production migration and production deployment remain owner-only and were not run.

Local logs: ignored `output/recipes-review/npm-test.log`, `db-local.log`, `deploy-check.log`. The first sandboxed local migration attempt failed to bind a loopback port; the subsequent permitted local run succeeded. No secrets are included here.
