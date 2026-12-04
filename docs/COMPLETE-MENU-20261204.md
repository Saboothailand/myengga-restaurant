# Complete menu boards · 2026-12-04

The eight supplied original menu pages are rebuilt in the approved Myeongga black/gold style. Together with the earlier boards, there are thirteen canonical boards: beef, charcoal beef BBQ, pork, grill, soups 30–35, soups 36–41, stews/grill, noodles, rice, sides/pancakes, snacks, seafood and drinks. Korean names, romanized names, concise English descriptions, Thai names and serif prices/baht signs are rendered as text on the same browser canvas. The original brush logo is retained.

The source arrangements, cross-category dishes, sashimi sizes, cheese tteokbokki, Galbi Gimbap and Hwayo strength variants are represented. All prices and photos are read from the current menu document. The site category preview and menu book use the same plans. A4 book pages fit the artwork without stretching. The existing half chicken soup, Cass and ice cream remain as additional book pages; the current website book has sixteen pages including its cover.

The user explicitly removed oysters and authorized a newly generated salmon photo matching the supplied dish concept. Only the salmon photograph was newly generated in this change; other photographs are the existing website assets, including the previously approved lid-free Galbitang. The original salmon generation is retained in the local output directory and the public photo credits identify it as generated. The original saenggalbi asset is unchanged: a right-aligned 1.3x crop centers its plate in the board, website cards and order cards. Drinks now show the existing soju, beer and makgeolli photographs in a three-image strip, with a separate Hwayo price comparison.

## Menu data

- Galbi Gimbap: 250 THB, new commerce ID `f4d12026-1204-4000-8000-000000000079`.
- Soy-marinated salmon: 500 THB, new commerce ID `f4d12026-1204-4000-8000-000000000084`.
- Seafood soybean stew: 380 THB, corrected from 350 according to the supplied page.
- Oysters are excluded. No unrelated products, prices or existing commerce IDs were changed.
- Thai and Myanmar names/descriptions for the two additions are included. Historical order lines are unchanged.

The company-scoped menu was read at revision 4 and saved through the normal DAL with revision matching, previous-version retention and audit history, producing revision 5 and 111 products. The pre-change document is stored privately under `.local/`. No operating orders, reservations, employees, credentials, payments or company connections were modified.

## Verification and release

- `test-worker.mjs`, `test-menu-board.mjs`, `test-complete-menu.mjs`, `test-seo.mjs`: 23 passing tests.
- Real server catalog quotes verify 2×250 + 500 + 380 = 1,380 THB and preserve existing product identities.
- All thirteen browser-rendered boards exported at 1600×2500 with zero missing-photo/safe-area/title-fit warnings. All exports contain the original logo. The final beef, drinks and seafood PDF renders are visually checked.
- Actual local browser checks: category previews (including both beef and soup pages), open preview canvas, direct seafood book section, sixteen-page book, and successful PDF download. No JavaScript errors were observed on the book download tab.
- Desktop/mobile device matrix and physical print colors were not exhaustively checked. Raster PDF exports preserve the rendered typography but do not provide editable typesetting.
- Worker dry-run passed. Deployed version: `fa93dd61-a54e-41da-a03e-4395e51db0dc`, existing Worker `m31-myengga`, domain `https://myengga.m31.app`.
- Post-release HTTP checks verify live menu prices, oyster absence, new salmon asset, board modules/book source equality, public menu book, beef catalog and order entry return HTTP 200.

Local deliverables (ignored by Git) are in `output/menu-design/complete-menu/` and `output/pdf/`: thirteen individual JPGs, a new-eight-page selection, image ZIPs and A4 PDF collections. Use the source code and current menu document for later edits rather than repeatedly modifying a flattened image. Unrelated `download_v2.py` and `references/` were not included in this release.

## Follow-up: natural salmon presentation

The user rejected the decorative salmon arrangement. A built-in image_gen edit removes the tall carrot rose, lemon display and microgreens; salmon sits loosely in soy marinade with a few ordinary onion/chili slices, restrained color and natural texture. The original asset is retained and the replacement uses a new URL, `assets/salmon-jang-natural-20261204.jpg`, avoiding stale image caches. The full prompt and generated PNG are retained under local output; public credits distinguish this generated image from documentary photos.

Only the salmon image reference changes in the menu. Its 500 THB price, commerce ID, translations and all unrelated products remain unchanged. The live menu moves from revision 5 to 6 through the audited DAL, preserving the previous version. Both menu PDF collections, the seafood board, overview and image ZIPs were refreshed; the drinks PDF is unchanged. Local browser export had no layout warnings, the updated PDF seafood page was visually inspected and the three complete-menu/catalog tests passed. Worker dry-run passed; deployed version `59296390-0975-494a-83fc-ae649cf6a521`.

## Follow-up: original menu numbering

