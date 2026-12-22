# Owner arong suyuk photograph — Adobe edit and menu publication

The owner's supplied 960×1280 JPEG replaces the former selected arong suyuk photo. Adobe Auto Tone followed by Lightroom `Sharpening - Medium` improves tonal balance and edge detail. No generative editing or super-resolution is used. The original lens blur remains; sharpening does not invent missing detail. The full composition is retained for the website and its enlarged image viewer. Adobe exported the website JPEG at the original dimensions.

For the menu book's existing landscape photo frame, Adobe made a separate 960×530 food-detail crop at x=0, y=503 of the same edited photograph. The crop keeps beef, chives and broth prominent without stretching or adding food. The PDF layout adapter replaces only page 9's arong photo frame and redraws photo badge 22. The original flattened page artwork is preserved beneath this photo overlay. Menu number 22, name 아롱사태 수육, price 430 THB and all other printed labels remain. PDF fingerprints prove the other 25 pages are unchanged; all original streams on page 9 are retained. The 26-page PDF remains below the Cloudflare asset size limit. Adobe Acrobat generates the online page-9 JPEG.

The shared menu-photo resolver maps only the old arong asset path to the new versioned photo. This works with existing stored menu data without overwriting D1 menu records. The old JPEG alias also contains the new owner photo; other image paths and future administrator-uploaded photos are preserved. Client import/script URLs are versioned to refresh the resolver. `dist/menu.json` is byte-identical to the source menu; no prices, labels, IDs, variants or operational records are changed.

## Source and outputs

- Owner original: `design/arong-suyuk-adobe-20261222/owner-original.jpg`
- Adobe retouched master: `design/arong-suyuk-adobe-20261222/adobe-retouched.png`
- Website JPEG and menu crop: `dist/assets/arong-suyuk-adobe-20261222/`
- PDF: `dist/downloads/Myeongga_Menu_15Pages.pdf` (26 pages; URL retained)
- Verification: `design/arong-suyuk-adobe-20261222/verification.json`

Native layout integration: `node scripts/build-arong-suyuk-adobe-20261222.mjs` uses the exact previously approved PDF from commit `c07a546`. After Adobe Acrobat JPEG export, `python3 scripts/finalize-arong-suyuk-adobe-preview.py <downloaded-adobe-zip>` connects only exported page 9. Source photos are not edited by the publishing scripts.

## Verification

The publisher checks all 25 other page fingerprints and retention of page-9 original text/image streams, source PDF hash, menu data identity and deployment size. Adobe retouched full photo, food-detail crop and final page render were visually inspected. Browser checks cover card 22/430 THB, full-photo enlargement, menu-book page 9 and its individual JPG save in KO/EN/TH × mobile/desktop. Production Chrome verification passes all 6 language/viewport combinations with no page errors. The original JPEG is 960×1280; the menu-page download is byte-identical to the Adobe page export. The source photograph resolution is preserved, without claiming super-resolution. Existing menu-number/worker checks pass (15 tests), and two additional checks verify that future administrator-uploaded photos are preserved and the new page-9 preview obeys the existing public/private book setting. No production test bookings/orders/uploads or account changes are made.

The initial image/UI source `0d9a3f4` was deployed to Worker version `68a661ad-52a5-4a57-bddf-d2224d77d0ba`. The following small worker update extends the existing menu-book asset visibility gate to this new preview path; it does not change any displayed asset. Final deployment source: `5cd873a`, existing Worker version `2bccee56-6f46-446f-8436-ddaa9cd1f453`. No static image/PDF changed in that final guard update.

Final read-only production verification confirms all 8 deployed photo/PDF/renderer/release files match local SHA-256, the online book remains 27 pages including reservation, and page 9 resolves to the Adobe JPEG. The live menu keeps number 22 and 430 THB. Final PDF SHA-256: `195a239cbb4424acd0e57d3ecb35da25b3d421c51654902b06bd6a423d7854a5`; 25,803,197 bytes. Evidence: `docs/previews/arong-suyuk-adobe-20261222/production-ui.json` and `production-files.json`.
