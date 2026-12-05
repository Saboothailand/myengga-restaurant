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
