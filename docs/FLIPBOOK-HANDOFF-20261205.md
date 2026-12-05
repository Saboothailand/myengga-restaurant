# Menu flipbook functional handoff — 2026-12-05

User scope: implement the supplied SABOO flipbook handoff without changing the approved Myeongga design. The catalogue (`/{ko,en,th}/menu`) remains separate from the book (`/{ko,en,th}/menu-book`). QR destination and PDF URL remain unchanged.

## Implementation

- `dist/book.js` fetches `/api/publishing/view/myeongga/menu-book` and mounts `flipbook-runtime.mjs`. Existing toolbar, hidden duplicate logo header, view-options panel and fixed safe-area footer are retained.
- StPageFlip 2.0.7: 780 ms curl, maximum shadow opacity .1, no artificial cover, responsive A4 fit. At >=1024 px the pairs are 1–2, 3–4, etc.; below this width one page is shown. Buttons, keyboard, category selection, mouse page edges/corners and mobile swipes navigate the book. Boundary/animation guards prevent repeated navigation.
- Zoom 100 → 150 → 200%, original-size reset/Esc, fit width, fullscreen, mouse pan and touch pinch/pan. Touch gestures are intercepted before the engine to prevent a pending one-finger flip during pinch. Zoom shield is isolated below the existing options panel.
- Five local page sounds, random/none support, .55 volume, 120 ms throttle and mute. BGM supports uploaded audio or YouTube, user activation/delay, .45 volume, configured loop position and cleanup. BGM is **off** in the published menu.
- Percentage-based text/icon/hotspot links and YouTube overlays; safe URLs, swipe/tap separation and propagation guards. Published pages contain **no overlays**. `contact` remains reserved/null as allowed by the handoff.
- Preload, loading/empty/failure states, per-image retry and API retry. Page hash persists navigation.
- `server/menu-book.mjs` returns the document contract from `dist/menu-book-config.json`, scoped to the existing Myeongga company. Private/future/expired documents fail closed; PDF availability controls the download action. Document metadata/cover share image replace generic site metadata.
- Existing Cloudflare assets are reused. No new Supabase project, bucket, login, database migration or publishing administration UI. The reference dashboard was explicitly informational. This public restaurant menu uses its existing stable image/PDF URLs rather than expiring Supabase URLs; it is not a private DRM distribution system.

## Dependency provenance

`dist/vendor/page-flip-PROVENANCE.json` records the official npm tarball integrity, upstream module hash, supplied ZIP hash and the small local lifecycle patch. Upstream 2.0.7 leaves its render RAF loop alive after destroy; the patch tracks/cancels that frame on destroy, including responsive rebuilds. Exact source replacements and final hash are recorded. Rendering settings and artwork are unaffected. MIT license is included. Sounds are copied unchanged from the existing supplied `gmp-reference/public/sounds/pb` project.

## Verification evidence

- Final full suite: 82/82 passing (72.8 s), including the mobile gesture decision regression. Targeted API/SEO/audio/overlay/gesture tests: 16/16 passing. Deployment dry-run passed.
- Local browser: desktop 1280×720 and 1366×900, mobile 390×844; one/two page layout, first/last boundary, category changes, next-page animation, resize, 150/200% zoom/reset, mute state, pan translation and Esc. No browser console errors in the normal viewer.
- A loopback-only fixture at port 9157 intentionally fails the first cover requests. Retry restores the 1323 px original image; an overlay link opens the intended catalogue in a new tab and leaves the book on pages 1–2. Fixture code/data remain ignored in `.local` and are not deployed.
- Audio throttle/volume/mute and uploaded BGM activation/delay/loop/cleanup are automated tests. Audible output, real iPhone multi-touch and external YouTube playback were not manually verified. Touch decisions are covered by automated regressions; mobile layout is browser-verified.
- All 15 page images are unchanged from Git HEAD. PDF remains 23,483,983 bytes, SHA-256 `efd910ae4d87296c295601a1b6ae14347f47a16d96e60af2d8ae5f853b7b425c`. No artwork/font generation was run.

## Configuration

Only `dist/menu-book-config.json` supplies the live menu document, page order, publication window, download flag, audio and optional overlays. Update this file and deploy through the existing workflow. Do not insert QA overlays/audio into production or expose operational/HR data through this public contract.

## Page sound follow-up

