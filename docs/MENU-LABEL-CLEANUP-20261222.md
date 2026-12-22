# Remove public production labels · 2026-12-22

Owner requested removal of “AI 연출 이미지” and similar wording everywhere in the site and menu. Scope is customer-visible presentation, not provenance history or copyright credits.

- PDF vector text labels removed by matching their bounding boxes and deleting only text-show operators: pages2,3,5,11,20,21,22,24,25.26 label lines/521 text operators. Includes staging captions, draft/sample stamps and old generic-image footer labels. Photo copyright marks retained.
- Page10 pre-existing flattened artwork footer cleared only in its flat background area; photograph stream stays byte-identical. Other drink-photo pending labels and unconfirmed lunch operating/price notes remain because they do not describe AI staging.
- All26 photograph streams byte-identical; other16 pages exact fingerprints. Every unrelated PDF word and position matches the source. Menu JSON byte-identical, no price/name/number/product changes.
- Five dictionary entries updated consistently in KO/EN/TH in locales.json/i18n.js; image-production disclaimers removed, useful zoom/currency wording retained. Two public print templates cleaned; four public HTML pages use a fresh language-script version. Selected active original/poster/bulgogi builders no longer add production labels.
- Historical design/provenance records remain accurate. Operational server/config/migrations unchanged. No forms submitted.

Validation: text-position audit, image/fingerprint preservation assertions, all6 changed builders syntax validation, language JS syntax, local3 languages ×2 widths browser check6 cases and Worker dry run passed. Source9b96594; selected final PDF and page paths are in design/menu-label-cleanup-20261222/verification.json.

## Production verification

Source173c79d deployed to existing Workerf995961c-eddc-404b-9771-78a7f228ac02. Production KO/EN/TH ×390/1400 home/menu/book checks passed six cases; no page errors or matching production-label wording in visible website text. Fifteen deployed files byte-match including PDF25,627,212bytes SHA-2560960bdbd0079bdf3d5a8e0e7dcc207d9a478e6ad306d94867f35298f5e2bb4cb, all10 new menu page images, dictionaries and both public print templates. Online27 pages retained. Evidence: docs/previews/menu-label-cleanup-20261222/{local-ui,production-ui,production-files}.json. No operational forms submitted.
