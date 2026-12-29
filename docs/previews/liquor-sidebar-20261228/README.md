# Liquor management and category navigation

Base: c01c0cc. Includes the previously approved shared ERP presentation.

## Scope

Seven collapsible categories preserve the existing destinations and labels. The owner subsequently requested Liquor management directly after Inventory, increasing the sidebar from 30 to 31 destinations. Browser-local category state is retained; the current category remains open. Desktop and the mobile drawer use the same navigation. Search indexes collapsed destinations, including the recipe link and liquor page. Existing authentication is unchanged: site-administrator session required, ordinary order staff/cashier sessions do not grant site-admin access. There are no distinct per-menu administrator roles in the current application.

Categories: Orders & Bookings (today, orders, kitchen, bookings, customers); Restaurant Operations (tables, service, checklists, translate, textprint); Menu & Stock (menu, promotions, recipes link, inventory, liquor); Sales & Accounting (sales, profit, control, documents); Staff (employees, workforce, attendance, payroll); Website (pages, hero, bannergallery, magazine, stats); Settings & Help (settings, backups, manuals).

The checklist notice is shown only in the checklists section. Existing stock warnings remain separate.

## Source review

Owner PDF has three pages: December daily sales matrix, product summary and ranking dashboard, covering 22 drinks. The source has inconsistent totals (2597 vs 2574), incorrect beer classifications and no confirmed opening stock or year. Only names are used as a configurable catalogue; no historical quantities or assumed opening balances are imported. No macros or instructions from the source were executed.

## Liquor ledger

Admin-only /api/admin/liquor uses existing company/site-scoped pos_records and GMP revisions/audit: liquor_item, liquor_entry; liquor_guard entries serialize stock mutations. No schema migration, new resource, secret or environment variable is required. Opening stock is explicit; receipts, sales, other use and waste retain effective date, recording timestamp and actor. Entries are corrected by reasoned void, retaining originals. Retry IDs, server validation, running historical balance validation and atomic concurrency guards prevent duplicate entries and overselling. Units are bottles or cans; quantities support three decimals. Changing a unit after recording history is refused.

Filters: year, month, day, drink. Reports: current stock as of Bangkok today, brought forward, period receipts/sales/use/waste, closing stock, last use, daily calendar average, ranking/share, daily sales matrix, CSV, landscape A4 print/PDF preview. Mobile uses labelled cards and per-day details rather than squeezing a wide matrix. This is an independent manual liquor ledger; POS orders are not automatically deducted and existing recipe inventory is unchanged.

## Evidence

- Clicked all original 29 section buttons plus recipe link; correct active section/title and no status errors. Clicked the new liquor destination via collapsed-menu search; category opens and active state is liquor. /admin has 31 unique destinations.
- Category names checked in KO/TH/EN. White/dark desktop and 390px drawer checked. Drawer targets >=44px; mobile liquor action buttons 48px; no document-level horizontal overflow at 390px.
- Checklist notice absent in profit and present in checklists.
- Local browser: recorded opening 10, sale 2 -> current/closing 8; last-use date, daily sale 2, and print iframe agreed. Both QA entries were voided afterward. No production test data written.
- Screenshots: desktop/mobile navigation, dark navigation, desktop/mobile liquor.
- Five new tests pass: exact destinations/translations, balances/dedup/void audit, historical/leap dates, concurrent overselling/company separation, unauthenticated and ordinary staff denial.
- Full suite: 389 tests, 378 pass, 11 fail. All 11 failure names reproduced on untouched c01c0cc in /tmp/myeongga-c01-baseline (34 selected tests: 23 pass, 11 fail). Existing failures cover stale contrast source hashes, menu PDF/photo manifests, print width, footer localization and the galleryView stub in a loading test. No claim of a fully green suite.
- Production write workflows, physical printer output, and multiple real admin identities are not exercised. Production validation is read-only after deployment.

## Three-sheet reports, history and shared form follow-up

Subsequent owner instructions extend this release:

- Generic administrator entry dialogs use the liquor form's header, aligned two-column fields and 44px controls; mobile becomes one column. Existing form elements, submit handlers and print document internals are preserved. Supplier and employee forms were visually inspected without saving any operational data.
- The owner confirmed the original report is December 2026 and authorized importing its actual values. A validated month source was registered in the existing production company/site with GMP audit. The private source JSON and actual exported workbook remain outside Git. Original daily values are preserved; inconsistent written totals are recorded and recalculated. Source entries explicitly have no stock effect because the file contains no opening stock/receipt balances. Dates after Bangkok today are marked when present.
- Source workbook views are now separate: daily matrix, product monthly summary, sales dashboard. The dashboard is at the top and opens by default; TOP 10 is no longer below the stock list. Excel export contains those three sheets and a native bar chart on the dashboard. Integrated landscape printing includes all sheets and the ranking graph.
- Added category/name/period filters and sorting by name/sales/stock/last use. Each drink has Analysis and History actions. Daily/monthly sales trends, weekday sales, use/waste ratios and estimated stock coverage use the selected data; unknown stock/coverage stays uncalculated. Histories show effective date, recorded time/actor, before/after balance, note, source and void status; lists paginate 20 entries while exports retain all matching records.
- Opening/current stock is not synthesized from sales-only data. POS auto deduction remains outside this manual ledger. Per-period averages use the full selected calendar period, matching the source sheet's calculation convention.
- Local verification: category filtering, sales sorting, per-drink historical source rows, graphs, all-three-sheet print iframe. Real browser Excel download was parsed independently: three sheets and one native chart with source-backed ranking data. Mobile 390px has no document-level horizontal overflow.
- New and relevant regression tests: 26 pass, including source idempotency/reconciliation, category/name consistency, historical running balances and three-sheet workbook safety. Earlier full-suite baseline failures remain documented above.

Final owner adjustment: Query filters and sort/apply controls are separate. Stock overview opens first again, with current stock and stock-registration counts above the report toolbar. Sales dashboard/TOP 10 remains a top-level report tab. Unknown opening stock remains explicitly unregistered; source sales volumes are not presented as current inventory.

## Bar and pie report follow-up, 2026-12-29

- Sales statistics offer bar, pie and both views. Category/period/product filters feed the same quantities and percentages. Top ten plus an explicit remainder preserve the full denominator. Product analysis also exposes outgoing and weekday composition in both formats.
- Screen and print share an accessible SVG/HTML renderer with escaped labels and empty/single-value handling. Mobile stacks the charts and retains large controls. Excel retains three sheets and now embeds native bar and pie charts, including the remainder.
- Verified actual browser mode switching, beer filtering and 390px layout without document overflow. Downloaded workbook independently parsed with openpyxl: three sheets, BarChart and PieChart, both cached totals equal the selected source sales total. No operational records changed in verification.
- Relevant regression tests: 29/29 pass; deployment dry run and diff whitespace checks pass. No DB or environment-variable changes.

## Toolbar, interaction previews and customer profile follow-up

- Liquor toolbar now has separate labelled rows for views (six), file exports (two), and printing (two). Mobile wraps buttons within each row. Shared administrator hover/focus feedback covers controls, navigation and links, preserves active/disabled state and supports reduced motion. Invoice document contents are excluded.
- All 22 liquor catalogue entries have a local product preview mapping in `dist/liquor-images.mjs`. Nine reuse existing menu imagery; thirteen downloaded product references are optimized locally. Each external product page is recorded in the mapping. Unspecified fruit-soju/rice-wine brands are labelled representative; they do not change catalogue brand, size or stock data. Names in stock/monthly/history/analysis and chart labels support hover/focus previews; mobile photo buttons toggle them. Escape, leaving and scrolling dismiss the popup. Unknown newly added drinks receive a missing-photo message.
- Stock warnings are shown only within inventory/liquor; customer records no longer inherit the stock notice. Checklists remain scoped to their own page.
- Customer creation/detail/list include optional country and gender plus nonnegative integer mileage. Points are manually managed; no automatic earning, redemption or cash conversion is implied. Point changes require a reason and optimistic revision check, and existing GMP audit versions retain before/after values. Reservation updates preserve these fields. Existing JSON records are extended; no schema migration, credentials or production record edits.
- Browser verified three labelled rows, actual pointer hover/shadow and product image load, customer add fields, hidden stock warning, 390px photo button and chart preview bindings. Tests: 36 relevant cases pass, including new profile validation/preservation/reason/revision checks. Deployment dry run and diff checks pass. Screenshots and source operational quantities remain outside Git.

## Image-only previews and sales comparison follow-up

- Removed preview bindings from product names and chart labels. Product-name clicks still open history. Only the fixed product thumbnail opens the photo preview (hover, focus or click).
- Sales quantities in stock/monthly lists and mobile cards show green up/red down/neutral unchanged badges and percentage change; stock cards/list also show daily average. The comparison is the immediately preceding period with the identical calendar-day count, visibly labelled with dates.
- Coverage requires recorded source rows (including explicit zeros) or an initialized manual ledger. Missing prior/current coverage remains unknown rather than being treated as zero; a zero baseline never creates an infinite percentage. Voided entries are excluded. No records or schema were changed.
- Browser verified daily increase/decrease/flat against the supplied December source, missing monthly comparison, no popup on name hover and a popup on thumbnail hover. Relevant 14 tests and deployment dry run pass.