The user requested a full numbering check and explicitly confirmed that menu 6 is **막창 / Mak Chang**. Its name and Korean/English/Thai/Myanmar descriptions now reflect the supplied original menu. The existing product ID, 350 THB price, photo and request option identities remain unchanged; previous orders keep their saved names.

The seven legacy number mismatches are corrected in the menu document: cheese tteokbokki 73-1, medium sashimi 81 (same base number as large), raw fish rice 82, barley bibimbap 83, both crab preparations 86 and soy shrimp 87. Salmon remains 84; Galbi Gimbap remains 79-1. Number 80 was not supplied; number 85 belonged to removed oysters. Neither is assigned to another dish. Unnumbered beverages and existing extras are retained without invented numbers.

Photo badges, printed rows, inline variants, public menu headings and staff ordering labels now read the same menu number. Seafood-only badge/row overrides were removed. The website and order picker sort numeric labels naturally and accept exact numeric searches (e.g. 82, 73-1). Commerce IDs remain the order identifiers. Numbers are excluded from the catalog version digest so cosmetic renumbering does not invalidate a saved cart; the intentional Mak Chang name change still participates in normal catalog versioning.

- Company-scoped D1 menu revision 6 -> 7 through normal audited DAL; private pre-change snapshot retained. No operating test orders or employee changes.
- 34 relevant tests passed: numbering, immutable IDs/prices, old line snapshots, request options, cosmetic catalog versions, ordering, table service and SEO.
- Local browser: 6/Mak Chang, 82/raw fish rice, 73-1/cheese tteokbokki searches each return the intended single menu; BBQ, snack and seafood boards exported without layout warnings. The standalone static menu page logs a pre-existing reservation-dialog handler error; menu search and previews still worked. This is not claimed as a full reservation UI test.
- Updated BBQ/snack PDF pages visually checked; both PDF collections and image ZIPs refreshed. A UTF-8 menu-number audit CSV is retained in local output.
- Worker dry-run passed; deployed version `8ead115b-5c42-4faa-a5ae-819bd29af3a9`. Operating HTML, menu document and numbered UI modules are checked after deployment. Physical printing and a full staff browser order submission were not repeated for this label change.

## Follow-up: include Galbi Jjim photograph

The user noted that menu 5 had no photograph on the beef board. The first board is rebuilt as five horizontal photo-and-description rows in original number order 1–5, with matching photo badges. It uses the existing website `assets/menu-005-v2.jpg` for Galbi Jjim; no food photograph was generated or modified. Small 850 THB and large 1,600 THB remain beside the fifth photo. Moving the title above all five rows replaces the previous oversized hero/offset list arrangement and aligns every dish with its own description.

The browser-rendered first page exported with zero layout warnings. The original menu JSON and commerce data are unchanged; this is a board-layout correction. The existing numbering and complete-menu tests passed (7 tests), and Worker dry-run passed. Both PDF collections, both image ZIPs and the new-eight overview are refreshed; the rendered first PDF page is visually reviewed. The old first-page JPG remains in local output for reference.

Galbi Jjim layout release: Worker `38d1c06b-33fe-44ec-8456-ef8726675dd1`. Live board module is checked against the deployed local source.


## Follow-up: rice/soup alignment and single-page zoom viewer

Rice/soup board 09 now pairs every original item 57–64 with its own unchanged website photograph, title, number, description and price in eight horizontal rows. Previously the photos of 58/60/61/63 were offset beside other numbered descriptions; photos of 59/62/64 were missing from the printed board. No menu document, price, product ID, photograph content or D1 revision changed.

The menu book displays one page at a time on both mobile and desktop. New Korean/English/Thai controls provide 25–400% zoom relative to page width, fit page, fit width, and full screen with a fixed-viewport fallback for browsers without native full screen. Mobile starts at fit width. Native 1600×2500 board canvases keep zoomed type sharp; A4 download renders separately at the existing 1190×1684 size. Zoom supports panning and two-finger pinch; page swipes only navigate while not zoomed. Stable scrollbar space prevents fit-width feedback when a scrollbar appears. A hidden localized primary heading preserves one H1 without taking mobile viewing space.

Verification: 14 complete-menu, numbering and SEO tests passed. Actual browser checks at 390×844 and 1440×1000 verified a single canvas, one-page previous/next movement, category selection, 100→125% zoom and resulting scroll bounds, fit controls and full-screen enter/exit. The sixteen-page A4 PDF downloaded successfully with no book-tab console errors. Touch pinch/swipe behavior is implemented but was not tested on a physical touch device. The rice board exported with no layout warnings; both PDF collections, image ZIPs and overview were refreshed, and the rendered PDF rice page was visually inspected.

Viewer release: commit `0b4cb1f`, Worker `68b04564-aed5-4c07-9209-7e8f2b6290c7`. Post-deployment checks confirm all four changed public modules/styles match local bytes, the localized book route returns HTTP 200 with one H1, and live menu JSON is unchanged. The operating mobile book visibly shows rice items 57–64 as one page and 100→125% zoom with scrollable overflow.


