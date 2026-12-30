# Promotional banner gallery follow-up

- Reuses existing localized public gallery, footer entry, admin M31 editor, versioned publication/archival, uploads and 20-post pagination. No new company, resource, authentication scope or schema.
- Seven existing owner-approved site photos have reusable captions (Korean/English/Thai). A restricted asset manifest permits their use alongside existing uploaded photos. Registration uses stable IDs, skips existing/archived items, and records GMP before/after history. The requested production collection is initialized only with these seven posts; other operational records are untouched.
- Public cards preserve image ratios and link to sharing controls. Details support editable social caption, caption/link copy, individual/all photo download, prepared native file sharing, and Facebook/Threads/X/Instagram destination links. X and Threads encode caption text; Facebook shares the canonical post URL with image metadata. Instagram uses photo save/caption copy and attachment in the destination app; no platform API authentication or automatic posting is introduced.
- Yangnyeom photo uses an identical copy under promotional-gallery because the original menu-book asset route depends on book publication availability. Original book routing/assets remain unchanged.
- Browser checks: all seven images loaded, actual image download, copy success, sharing destination URLs inspected without submitting external posts; 390px document width within viewport and 46px platform targets. Screenshot stored outside Git at /tmp/myeongga-promotional-gallery.jpg.
- Tests: 5 gallery/social tests pass, covering auth/company isolation, 20/page, sanitation, revisions/archive, idempotent library registration preserving edits, restricted asset allowlist, three languages, share URL encoding and unsafe target rejection. Deployment dry run passed. Native OS sharing and external account publication were not exercised.
- Existing production public gallery was empty before this request. Production registration dry run: seven new posts, zero overwritten, 21 audited statements. The import script supports explicit --apply after deployment and is safe to re-run.

## Naming, five-image cap and M31 editor follow-up

- Korean public/admin/footer/title labels now consistently read “홍보배너 갤러리”. URLs and existing posts are unchanged.
- Each post accepts 1–5 gallery images; unique inline body photos also count toward the five-photo total. The same photo used in body and gallery counts once. File selection, M31 upload and submit checks provide client feedback; the server rechecks sanitized body image sources plus gallery images. Existing posts are never silently trimmed.
- Existing M31 rich-text editor is retained and visibly labelled, with body instructions and accessible editor group. Browser verified the M31 mount, editable body and 24 toolbar controls (formatting, links, image/table tools). Vendor editor originals are untouched.
- Six gallery/social tests pass, including five accepted, sixth gallery rejected, sixth inline rejected, duplicate same-image allowed and rich text retained. Deployment dry run passes. No DB migration or operating-data edits.

## Direct list and detail sharing

- Public list cards and detail-page heading now have explicit “공유하기” buttons. Both open the same in-page share dialog instead of navigating to lower-page controls. Existing detail sharing tools remain available.
- Published admin cards and published-post editing screens use the same dialog, with a separate public detail link. The dialog fetches the saved public post; archived/draft content remains inaccessible through the public API.
- The dialog contains photo previews, editable caption, four platform links, caption/link copy, photo downloads and prepared native file sharing. It aborts pending loads on close, handles load/download errors, and preserves focus through native dialog behavior. No automatic external posting or new authentication is introduced.
- Local browser verification covered public list/detail and admin list/detail entry points, actual copy and photo download, 390px dialog bounds and 48px targets. Existing six gallery/social tests and deployment dry run pass; SSR assertions now check a share button per public card and detail entry point. No database changes.

## Public visitor flow, navigation and search
- Added the public promotional gallery to the main navigation in Korean, Thai and English, including the mobile menu. Compact desktop navigation switches to the existing menu control where needed.
- Public list/detail sharing needs no site login; admin publishing remains authenticated. Removed the public admin-writing link.
- Added title/caption search before 20-item pagination, preserved query in pagination/language changes, literal parameterized matching and 100-character validation. Search-result URLs are noindex; published details are included in the sitemap.
- Fixed the actual admin.js cache version in admin.html so current gallery buttons load instead of cached older labels.
- Verification: 7 gallery tests passed (including unauthenticated visibility, company isolation, search, pagination, sitemap, five-photo limit and revision preservation). Deployment dry run passed. Local browser: Korean search for 갈비 returned 2 posts; list sharing opened the four-platform dialog; main navigation contained the gallery; 390px search had no horizontal overflow; Thai 1440px navigation fit. No external social post was sent.
- No DB migration, production record change, environment variable or account permission change.

## Magazine-style administrator board
- Replaced tall three-column admin cards with magazine rows: original-ratio photo on the left, title/status/date/photo count and short caption on the right. Action buttons align at the bottom of the content area.
- Photo/title/detail controls open a single read-only post. Photos appear above its title and body. Only its edit button opens the separate M31 form; list/detail/form are mutually exclusive.
- Moved image management above the text editor in the edit form. Existing five-image validation, versioned saving, confirmation and dirty-state protection remain.
- Verified local browser: seven rows, image left/content right; list contains no editing form; detail shows the selected photo first; edit has one M31 form and no list/detail. Seven gallery tests and deployment dry run passed. No production post was modified during checks.

## Gallery / magazine view selection
- Added an accessible view switch above the admin list. Gallery uses responsive image cards; magazine retains photo-left/content-right rows. Both use the same 20-per-page API and separate detail/edit flow.
- Browser remembers the selected layout. Changing layout preserves current page without another fetch. Numbered pagination (up to five nearby pages), previous/next and total count are displayed.
- Local UI verified gallery switch produces three columns at desktop width, seven existing posts remain, and selection survives reload. Existing pagination fixture and all seven gallery tests passed. No production records added for testing.

## Complete bottom alignment correction
- Actual browser inspection found global ERP button sizing overriding photo-slot heights, while flex:1 stretched the information blocks and only pushed actions to the bottom.
- Scoped gallery overrides now keep the photo slot at 260px on desktop without cropping, prevent the information block from stretching, and align title, metadata, two-line summary and actions on shared row heights. Mobile retains natural photo sizing.
- Local browser measured the first three cards: all title bottoms 680.09375px, metadata bottoms 732.09375px, summary bottoms 792.09375px and action bottoms 856.09375px. Screenshot confirmed uniform alignment. Deployment dry run passed. No data or API changes.
