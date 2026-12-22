# Banner gallery — 2026-12-22

A public Banner Gallery link appears in existing site footers. The gallery supports 20 posts per page, displays cover photos and full post images at their original proportions, and provides per-image original-file downloads. A post can have 1–20 uploaded JPG/PNG/WebP images, each up to 8 MiB. The first image is its cover; administrators can reorder images and edit descriptions.

Existing site administrators use `/admin?section=bannergallery` to create/edit drafts, publish posts, and move them to/from the archive. Public visitors, order staff and cashier sessions cannot manage the gallery. Mutations require the same origin and the existing administrator session; no account or credential changes were made. Archive status hides a post without deleting photos or history. Revision conflicts return 409. Company/site scoping and existing GMP version history apply to the new `banner_gallery` record kind in `pos_records`. No production schema migration or new resource is needed.

## M31 editor

The actual shared `@m31/rich-editor` source is included unchanged under `packages/m31-rich-editor/src`, with required pure route helpers under `packages/m31-theme-sections`. The adapter mounts it inside the current administrator screen. It supports rich text formatting, fonts, colors, alignment, lists, tables, links and uploaded inline images. Source hashes and origin are recorded in `packages/M31-EDITOR-PROVENANCE.json`. This does not connect another site's database or authentication.

Rebuild with `npm ci --prefix packages/m31-rich-editor --ignore-scripts`, then `npm run build:gallery-editor`. Generated browser JS/CSS and the server HTML sanitizer are committed so normal deployment uses existing project tools. HTML is sanitized on the server with an allowlist; event handlers, scripts, embeds, unapproved image URLs and unsafe CSS/links are removed. Image attachments accept only this site's R2 upload paths and must exist.

## Social reuse

Each post provides its title/body as a plain caption for copying, original photo downloads, and Instagram/Threads/Facebook export shortcuts. Threads opens a composer with text/link; Facebook opens link sharing with server-rendered Open Graph metadata. Instagram uses copied text and downloaded photos. Supported browsers can prepare all attached images and then invoke the native sharing sheet from a separate user click. The user chooses the target app and completes posting. No social account API, automatic publishing or new social permissions were configured.

References: [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API), [Threads web intents](https://developers.facebook.com/documentation/threads/threads-web-intents). Platform apps and the device determine which native share targets are available.

## Verification

- 16 focused server/regression tests pass: administrator-only writes, same-origin checks, staff/cashier rejection, company isolation, 20+1 pagination, draft/archive hiding, restore, revision conflicts and 3-version history, upload metadata, 3-language SSR, dangerous HTML/CSS removal, caption entity decoding, existing authentication/menu/reservation/page navigation contracts.
- Chrome fixture browser pass: real M31 editor bold text, file input upload, publish confirmation, saved rich text, 21-post pagination, KO/EN/TH × 390/1400px, natural image aspect ratios, no horizontal overflow, original-byte photo download, caption clipboard, Threads/Facebook URLs, mobile administrator layout. Native file sharing is mocked; actual external apps were not opened or posted to.
- `npm run deploy:check` passes. Workerd local runtime starts and unauthenticated gallery management returns 401. With an isolated local-only administrator configuration, actual R2 upload, D1 save/version history, styled HTML sanitization and public list/detail views also pass. See `docs/previews/banner-gallery-20261222/native-runtime.json`. The runtime config is ignored under `output/`, has no production routes, and is not deployed.
- No production test posts, uploaded images, reservations, orders or other operational records are created by verification. The production gallery starts empty; the administrator adds real posts.

Browser evidence: `docs/previews/banner-gallery-20261222/local-ui.json`. Production read-only verification is recorded below.

## Production deployment and verification

Source `f9c63e8` (gallery implementation `dd28c0e`) deployed to existing Worker `m31-myengga`, version `34aaf481-5b32-4dce-bf4a-073dcdb2eeb3`. Eight new/changed static files were uploaded. No migration, production gallery post/upload, operational record or secret change.

Production Chrome pass: KO/EN/TH × 390/1400px, footer link click after essential-only cookie choice, gallery rendering, heading below the fixed header, pagination below the gallery grid, no horizontal overflow or browser page errors. Anonymous management API returns 401; public listing returns pageSize 20. Eight deployed file SHA-256 values match source. The public gallery has zero posts until the administrator adds real content. Actual production administrator uploads and actual Instagram/Threads/Facebook app posting were not exercised; the complete authoring/upload/publish/export flow passed in the isolated browser fixture and workerd environment.

Evidence: `docs/previews/banner-gallery-20261222/production-ui.json` and `production-files.json`.
