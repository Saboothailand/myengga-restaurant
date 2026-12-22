# Approved dish photos · 2026-12-22

Owner instruction: “이제 사이트와 메뉴에 적용해둬”. Photo-only release from production source 486d976; unrelated pending printer work and migration 0009 excluded.

- Website aliases and thumbnails: no.65 제육볶음 (round iron and wood), no.86 간장게장 (ivory plate, reduced roe), no.5 갈비찜 (oval iron and wood).
- Menu JSON is byte-identical to the base: names, numbers, prices, variants and product identities preserved.
- PDF pages 6/17: replace galbijjim photo streams; pages20/22: replace crab streams. Flattened page18 photo panel now contains 65/66/67 while preserving all text and the other photo panels. Flattened page23 crab thumbnail replaced. All prior drawing streams retained; other20 pages have identical fingerprints.
- Full-size website JPEGs retained separately from size-limited PDF JPEGs. Menu PDF26 pages, online27 including existing reservation page. Instagram exports remain separate.
- Selected built-in image_gen files and prompts are in design/approved-menu-photos-20261222. These are AI reference composites, not untouched original food photographs.

Validation: build script verifies PDF fingerprints, base PDF SHA, menu JSON equality and Cloudflare asset limit. Related menu/worker tests20 passed; deploy dry run passed. Browser and production evidence are recorded separately after execution.

No DB migrations, operational settings, orders, reservations, employee records or printing jobs changed by this release.
