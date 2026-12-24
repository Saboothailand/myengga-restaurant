# PDF-shaped invoice editor and black navigation — 2026-12-24

The user's reattached two-sheet reference was rendered and reviewed. This change matches the *writing screen* to the document structure as well as refining printed output. Company/customer/product data from the supplied reference is not copied.

The upper generic card form is replaced with a white paper-style editor: saved company logo/details at left, draft/invoice metadata and PO/date at right, customer block, six-column numbered/barcode/product/quantity/price/total table, 20 visible ruled rows, quantity and VAT totals, and three signature boxes. Blank visual rows are not submitted as items. Existing add/remove row, draft editing, integer-satang calculations, finalize-and-print, immutable originals/copy reprints and manager VOID remain in force.

Both the invoice workspace navigation and the page header are black while this workspace is active. The black bar provides Write, Documents, Company settings, Add item and Preview. The company settings continue to be manually entered. Controls remain outside printed document content. Other admin sections restore their existing header when the invoice view unmounts. Mobile tables scroll inside their own container without overflowing the page. The document remains white in either theme.

A4 rendering: closer column proportions and row rhythm, compact spacing only when saved footer text/long POS metadata requires it, and preserved original/copy sets. POS metadata remains in the footer, saved monetary values unchanged. No DB migration, new environment variables or resources.

Validation: 74 fiscal/POS/print/menu-numbering/reservation tests passed. Six new language/viewport cases (ko/th/en × 360/1440px) verify black header/navigation, white paper, six columns, twenty ruled rows and no page overflow. Dark theme and workspace cleanup passed. Existing manual-entry browser verified edit before print, dismissed confirmation, finalization and list registration using local SQLite and a fake printer. A4 sample original/copy two sheets and long bilingual 18-sheet stress case passed geometry checks; both sample sheets were rendered through native Poppler and reviewed. Worker dry-run passed.

Evidence: `docs/previews/invoice-paper-form-20261224/`, updated A4 and manual-entry previews. User-facing PDF sample: `output/pdf/Myeongga_Invoice_A4_Layout.pdf` (sample, not an issued document). No production test document, refund, VOID, settings change or print job is used.

Deployment: runtime source `66b2a1a` pushed to main; existing Worker version `752bcfbf-027b-4011-8996-a093d5cc5fae` deployed. At 2026-12-24T06:16:16.283Z, six live HTML/CSS/module files matched release SHA-256 and anonymous invoice-entry returned 401. Production writes: 0. Live evidence: `docs/previews/invoice-paper-form-20261224/live-check.json`.
