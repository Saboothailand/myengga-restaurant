# Approved menu book publication — 2026-12-05

The public menu book uses the approved B cover and natural pink salmon revision, 15 A4 pages total. It displays faithful JPEG previews rendered from the publication PDF, one page at a time, instead of rebuilding the approved artwork from live menu data.

- Book: `/ko/menu-book`, `/en/menu-book`, `/th/menu-book` (existing home/menu links).
- Download: `/downloads/Myeongga_Menu_15Pages.pdf` (23,281,062 bytes, SHA-256 `a16dce126c87dcc24e698e3c5e2dcbbe20a3edf7a5478cc1728a5c28ca0c8b43`).
- Previous CoverA download URL redirects to the current booklet.
- QR landing/print page: `/menu-qr`; downloadable vector QR: `/assets/myeongga-menu-qr.svg`.
- QR destination: `https://myengga.m31.app/th/menu-book`. Keep this stable when revising menu artwork.
- Page previews: `dist/assets/menu-book-20261205/page-01.jpg` through `page-15.jpg`, 160dpi, JPEG quality 92.
- The pink salmon photo is also supplied as a versioned site asset. Production menu document receives an image-only, revision-guarded update, retaining menu IDs, numbering and prices.

Publication PDF retains vector cover text/decorations. Only the newly overlaid salmon photograph uses JPEG compression for the Workers Assets 25MiB limit; the other 14 pages' content and embedded image bytes match the original approved B-cover PDF. Original print/review PDFs are preserved locally and are not committed.

Validation before release: all 69 existing tests passed; JavaScript syntax checks and deployment dry-run passed. Browser at 390×844 confirmed page navigation, 125% zoom, page 14 selection, full-screen toggle and QR page. Narrow header wrapping found during browser review was corrected. Native QR decoding and final public HTTP checks are recorded separately in local release evidence.

Book artwork is intentionally fixed to the approved version; future menu edits require a new approved PDF and regenerated previews. Do not silently rebuild the artwork from live data. Authentication, HR, orders, payroll and reservations are unchanged.

## Full-width menu catalogue follow-up

The main `/{language}/menu` page now opens the approved book immediately in the available viewport beneath the measured fixed site header. Existing search/category content remains available in a disclosure; category URLs keep their existing behavior. Book rendering defaults to full available width on phone and desktop; users can choose whole-page fitting in the compact view-options disclosure. No approved artwork or PDF was changed.

The provided QR M31 reference exists at `gmp-reference/src/components/publishing/PbFlipbookViewer.tsx`, with viewport math and touch utilities in `src/lib/publishing/pb-a4-viewport.ts` and `pb-mobile-touch.ts`. `dist/catalog-viewport.mjs` adapts its measured viewport approach and 22px swipe threshold for this vanilla JavaScript site. The Next.js/React viewer and its commercial/customer portal are not installed into the restaurant site.

Validation: viewport/aspect tests and SEO tests passed (9 total). Browser checked the embedded menu at 390×844, previous/next, 125% zoom, expanding/collapsing view options, and fixed-header clearance. At desktop 1440×900 the image occupies the iframe's usable width (1410px excluding the vertical scrollbar). Existing PDF/photo assets remain identical to the previous release.

## Authoritative typography correction

The user reported the published fonts did not match the final text-layout work. The earlier release had selected the old body artwork, while the later text revision was still labeled review locally. The user's correction makes the last text revision the publication source: `Myeongga_Menu_Text_Review_15Pages.pdf` plus the existing natural-pink salmon overlay. It uses MenuMyeongjo for Korean, Times New Roman for English/numerals and Noto Serif Thai for Thai/the baht glyph, with the larger text and last name/price alignment.

