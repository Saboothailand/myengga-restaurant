# A4 fiscal document reference layout — 2026-12-24

Local implementation only; no push, deployment, production DB writes, customer/staff messages, or physical print jobs.

The supplied TI-GL-26-0007_SET.pdf was used as a layout reference only. Its company, customer, products, barcodes and amounts were not imported. The attached preview uses explicitly marked synthetic sample data.

## Changes

- `dist/fiscal-a4.mjs`: reusable A4 receipt/invoice/credit layout: company and document metadata, optional PO, customer block, six-column item table, quantity, saved net/VAT/grand totals, three signature boxes, page numbering.
- `dist/fiscal-render.mjs`: A4 routing; existing 80mm and X/Z paths retained.
- `dist/fiscal-ui.mjs`: fitted A4 preview, read-only A4/80mm paper selector, optional PO input. Existing original/copy printing authorization remains in force. New original A4 output includes original and copy sets; reprints remain copy-only.
- `server/fiscal.mjs`: read-only preview defaults to A4; validates optional PO (up to 80 characters, no control characters) and saves it in newly issued invoice snapshots only.
- Fiscal translations and admin/cashier module cache versions updated.

Saved monetary snapshots and VAT are unchanged. Display line net amounts allocate the saved supply total in integer satang. Missing barcodes/PO show a dash. Historical invoices are not edited. No DB migration, new environment variables, resources or credentials are needed.

## Verification

| Check | Result |
| --- | --- |
| Fiscal, document board, POS, reservation and menu regression tests | 57 passed |
| Korean/English/Thai board at 360px and 1400px | 6 cases passed, no page overflow or browser errors |
| A4/80mm selector and fitted mobile preview | Passed |
| Read-only previews | No fiscal audit/access rows added |
| Native PDF output | Sample 2 A4 sheets; copy-only 1 sheet |
| Long bilingual item stress case | 18 sheets, no table/footer overlap or missing/duplicate rows |
| Visual PDF review | Both sample sheets reviewed; Thai fonts readable |
| Worker deployment check | Dry run passed; not deployed |

Preview evidence: `docs/previews/fiscal-a4-reference-20261224/`, `docs/previews/fiscal-document-board-20261223/browser.json`. Reproducible local sample: `test-support/fiscal-a4-reference-preview.mjs`; output `output/pdf/Myeongga_Invoice_A4_Layout.pdf` (not an issued document).
