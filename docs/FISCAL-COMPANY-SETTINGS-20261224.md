# Manual company details for fiscal documents — 2026-12-24

Local changes only; no push, deployment, production settings/data writes or print jobs.

Administrator settings now explicitly identify company details for invoices and receipts. Company name/address/VAT number remain manual fields. A company-logo file picker accepts JPG/PNG/WebP up to 8MB using the existing authenticated `/api/admin/upload` endpoint and existing MEDIA binding. Uploading selects the logo and enables logo display; the user must explicitly save the fiscal settings. Existing image URL entry remains available for same-site approved paths. Uploaded `/media/uploads/…` paths now validate correctly.

No logo is automatically substituted in either A4 or 80mm output. If logo display is enabled, the user must select a logo before saving. Fiscal defaults for logo, address and tax number remain blank. Settings guidance explains manual entry, explicit save and prospective application.

New invoices take their company snapshot from saved fiscal settings; historical receipt and invoice snapshots are not modified. New full VAT invoices require both the source receipt and current seller settings to be VAT registered. Existing finalized-document and VOID protections remain.

Changed: `dist/fiscal-ui.mjs`, `dist/fiscal-i18n.mjs`, `dist/fiscal-validation.mjs`, `dist/fiscal-a4.mjs`, `dist/fiscal-render.mjs`, `server/fiscal.mjs`, fiscal UI/admin/cashier cache import versions. New tests: `test-fiscal-company-settings.mjs`, `test-support/fiscal-company-settings-browser.mjs`. No DB migration, environment variable or new resource.

Verification: 64 fiscal/POS/reservation/menu tests passed. A real local worker and disposable SQLite/in-memory MEDIA browser fixture at 360px verified manual address and VAT input, image upload, no company-setting persistence until Save, successful explicit Save, no page overflow/browser errors, and original receipt preservation. Evidence: `docs/previews/fiscal-company-settings-20261224/`. Deployment dry run passed. The focused company/finalization tests and dry run were rerun after the current VAT-registration guard was added.