The original implementation swallowed audio play rejections and did not unlock a reusable audio context on interaction. It also only cued sound on the engine's `flipping` state, while a mouse user-fold can commit a page without that state. The correction preloads/decodes the original MP3 into Web Audio, resumes on pointer/touch/click/keyboard interaction, and plays at .55 gain, retaining HTML Audio as fallback. Committed user-folds/category changes also cue sound without duplicating normal button-flip audio. Mute is respected; enabling sound previews it. Blocked playback displays an enable-sound action rather than silently failing. Versioned module imports invalidate the prior audio implementation.

Evidence: the original MP3 decoded to 0.4516 s of non-silent audio (peak .6966) in the browser; HTML Audio accepted playback and advanced currentTime. The corrected local book reports `playing` after a real next-page click; no console errors. Targeted tests cover preload, context activation, throttle, mute, blocked playback/retry and cleanup (18/18 including SEO). No claim is made that hardware output or a physical iPhone silent switch was tested.

Final mouse regression: dragging the bottom-right corner from pages 1–2 commits pages 3–4 and records one successful sound start. Clicking Next then commits pages 5–6 and records exactly two total starts, confirming no duplicate cue. Sound on/off/preview controls also verified locally.

## iPhone Kakao in-app first-turn follow-up

The user reports silence specifically in iPhone Kakao's browser. Sound remains enabled by default on every fresh load. Prefer a preloaded, connected, inline native HTML audio element and invoke play synchronously in the navigation/release user gesture, with Web Audio as fallback. This avoids waiting for a potentially suspended AudioContext resume promise before attempting native playback. The options label explicitly says the sound is ON. No autoplay before a user gesture is promised, and no website change can override the host app's OS audio session or device volume.

Local browser evidence without touching sound settings: default aria-pressed=true; first Next click produced paused=false, muted=false, currentTime=.1636 on the native audio element and exactly one playback cue. Targeted API/SEO/audio tests 19/19 and deployment dry-run passed. A regression holds AudioContext.resume pending indefinitely and verifies native play still occurs synchronously. A physical iPhone/Kakao device remains untested; desktop playback state is not evidence of hardware output in that app.

## Android compatibility

The same default-ON, synchronous native play path is used on Android Chrome and app WebViews; there is no iOS-only user-agent branch. A rejected secondary AudioContext resume no longer reports blocked when the primary native media path succeeds. Native rejection still falls back to activated Web Audio exactly once. Regression tests cover both outcomes: 21/21 targeted tests passing; deployment dry-run passed. This is policy/logic compatibility coverage, not a physical Android or Kakao device audio-output test. Official references: https://developer.android.com/reference/android/webkit/WebSettings#setMediaPlaybackRequiresUserGesture(boolean) and https://developer.chrome.com/blog/autoplay .

## Confirmed media byte-serving defect

User reports continued silence in iPhone Kakao even with silent mode off and media volume raised. Live requests with iPhone/Kakao UA and `Range: bytes=0-1` returned HTTP 200 with all 18,060 bytes, no Content-Range and no Accept-Ranges. This is a concrete media-serving compatibility defect, separate from the earlier JavaScript activation fixes. Apple directs iOS media hosts to support byte-range requests: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/CreatingVideoforSafarioniPhone/CreatingVideoforSafarioniPhone.html . It is not yet proof of the sole cause on the user's physical device.

`server/page-audio.mjs` now serves only the five known page sounds through explicit single-byte-range handling: 206 + exact bytes + Content-Range/Length, 416 for unsatisfiable requests, HEAD support, suffix/open-ended ranges and If-Range handling. Unsupported multi-ranges return the full response as HTTP permits. Versioned sound5 asset URLs invalidate prior media cache entries. No audio waveform, menu artwork or page design changed.

Targeted tests: 25/25 (including exact two-byte iPhone probe, suffix/open-ended/bounded ranges, invalid ranges, validators and HEAD). Local first-turn native media playback advances currentTime (.1733 s) without errors. Physical iPhone/Kakao output remains a separate user/device verification; do not equate an Audio.play resolution with audible output there.

## User acceptance — 2026-12-05

After the sound5 byte-range fix, the user confirmed: “들린다” (the sound is audible) in the previously reported iPhone Kakao context, and requested final commit/push/deployment. The confirmed functional commit is `3e7df8e`. This supersedes the earlier lack of user-device output confirmation for that environment; it does not establish physical-device testing for every Android model/browser. The fix is on the canonical menu-book page, not restricted to the `?v=sound5` cache-refresh link. Default sound remains ON.