`dist/menu-book-release.json` records the authoritative source checksum, font choices, preview prefix and downloadable PDF checksum. Preview assets have a new `menu-book-20261205-fonts` path and the script URL is versioned `20261205-fonts`, preventing prior image URLs from supplying the old typography. Cover and promotion content/image streams remain identical; pages 3–15 match the final typography source, retaining only the previously requested salmon photo overlay on page 14. The PDF and viewer are rendered from the same publication artifact.

The final publication PDF is 23,483,983 bytes, SHA-256 `efd910ae4d87296c295601a1b6ae14347f47a16d96e60af2d8ae5f853b7b425c`. Prior PDF was backed up locally before replacement. The existing Drive file is updated in place without changing its sharing or folder.

## Separate 차림표 and 메뉴 pages

User clarified that the menu is a separate navigation item from the dish catalogue. The previous automatic embedding was a misunderstanding and is withdrawn. `/ko/menu` (차림표) again displays its original dish photos, categories and search immediately, without a book iframe or inline printed-board previews. The new separate `메뉴` navigation item opens `/ko/menu-book`. English labels are Menu and Menu Book; Thai labels are เมนูอาหาร and หนังสือเมนู. Existing page URLs, QR destination and final typography PDF/images are unchanged.

Shared header source and all public pages using that header carry the two separate links. The old auto-embedding module is inert for cached HTML. SEO tests explicitly verify separate navigation, the catalogue search/photo markup and the independent book viewer for all three languages. Local browser navigation from 차림표 → 메뉴 verified the two different screens.

## Compact header

Removed the extra QR/PDF header row. The standalone menu book header now aligns the catalogue back link, logo and White/Black switch in a single row. QR and PDF actions keep their existing IDs and behavior inside the view-options panel; the obsolete embedded-only duplicate action generation is removed. Browser verified one 36px header grid row (53px with padding/border) at phone widths 320px and 390px, and both moved actions render in the expanded panel. Menu artwork/PDF/font release is unchanged.

## Hide duplicate logo header

User requested the logo-header area be hidden to avoid duplicated branding above the menu artwork. Standalone book now hides its browser-page header entirely and starts with the page-navigation toolbar. Catalogue-back link moves into view options; the theme control mounts normally and is relocated there after DOMContentLoaded. QR/PDF and zoom controls remain available. Browser at 390px verified header height 0, page 10 artwork, and back/theme actions present inside the options panel. Printed artwork and all final fonts remain unchanged.

## Persistent page footer

User requested better height treatment or a footer for the empty area beneath portrait pages. Previous/next buttons and page count now occupy a persistent footer at the bottom of the viewer. The top toolbar retains category selection and view options. Artwork remains proportional and is vertically centered within the remaining viewport instead of leaving the entire spare height below it. Footer includes safe-area padding and remains present in the expanded viewer, but is hidden in print.

Browser at 390×844 verified the footer bottom equals the viewport bottom (844px), page 4 artwork is centered, and clicking the bottom next button moves to page 5 and updates its count. Existing ten viewport/SEO tests passed. Menu image assets, PDF, typography, separate catalogue page and QR destination are unchanged.

## Desktop two-page spreads

At widths 1024px and above, the menu book starts with a single cover and then shows 2–3, 4–5, …, 14–15 side by side. Desktop initially fits the complete spread to the available height/width. Phone/tablet below the breakpoint retains one-page width fitting. Resize preserves the selected page and updates grouping; previous/next, arrows and swipes use complete visible ranges, and the footer displays the spread range. Zoom/pan acts on the shared spread container so both pages scale together. Menu artwork and downloadable PDF remain unchanged.

`dist/book-pagination.mjs` centralizes cover/grouping/navigation logic. Tests cover complete traversal for 1/2/14/15-page books without duplicates or skips, paired backwards movement, end limits and phone single-page selection. All 12 pagination/viewport/SEO tests passed. Browser at 1440×900 showed paired pages at 552.95×782px each, verified 2–3 → 4–5 movement and shared zoom, 390px single-page resize, and final 14–15 spread with next disabled.
