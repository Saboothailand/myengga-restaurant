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
