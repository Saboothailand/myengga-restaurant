# 명가 추가 메뉴 샘플

현재 최신 사진판은 `node scripts/build-menu-vessel-edition.mjs`로 만듭니다. 사진 7장에 참고 기물을 반영한 26쪽이며 `design/menu-vessels-20261220/README.md`를 참조합니다. 아래 통합/개별 샘플 빌드는 사진 교체 전 보존판입니다.

현재 전체 메뉴북은 기존 15쪽과 추가 11쪽을 관련 분류에 배치한 **26쪽 통합본**입니다(온라인 예약 포함 27쪽). `node scripts/build-menu-complete.mjs`로 만들며, 목차/검증은 `design/menu-complete-20261220/`와 `docs/MENU-COMPLETE-20261220.md`를 참조합니다. 이 폴더의 6/9/11장 PDF는 비교·보존용 개별 샘플입니다. 아래 과거 빌드 명령을 실행한 뒤 전체 통합 순서로 돌아오려면 통합 빌드를 실행합니다.

제작 전 조사는 `docs/MENU-ADDITIONS-RESEARCH-20261220.md`를 먼저 읽습니다. 내용 원본은 `content.mjs`, 조판은 `dist/menu-additions-sample.css`, 생성된 편집 가능한 HTML은 `dist/menu-additions-sample.html`입니다. 사진 프롬프트·사용처는 `photo-prompts.md`와 `generated-images.json`에 있습니다.

`node scripts/build-menu-additions.mjs`로 6장, A4 PDF, 3mm bleed PDF와 합본을 생성합니다. 기존 출판 도구처럼 준비된 `@napi-rs/canvas`가 필요하며 Playwright/Chromium도 사용합니다. 외부에 준비되어 있으면 `MYEONGGA_CANVAS_MODULE`, `MYEONGGA_PLAYWRIGHT_MODULE`, `MYEONGGA_CHROMIUM_PATH`를 지정합니다. 도구 의존성을 설치하거나 변경하지 않고 기존 Codex 런타임의 준비된 패키지를 사용했습니다.

빌드는 git의 기준 커밋 `b0ad020`에서 PDF/설정/릴리스를 읽으므로 해당 커밋이 로컬 git 이력에 있어야 합니다. 승인된 기존 15쪽을 다시 그리지 않습니다. 새 페이지를 뒤에 붙이고 기존 예약 폼은 마지막에 둡니다. 기존 공개 다운로드 URL의 호환성을 위해 `Myeongga_Menu_15Pages.pdf`라는 파일명은 유지하지만 이 샘플의 내용은 21쪽입니다.

개별 A4 JPEG: `dist/assets/menu-book-additions/page-add-01.jpg`부터 `page-add-06.jpg`. 별도 전달용 PDF는 `output/pdf/Myeongga_Menu_Additions_6Pages_Sample.pdf`, `output/pdf/Myeongga_Menu_Additions_6Pages_Bleed.pdf`, `output/pdf/Myeongga_Menu_21Pages_Sample.pdf`입니다. `output/` 중간 산출물은 커밋하지 않고 배포 자산 및 재생성 소스를 커밋합니다.

로컬 실행: `npm run dev`, 주소 `http://127.0.0.1:8147/ko/menu-book#page=16` (언어 ko/th/en). UI 검사는 `node test-support/menu-additions-browser.mjs`이며 같은 Playwright 환경변수를 사용합니다. 확인은 localhost만 사용하고 외부 요청은 차단합니다. 스크린샷/검증 JSON은 `docs/previews/menu-additions-20261220/`에 남깁니다.

미확정 점심 시간·구성·세트 가격과 최종 삽입 위치를 확정하기 전의 샘플입니다. push·배포하지 않습니다.

추천 왕관은 `recommendations.mjs`의 배정(생갈비 3개·등심 2개·갈비찜 1개)을 `--expanded` 빌드에서 추가합니다. SVG로 표시하며 별도의 가격/상품 등급이나 운영 DB 필드는 만들지 않습니다. 적용 위치와 검수는 `docs/MENU-RECOMMENDATIONS-20261220.md`를 참조합니다.

게장 별도 소개는 `node scripts/build-menu-additions.mjs --crab-features`로 만듭니다. 승인된 기존 9장을 보존하고 양념게장/간장게장 2장을 뒤에 붙여 추가 샘플 11장, 합본 PDF 26쪽, 온라인 예약 포함 27쪽이 됩니다. 기존 차림표의 두 사진과 각각 700바트를 재사용하며, 새 사진 생성이나 추천 왕관 배정은 하지 않습니다. 별도 2장 PDF는 `crab-feature-pages.pdf`, 전체 추가 샘플은 `sample-11-pages.pdf`와 `sample-11-pages-bleed.pdf`입니다. 보존 근거와 검수는 `docs/MENU-CRAB-FEATURES-20261220.md`, `crab-preservation.json`, `crab-verification.json`을 참조합니다. push·배포하지 않습니다.
