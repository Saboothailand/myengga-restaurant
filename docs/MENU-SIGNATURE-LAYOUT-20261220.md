# 17쪽 요리 페이지를 기존 메뉴 형식으로 통일 · 2026-12-20

사용자가 17쪽의 분할 사진/원형 썸네일 메뉴와 기존 번호형 메뉴 페이지를 비교하며 같은 형식으로 바꾸라고 요청했다. 수정 범위는 스크린샷의 **17쪽 명가의 요리**다.

## 원인과 변경 파일

- 기존 추가 페이지는 `design/menu-additions-20261220/expanded.mjs`의 `signature-dishes-expanded`에서 45% 연출 콜라주 + 작은 원형 사진 3개로 구성됐다. `dist/menu-additions-sample.css`의 `.split-copy`, `.menu-row`, `.round-photo`가 원본 메뉴와 다른 형식이다. 과거 샘플 원본은 유지한다.
- 기존 메뉴는 `dist/menu-board-renderer.mjs`와 `scripts/lib/menu-paper-approved.mjs`의 공유 로고·숯색 종이·패턴·테두리·제목 띠·흰색 명조/가격·번호 원을 사용한다. 이 렌더러를 바꾸지 않고 그대로 재사용한다.
- `design/menu-signature-layout-20261220/plan.mjs`에 갈비찜/육회/구절판 3개의 개별 사진과 메뉴 행을 배치한다. 가격·번호·3언어 이름은 현재 `menu.json`에서 가져온다. 5 갈비찜 S850/L1,600, 14 육회420, 75 구절판750.
- 원형 썸네일과 전체 높이 콜라주를 제거하고 원래 메뉴 사진을 685×480px 영역으로 확대한다. 음식이 잘리지 않도록 contain으로 배치한다. 갈비찜 추천 왕관1개는 사진 위에 유지한다.
- 로고는 기존 승인 메뉴에서 추출해 사용하던 PNG를 바이트 그대로 재사용한다. `approved-logo.png`가 그 입력이며 새 사진·로고를 생성하지 않는다.
- `scripts/build-menu-signature-layout.mjs`가 17쪽 한 장을 만든 뒤 직전 PDF `a31c521`의 다른25쪽을 그대로 복사한다. 온라인 미리보기는 새 페이지 PDF를 Poppler로 렌더해 사이트와 PDF를 일치시킨다.

## 검증

- 17쪽 외 **25쪽의 내용 스트림·이미지·크기 보존**, 메뉴 JSON 불변, 첫 검정 표지/2쪽 숯불 소개/마지막 예약 양식 유지.
- 텍스트 경계 검사에서 넘침·겹침 없음. 모든 메뉴 이름·설명·가격은 흰색, 사진 번호 원3개, 갈비찜 추천1개. [조판 측정](../design/menu-signature-layout-20261220/verification.json).
- 관련 메뉴 보존/출판/공개 제한 검사25개 통과. 전체 주문·급여 회귀는 이 이미지 한 쪽 변경에서 반복하지 않는다. PDF/미리보기 실제 렌더를 시각 확인했다.
- 새 배포 자산은 `dist/assets/menu-book-20261220-signature-layout/page-17.jpg`이며 기존 이미지/샘플은 지우거나 덮어쓰지 않았다.
- PDF는26쪽, 온라인은예약포함27쪽이며 Cloudflare25MiB 제한 이내다. 새 PDF 사본 `output/pdf/명가_메뉴북_요리페이지수정_26쪽.pdf`.

재생성: `MYEONGGA_CANVAS_MODULE=<Canvas 모듈 경로> node scripts/build-menu-signature-layout.mjs`. 영문 폰트는 현재 macOS Times New Roman을 사용하며 다른 환경은 `MYEONGGA_MENU_ENGLISH_FONT`를 지정한다. 이전 표지 전용 게시 스크립트 대신 이 스크립트를 마지막에 실행해야 현재17쪽을 재현한다.

UI 재검증: `MYEONGGA_PLAYWRIGHT_MODULE=<모듈 경로> MYEONGGA_CHROMIUM_PATH=<브라우저 경로> node test-support/menu-signature-browser.mjs`. 기본 로컬 주소는 `http://127.0.0.1:8147/ko/menu-book#page=17`.

## 로컬 화면 확인

KO/TH/EN × 1400/390px 6조합에서 17쪽·이전/다음·200% 확대·첫두쪽/이웃페이지/마지막 예약 양식 확인을 완료했다. 가로 넘침·JS 오류 없음. 모바일 한국어 PDF 다운로드 해시 일치. 200%에서 모바일 메뉴 이름은 약21.6px, 태국어 약13.4px로 표시된다. [UI 기록](previews/menu-signature-layout-20261220/local-ui.json). 확대 변환과 이미지 디코딩이 끝난 화면을 캡처했다. 실제 예약 제출 없음. Worker dry-run/구문/공백 검사 통과.

## 운영 반영 완료

- 코드 `a81344c` push·배포 완료. 기존 Worker 버전 `9f5d2f72-9d3b-48f0-ad5c-20d8602a7d22`.
- 운영 KO/TH/EN × PC/모바일6조합에서 새17쪽·넘김·200%확대·이웃페이지·예약 양식 확인 완료. 모바일 PDF 다운로드 해시 일치. [운영 UI](previews/menu-signature-layout-20261220/production-ui.json).
- 운영27개 이미지와 PDF 모두 로컬 게시본 SHA-256과 일치. PDF23,443,320 bytes, SHA-256 `c615f02862459818016532e050ba93d7ebe0a9e74c4eea7a2941f991be9a9e94`. [자산 확인](previews/menu-signature-layout-20261220/production-assets.json).
- 사용자 업무 자료·프린터·비밀 값·계정 변경/실제 예약 제출 없음. 보호된 영수증 보고서와 samples는 유지했다.
