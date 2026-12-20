# 양념게장·간장게장 추가 샘플

기준 커밋: `47dcba6`. 기존 15쪽과 추가 샘플 9장은 그대로 두고, 게장 두 메뉴를 큰 사진으로 소개하는 페이지를 뒤에 추가합니다. 기존 해물 요리 목록은 유지합니다. 운영 D1/R2에 쓰지 않으며 커밋까지만 합니다. push·배포하지 않습니다.

## 제작 전 조사

- `design/menu-additions-20261220/expanded.mjs:8`, `expandForReadability:26`: 해물 요리 페이지에는 간장게장·양념게장·해물탕이 작은 원형 사진과 함께 모여 있습니다. 게장 개별 소개 페이지는 없습니다.
- `design/menu-additions-20261220/content.mjs:15`, `renderAdditions`: 이름·번역·가격은 `dist/menu.json`에서 읽습니다. 두 게장 모두 현재 가격은 **700바트**입니다. 추가 페이지에도 이 값을 읽어 사용합니다.
- 기존 메뉴 사진 `dist/assets/yangnyeom-gejang-v2.jpg`, `dist/assets/ganjang-gejang-plated-v2.jpg`는 둘 다 **1536×1024**이며 어두운 배경의 게장 사진입니다. 별도 사진 생성 없이 재사용할 수 있습니다. 이를 실제 매장 촬영 사진이라고 단정하지 않습니다.
- `scripts/build-menu-additions.mjs:14`부터 페이지 수와 PDF/이미지/온라인 연결을 생성합니다. 기존 `--expanded` 9장 빌드는 유지하고 `--crab-features`로 2장만 덧붙입니다. 기존 6장·9장 PDF는 보존합니다.
- `design/menu-additions-20261220/recommendations.mjs:2`의 승인된 추천은 생갈비 3·등심 2·갈비찜 1입니다. 게장의 왕관 개수는 아직 정하지 않았으므로 임의로 부여하지 않습니다.

## 수정 방법

1. A4 다크 시그니처 2장(양념게장, 간장게장)을 새 원본 모듈과 전용 CSS로 제작합니다. 큰 사진·금색 로고·한국어/영어/태국어 이름·700바트 가격·짧은 설명을 배치하며 발음 표기는 넣지 않습니다.
2. 기존 9장 뒤에 두 페이지를 추가해 추가 샘플 11장, 인쇄 합본 26쪽, 온라인은 예약 페이지 포함 27쪽으로 만듭니다. 기존 메뉴 목록에 있는 같은 메뉴는 목록 안내이며 새 페이지는 큰 사진 소개이므로 의도된 중복입니다. 최종 삽입 순서는 계속 사장님 확인 사항입니다.
3. 원본 파일·메뉴 JSON·기존 15쪽·기존 9장 화면·기존 추천 개수·점심 미확정 값은 보존합니다. 첨부 사진은 음식/연출 참고로만 사용하고 그대로 사이트 자산에 복제하지 않습니다.
4. 페이지 넘김/확대/PDF 및 세 언어 PC·모바일 검사와 가격/보존 검사를 수행합니다. 실제 인쇄물과 실제 휴대폰 하드웨어 검증은 구분합니다.

제작 결과와 테스트 증거는 완료 후 덧붙입니다.

## 제작 결과

| 추가 번호 | 전체 번호 | 메뉴 | 가격 | 사진 출처 |
|---|---|---|---|---|
| 10 | 25 | 양념게장 | 700 ฿ | 기존 `assets/yangnyeom-gejang-v2.jpg` |
| 11 | 26 | 간장게장 | 700 ฿ | 기존 `assets/ganjang-gejang-plated-v2.jpg` |

- 새 원본: `design/menu-additions-20261220/crab-features.mjs:2`의 페이지 계획과 `renderCrabFeatures:9`. 이름·영어·태국어·가격·사진 경로는 현재 메뉴 JSON에서 읽습니다. 설명은 매운 양념/간장 양념이라는 음식의 특성만 적고 원산지·등급·기간·제공 구성 주장은 추가하지 않았습니다.
- 전용 스타일: `dist/menu-crab-features.css:2`부터. 사진 높이 178mm, 바깥 안전 영역 12mm, 한글 메뉴명 30pt, 가격 24pt, 설명 12pt, 영어·태국어 설명 9pt입니다.
- 빌드: `scripts/build-menu-additions.mjs:16`의 `--crab-features` 분기. `preserveNineSamplePages:22`가 기준 커밋 `47dcba6`의 기존 9장 PDF를 직접 복사하고 새 2장만 붙입니다. 온라인 JPEG 1~9도 해당 커밋의 바이트를 그대로 사용합니다. 따라서 재렌더링/스크린샷 압축 차이가 기존 페이지에 반영되지 않습니다.
- 기존 해물 목록과 추천 왕관은 보존했습니다. 두 게장에 새 왕관 개수는 임의로 배정하지 않았습니다.
- 첨부 참고 사진은 복제하지 않았고 새 이미지 생성도 하지 않았습니다. 기존 사진 원본을 그대로 사용했습니다.

