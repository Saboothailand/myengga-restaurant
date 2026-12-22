# Menu-book individual JPG downloads — 2026-12-22

Added persistent page-numbered JPG save buttons below page navigation. Phone shows one button; desktop spreads show one button per visible page. KO/EN/TH labels and recoverable failure messages are included. Download filenames use `Myeongga_Menu_Page_NN.jpg`. Downloads fetch the configured original JPEG bytes, independent of zoom. The reservation page saves its base artwork without live form input. Pending downloads keep their original page identity if navigation changes; duplicate requests for that page are disabled until completion.

Changed only viewer HTML, CSS, bootstrap/runtime, and browser verification. No menu artwork, PDF, prices, company configuration, operational records, or database schema changed.

## Validation

- Chrome browser fixture: 48 JPG downloads across KO/EN/TH and 390/1400px, including every one of the 27 mobile pages. Filenames and SHA-256 match each original configured image. No horizontal overflow or browser page errors.
- Simulated JPEG HTTP failure displays a retry message; retry succeeds and clears the message.
- Previous/next controls and existing full PDF download are checked by the browser harness.
- `npm run deploy:check` passed.
- Existing pagination/flipbook tests: 14 passed, 1 failed in the private-book asset access test. The unchanged worker gate matches `/assets/menu-book-20*`, while recent configured image paths include other prefixes. This failure concerns existing private asset protection, not the new viewer save control. This release does not modify the worker gate or publication configuration.

Evidence: `docs/previews/menu-jpg-download-20261222/local-ui.json`. Production verification will be recorded after deployment.