## Follow-up: existing Premium Beef banner as front cover

The first menu-book page now reuses the latest previously created `myeongga-campaign-02-reference-v2.png` artwork as `assets/premium-beef-cover-20261204.png`. Its bytes are unchanged: no food image generation, retouching, text replacement or cropping. The cover retains its original landscape aspect in the browser, replacing the generic cover rather than adding another online page; online book count remains sixteen (cover + thirteen boards + two existing extra pages). Direct category links still open their selected page.

The browser PDF download now records each image's actual dimensions and selects landscape A4 for the banner cover, followed by portrait A4 menu pages. A separate fourteen-page PDF (`output/pdf/Myeongga-Menu-Book-14-Pages.pdf`) combines the landscape cover and thirteen existing print boards without re-rendering the menu pages. Existing thirteen-page and eight-page collections are retained.

Validation: fourteen existing complete-menu/numbering/SEO tests and Worker dry-run passed. Local browser at 390×844 visibly displayed the banner as page 1/16, next/previous moved between cover and first beef page, and the full PDF downloaded without console errors. Reopening the downloaded PDF verified sixteen pages, landscape cover with 1684×1190 image, then portrait pages with 1190×1684 images. The separate fourteen-page print file's cover was rendered and visually inspected. No menu/D1 data was changed.


## Follow-up: portrait A4 cover with regular and discounted prices

The user requested an A4 cover and an explicit discount. The first page is now an editable 1600×2263 portrait composition matching A4 proportions, with the existing site `menu-001-v2.jpg` photograph and brush logo. The photograph is contained in full without regenerating food details. English headings and short Korean supporting lines accompany a crossed-out regular price of 1,350 THB and a prominent special price of 980 THB / 200 g, consistent with the supplied original offer. The earlier landscape campaign asset remains available for reference.

The fourteen-page printable collection is rebuilt with a portrait A4 cover followed by the same thirteen original menu pages. The online book remains sixteen pages including its existing two extra menu pages. Browser PDF dimensions now follow each canvas, so the new cover also exports as portrait A4. This changes cover typesetting only, not catalog or checkout prices.

Local browser: first-page discount text and portrait composition visibly reviewed; full sixteen-page download completed without console errors. The printable cover JPG is exported from the same renderer used by the website. Prior fourteen-page PDF retained in local temporary output. All existing numbering and product identities remain unchanged.


## Follow-up: charcoal geometric paper from supplied menu references

The user supplied three luxury menu references. The shared menu paper now uses a charcoal base, restrained geometric deboss lines inspired by the third reference, fine fibres, and thin muted-gold double rules inspired by the first reference. Pattern contrast is stronger near page edges and reduced behind readable menu copy. These are original vector marks drawn by `menu-paper.mjs`; no reference screenshot or other restaurant branding is copied into the menu.

The same paper is applied to thirteen menu boards, the A4 premium cover and the two existing extra book pages. Layouts, original food photos, fonts, numbers and prices are retained. The cover still shows crossed-out 1,350 THB and special 980 THB / 200 g. No catalog, D1, commerce, staff or other operating records are modified.

All fourteen cover/board browser exports report zero layout warnings. Original JPGs and PDFs are preserved in local backups. Thirteen-page and eight-page print collections, fourteen-page cover edition, standalone drinks PDF, image ZIPs and overview are refreshed. Exported JPEGs are checked for complete end markers and decoded successfully; the initial batch DOM extraction truncated long data URLs, so final files were re-exported individually and checked before PDF generation. The book-tab export does not use this proof extraction path. Final cover/rice PDF renders and overview are visually checked. Physical paper texture or foil printing is not claimed; this is a printed visual pattern.

Pattern release checks: fourteen complete-menu, numbering and SEO tests passed; Worker dry-run passed. All thirteen final board images plus the cover decode successfully, with no layout warnings.


## Follow-up: black invitation-style menu reference

The user selected the second reference's restrained invitation-menu concept in black. It supersedes the charcoal geometric direction: the shared paper is now solid near-black with a single fine ivory frame. Header blocks are removed, category subtitles use classical italic serif lettering, and copy/rules use ivory and warm grey. The existing brush logo remains the brand mark. Photo positions, menu numbers, prices and the A4 page composition remain intact; the premium cover retains the crossed-out regular and special prices.

The updated cover and thirteen boards exported with no layout warnings, decoded JPEG end markers and no proof-tab console errors. Previous pattern exports and PDFs are preserved in local backups. All PDF collections, image ZIPs, standalone drinks PDF and overview are refreshed. Ten complete-menu and SEO checks plus Worker dry-run passed for this release; final cover/beef PDF renders are visually reviewed. No food pixels are regenerated and no operating catalog/D1 data is edited.
