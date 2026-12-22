# Menu-book individual JPG downloads — 2026-12-22

Added persistent page-numbered JPG save buttons below page navigation. Phone shows one button; desktop spreads show one button per visible page. KO/EN/TH labels and recoverable failure messages are included. Download filenames use `Myeongga_Menu_Page_NN.jpg`. Downloads fetch the configured original JPEG bytes, independent of zoom. The reservation page saves its base artwork without live form input. Pending downloads keep their original page identity if navigation changes; duplicate requests for that page are disabled until completion.

Changed only viewer HTML, CSS, bootstrap/runtime, and browser verification. No menu artwork, PDF, prices, company configuration, operational records, or database schema changed.

## Validation

- Chrome browser fixture: 48 JPG downloads across KO/EN/TH and 390/1400px, including every one of the 27 mobile pages. Filenames and SHA-256 match each original configured image. No horizontal overflow or browser page errors.
- Simulated JPEG HTTP failure displays a retry message; retry succeeds and clears the message.
- Previous/next controls pass in the browser fixture. The existing full PDF download is checked on production; the local route-interception harness cancels its separate-tab download, so it is excluded from the local pass.
- `npm run deploy:check` passed.
- Existing pagination/flipbook tests: 14 passed, 1 failed in the private-book asset access test. The unchanged worker gate matches `/assets/menu-book-20*`, while recent configured image paths include other prefixes. This failure concerns existing private asset protection, not the new viewer save control. This release does not modify the worker gate or publication configuration.

Evidence: `docs/previews/menu-jpg-download-20261222/local-ui.json`. Production evidence: `docs/previews/menu-jpg-download-20261222/production-ui.json`.

## Deployment

Source commit: `15c63db`. Existing Worker `m31-myengga`, version `3ae2caa3-06da-424d-92d6-39c2f07c1378`. Deployment uploaded exactly four modified viewer assets.

Production Chrome verification passed: 48 JPG downloads across all three languages and mobile/desktop, with byte-identical originals, correct filenames, no browser page errors, and no horizontal overflow. Previous/next navigation passed. The existing PDF download SHA-256 matches release `0960bdbd0079bdf3d5a8e0e7dcc207d9a478e6ad306d94867f35298f5e2bb4cb`. No operational forms were submitted.
