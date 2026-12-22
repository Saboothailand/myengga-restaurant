# Restaurant identity and page titles — 2026-12-22

The site identity now describes Myeongga as a Korean BBQ restaurant in Bangkok Koreatown. Korean home title: `명가 | 방콕 코리아타운 숯불구이·한식당`. English: `Myeongga | Korean BBQ Restaurant in Bangkok Koreatown`. Thai: `มยองกา | ร้านอาหารเกาหลีและปิ้งย่าง โคเรียนทาวน์ กรุงเทพฯ`.

A shared title formatter supplies browser, Open Graph and Twitter titles for localized public pages. Menu/category prices, stories, menu book, location/reservations and policies each have their own purpose followed by the restaurant name/location. Article and gallery post titles retain the actual post title. Generic underlying book-document titles no longer override the public page identity. Static HTML fallback titles and the administrator title are also aligned.

The gallery's public heading is `명가 메뉴·홍보 갤러리` (with EN/TH equivalents), with introductory copy describing menu photography and promotional banners. Footer navigation remains `배너 갤러리` for continuity. The restaurant logo/name, URLs, menu artwork/PDF and operational data are preserved.

Verification: existing gallery and worker tests pass; deployment dry run passes. Local read-only rendering checks all 24 main page/language combinations for HTTP 200 and matching document/Open Graph titles. Evidence: `docs/previews/page-titles-20261222/local.json`. Production verification will be recorded after deployment. Search engines and social platforms may retain their own earlier cached previews until they recrawl.
