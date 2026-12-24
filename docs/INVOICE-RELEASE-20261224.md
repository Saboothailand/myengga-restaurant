# Invoice production release — 2026-12-24

Release worktree: `outputs/myeongga-invoice-release-20261224`, branch `codex/invoice-release-20261224`, based on production/main `da28e52`.

Scope: invoice document list, upper manual item form, A4 original/copy layout, print finalization and manager VOID, manual company details/logo. Picked invoice commits only. Reservation/LINE commit `b92b297` and migration 0010 remain local and are excluded. The ambiguous later request for post-finalization revision/deletion was not implemented; finalized documents remain immutable with VOID cancellation.

No DB migration, new environment variable/resource, secret/auth change or production sample data. Existing Myeongga Worker/D1/R2 and company/site retained. Remote schema preflight was SELECT-only and found fiscal documents/events/counters and pos_records; zero rows written.

## Preflight evidence

- Full test run: 375 tests, 364 pass and 11 failures initially. One A4 width test still asserted the superseded 14mm-margin template; updated it to check full A4 sheets while retaining 72mm thermal assertions. Focused final fiscal/POS/print/menu-numbering/reservation regression: **74 pass, 0 fail**.
- Remaining 10 failures were independently reproduced on unchanged `origin/main` (`da28e52`) in a separate baseline worktree: old contrast source-hash manifest; seven menu snapshot/artifact expectations; old footer/title expectation; old admin VM fixture lacking galleryView. No unrelated production code was changed to address those legacy tests.
- Korean/English/Thai document board at 360/1400px: 6 cases, no browser errors/overflow; filters/pagination/CSV/read-only paper switching/cashier navigation passed.
- Manual upper form at 360px: two items, draft edit, dismissed confirmation, fake final print, form reset/list registration passed. Disposable local SQLite only, zero actual print jobs.
- Worker dry run and engine build/source integrity checks passed.
- Prior Worker version for rollback: `d3553dc7-361f-4087-bda7-7e3be6c8c815`.

## Publication

User authorized push/deploy in this conversation. Deployment identity and read-only live verification will be appended after completion. No live invoice, order, refund, VOID or company-setting mutation will be used as a smoke test.