### 산출물

- 게장만 2장: `design/menu-additions-20261220/crab-feature-pages.pdf`
- 추가 샘플 11장: `design/menu-additions-20261220/sample-11-pages.pdf`
- 3mm 재단 여유 11장: `design/menu-additions-20261220/sample-11-pages-bleed.pdf`
- 전체 합본 26쪽: `output/pdf/Myeongga_Menu_26Pages_Sample.pdf` (공개 URL 호환용 배포 자산은 기존 이름 `dist/downloads/Myeongga_Menu_15Pages.pdf` 유지)
- A4 미리보기: `docs/previews/menu-crab-features-20261220/crab-page-1.jpg`, `crab-page-2.jpg`, `crab-spread-preview.jpg`
- 온라인: 기존 15쪽 + 추가 11쪽 + 기존 예약 폼 = **27쪽**. 예약 폼 동작을 변경하거나 실제 예약을 제출하지 않았습니다.

## 검증 증거

- `crab-preservation.json`: 기존 15쪽 PDF 내용 스트림/이미지, 승인된 9쪽 PDF 내용 스트림/이미지 보존. 기존 JPEG 9개는 바이트까지 동일합니다. 메뉴 JSON·두 게장 사진 원본·기존 6장/9장 PDF 4개도 바이트까지 동일합니다.
- 메뉴 가격 출처 32곳이 JSON 값과 일치합니다. 새 게장 2쪽의 이름·3언어·사진·가격 연결, 원본 9장 보존 및 2장 별도 PDF를 회귀 검사에 추가했습니다.
- A4 안전 영역 이탈 0건, 깨진 이미지 0건. Poppler로 최종 게장 PDF 2쪽을 렌더해 한국어·영어·태국어와 사진/가격 배치를 확인했습니다. 실제 종이 출력은 확인하지 않았습니다.
- 세 언어 × PC 1400px/휴대폰 390px **6조합**, 추가 페이지 **66회** 이동·확대·PDF 다운로드 **6회 해시 일치**. 가로 넘침·JS 오류 없음. 게장 25/26쪽 PC·모바일 화면도 저장했습니다. 검사 스크립트는 페이지 번호뿐 아니라 실제 이미지 표시와 그리기 프레임을 기다린 뒤 촬영하도록 보완했습니다.
- 기존 고정 페이지 수를 검사하던 테스트 기대값을 온라인 27쪽/인쇄 26쪽으로 갱신했습니다. 첫 전체 테스트에서 발견된 도메인 테스트의 예전 25쪽 기대값도 갱신했고, 예약 폼이 마지막에 유지되는 검사는 그대로 둡니다.
- `npm run deploy:check`: **dry-run 통과**. 합본 **24,102,810바이트**, 25MiB 제한 이내. 실제 배포는 실행하지 않았습니다.

### 로컬 재현

```sh
npm run dev
node scripts/build-menu-additions.mjs --crab-features
npm test
MYEONGGA_UI_OUTPUT=docs/previews/menu-crab-features-20261220 node test-support/menu-additions-browser.mjs
npm run deploy:check
```

빌드/UI 검사는 기존과 같이 Playwright/Chromium/Canvas 경로가 필요한 환경에서 `MYEONGGA_PLAYWRIGHT_MODULE`, `MYEONGGA_CHROMIUM_PATH`, `MYEONGGA_CANVAS_MODULE`을 지정할 수 있습니다. 새 패키지는 설치하지 않았습니다.

주소: `http://127.0.0.1:8147/ko/menu-book#page=25` (`ko` 대신 `th`, `en`도 동일). 기존 6/9장 빌드 옵션도 유지합니다. 원본 15쪽의 기준 커밋 `b0ad020`, 승인된 9장 기준 `47dcba6`이 로컬 이력에 있어야 합니다.

운영 D1/R2 쓰기·설정/비밀키 변경 없음. `docs/tableone-pos-receipt-report.md`, `samples/`, `codex/print-width-wip`은 건드리거나 커밋하지 않았습니다. **커밋까지만; push·배포하지 않음.** 최종 테스트 수와 커밋 해시는 완료 시 기록/보고합니다.

### 최종 테스트

`npm test`: **342개 통과, 실패 0개** (최종 빌드 후 전체 실행). UI 6조합/66페이지/다운로드 6회, PDF/원본 보존, dry-run, JS 구문 및 `git diff --check`가 모두 통과했습니다. 최종 커밋 해시는 완료 응답에 보고합니다. **push·배포하지 않았습니다.**
