# Invoice print finalization and VOID — 2026-12-24

Local implementation and commit only. No push, deployment, production DB writes, actual print jobs or notifications.

## Workflow

Invoice entry now opens a read-only draft preview before any issuance. The draft has no persisted ID, invoice number, counter increment, access token or audit mutation. Buyer and PO fields remain editable by closing the preview. Draft output is visibly marked DRAFT.

“Finalize and print” asks for confirmation, then saves the immutable invoice and its original-print audit in one transaction. The browser print dialog opens only after successful finalization. Dismissing confirmation leaves no invoice. Cancelling the native print dialog or printer failure after finalization leaves the invoice finalized; retries print copies. Browsers cannot verify physical paper output.

The same request cannot issue two invoices or produce two original responses, including concurrent requests. UI buttons are disabled while submitting, and retries keep the original request ID and paper format. Issued invoices have no edit/delete API, and existing DB immutable-document triggers remain intact.

VOID for invoices requires a reason and existing manager authorization. It appends one immutable `invoice_void` event (operator, approver, reason, timestamp, request hash), preserving the original snapshot and number. Repeated identical requests are idempotent; conflicting cancellation attempts are rejected. The list, detail and both print formats show VOID. Invoice VOID does not refund a payment, generate a credit, change a receipt or change daily sales. Existing receipt refund/payment-void operations remain separate and unchanged.

Historical invoices remain immutable. Existing one-invoice-per-receipt restriction remains; this change does not add replacement issuance after VOID.

## Changed files and schema

- `server/fiscal.mjs`: draft preview, atomic print issuance, replay safety, append-only invoice VOID, derived cancellation details.
- `server/fiscal-document-board.mjs`: VOID status from scoped invoice events.
- `dist/fiscal-ui.mjs`: draft review, finalization confirmation, copy reprints, manager VOID dialog.
- `dist/fiscal-a4.mjs`, `dist/fiscal-render.mjs`: DRAFT and cancellation reason displays.
- `dist/fiscal-i18n.mjs`: Korean/Thai/English/Myanmar copy.
- Fiscal board and admin/cashier imports: fresh cache version.
- New local unit and browser tests; proof in `docs/previews/fiscal-finalization-20261224/`.

No DB migration, new environment variable, credentials or external resources.

## Validation

61 fiscal/document/POS/reservation/menu tests passed. New coverage includes draft side effects, edited drafts, concurrent finalization, immutable snapshots, copy retries, manager-only VOID, idempotent/concurrent VOID, no refund side effects and company isolation.

Local browser at 360px: draft, dismissed confirmation, finalization, simulated print, copy reprint, manager VOID, immutable original and no page overflow passed with no browser errors. Printer calls and manager authorization were simulated against disposable local SQLite. No physical print job was sent.

Existing board browser: Korean/Thai/English at 360/1400px, search/filter/pagination/CSV, read-only A4/80mm preview and cashier navigation rechecked. Worker dry-run build passed.
