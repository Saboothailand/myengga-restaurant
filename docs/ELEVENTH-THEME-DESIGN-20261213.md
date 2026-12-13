# 명가 11차 결과 · 2026-12-13 (Asia/Bangkok)

## 조사한 위치와 변경 범위

- 공통 색: `dist/theme.css`, 공개 원본 `dist/style.css`, 관리자 `dist/admin.css`, `dist/admin-manuals.css`, 메뉴북 `dist/book.css`, 개인정보 원본 `dist/privacy.html`의 인라인 색. `dist/`는 이 저장소의 직접 편집·배포 원본이며 별도 빌드 생성물이 아니다.
- 관리자 조립: `dist/admin.js render()`, `dist/admin.html`, 언어 처리 `dist/admin-i18n.mjs`와 `dist/admin-translations.mjs`. 모달은 `dist/pos-admin.mjs modal()`의 `.pos-dialog`, 체크박스는 공통 label/input.
- 오늘 데이터: 기존 `reservations`, 회사·사이트 범위 `pos_records`의 order/attendance/shift_week/stock/checklist 자료. `server/finance.mjs dailyReport()`의 결제 완료·방콕 결제일 기준을 그대로 읽는다.
- 출력: `dist/kitchen-ticket.mjs buildKitchenTicketHtml()`, `dist/print-80mm.mjs`, `dist/operations-admin.mjs previewPrint()/printPage()`, `dist/finance-admin.mjs closePrintHTML()`, `dist/hr-admin.mjs printPayroll()`, `server/kitchen-print.mjs`.

## A·B. 색 토큰

| 용도 | 이전 예시 | 이후 글자색 | 배경 | 이전 대비 | 이후 대비 |
|---|---|---|---|---:|---:|
| 본문 | #b9ad96 | #25231f | #faf8f3 | 2.09:1 | 14.78:1 |
| 보조 글자 | #aa9e87 | #625a4c | #faf8f3 | 2.49:1 | 6.41:1 |
| 금색 강조·숫자 | #d8b575 | #76551c | #fffdf8 | 1.92:1 | 6.69:1 |
| 밝은 금색 제목 | #dfc28a | #76551c | #faf8f3 | 1.62:1 | 6.41:1 |
| 건너뛰기 링크 | #765322 | #ffffff | #76551c | 1.19:1 | 6.80:1 |

- `--ink-primary:#25231f`, `--ink-muted:#625a4c`, `--ink-accent:#76551c`는 화이트에서만 정의한다. `--gold-text`는 글자용, `--gold-decoration:#d8b575`는 밝은 장식용이다. 기존의 각 밝은 글자색을 semantic ink의 fallback으로 보존해 블랙 RGB 팔레트는 유지했다.
- 히어로·숯불 사진은 화이트에서도 밝은 글자를 쓴다. 실제 적용 덮개 `rgba(0,0,0,.76)`/opacity 1을 브라우저에서 확인했다. 최대 밝기 사진 위 최악 배경 #3d3d3d 기준 밝은 금색 #e1c58f 대비는 6.51:1다. 첫 슬라이드의 더 높은 CSS 우선순위까지 처리했다.
- 화이트 reveal의 초기 흐림을 없앴다. 블랙 스크롤 효과·색은 유지한다. 사이드바 작은 보조 라벨은 블랙에서도 opacity .8 때문에 4.5 미만이 측정되어 **색을 바꾸지 않고 opacity만 1**로 했다.
- 메뉴북은 기존 독립 테마 키를 유지하며 기존 테마 버튼을 보기 설정 안으로 옮겨 두 테마를 실제 선택·검사할 수 있게 했다. 메뉴북 이미지/넘김 동작은 바꾸지 않았다.

## C. 실제 브라우저 대비 검사

로컬 http://localhost:8147, 저장 버튼 없이 조회. 일반 4.5:1, 24px 이상 또는 bold 18.66px 이상 3:1. 보이는 텍스트·입력 컨트롤의 계산된 색/크기/opacity/조상 배경을 읽어 자동 계산했다. 입력 값은 수집하지 않고 `[input control]`로 기록한다.

| 화면 | 화이트 | 블랙 | 검사 항목 수(두 테마) |
|---|---|---|---:|
| /ko | 통과 | 통과 | 205 |
| /ko/menu | 통과 | 통과 | 1853 |
| /ko/menu-book | 통과 | 통과 | 32 |
| /ko/magazine | 통과 | 통과 | 169 |
| /ko/contact | 통과 | 통과 | 75 |
| /ko/privacy | 통과 | 통과 | 81 |
| /ko/terms | 통과 | 통과 | 22 |
| /ko/zzz | 통과 | 통과 | 49 |
| /th | 통과 | 통과 | 255 |
| /th/menu | 통과 | 통과 | 2073 |
| /th/menu-book | 통과 | 통과 | 32 |
| /th/magazine | 통과 | 통과 | 169 |
| /th/contact | 통과 | 통과 | 75 |
| /th/privacy | 통과 | 통과 | 81 |
| /th/terms | 통과 | 통과 | 22 |
| /th/zzz | 통과 | 통과 | 49 |
| /en | 통과 | 통과 | 205 |
| /en/menu | 통과 | 통과 | 2075 |
| /en/menu-book | 통과 | 통과 | 32 |
| /en/magazine | 통과 | 통과 | 169 |
| /en/contact | 통과 | 통과 | 75 |
| /en/privacy | 통과 | 통과 | 81 |
| /en/terms | 통과 | 통과 | 22 |
| /en/zzz | 통과 | 통과 | 49 |
| /admin?section=today | 통과 | 통과 | 156 |
| /admin?section=bookings | 통과 | 통과 | 290 |
| /admin?section=sales | 통과 | 통과 | 232 |
| /admin?section=profit | 통과 | 통과 | 204 |
| /admin?section=inventory | 통과 | 통과 | 1848 |
| /admin?section=workforce | 통과 | 통과 | 282 |
| /admin?section=checklists | 통과 | 통과 | 138 |
| /admin?section=tables | 통과 | 통과 | 198 |
| /admin?section=employees | 통과 | 통과 | 152 |
| /admin?section=manuals | 통과 | 통과 | 297 |
| /attendance (로그인 전) | 고정 색 통과 | 고정 색 통과 | 26 |
| /checklists (로그인 전) | 고정 색 통과 | 고정 색 통과 | 56 |
| /kitchen (로그인 전) | 고정 색 통과 | 고정 색 통과 | 24 |
| /order (로그인 전) | 통과 | 통과 | 16 |

총 **76회 화면·테마 요청, 11,869개 글자/컨트롤 색 검사, 기준 미달 0개**. 고정 테마 직원 화면 3종은 테마 선택 기능이 없으므로 흰색·검정 요청 모두 같은 화면이며, 두 독립 테마를 구현/검사한 것으로 세지 않는다.

예외와 한계:

- 사진·그라데이션 240건 및 비활성 UI 5건은 JSON의 `exceptions`에 요소와 이유를 남겼다. 블랙 사진 덮개는 기존 상태를 보존했다. 모든 이미지 픽셀을 AA 통과했다고 주장하지 않는다.
- 메뉴북 래스터 이미지 속 글자, 외부 지도 iframe, 숨겨진 메뉴·대화창 전체 상태는 DOM 글자 색 자동 검사의 범위 밖이다. 이번 직원 페이지 검사는 로그인 전 화면이며 실제 근무·주문 데이터를 생성해 로그인 후 전 상태를 점검하지 않았다.
- CUA가 실제 브라우저를 순회하여 `test-support/contrast-browser.js`를 실행했다. `test-eleventh-theme.mjs`는 화면×테마 coverage, 모든 측정 결과, 예외 이유, 색 토큰 수식과 source-manifest를 자동 확인한다. CSS/HTML/관련 렌더러가 달라지면 오래된 측정으로 통과하지 않고 재측정을 요구한다. npm 단독으로 Chrome을 새로 구동하는 구성은 아니다.

근거: [공개](previews/eleventh/public-contrast.json), [관리자](previews/eleventh/admin-contrast.json), [직원](previews/eleventh/staff-contrast.json), [측정 소스 해시](previews/eleventh/source-manifest.json).

## D. 화면과 인쇄

- D1: `server/today.mjs todayReport()`와 인증된 GET `/api/admin/today`, `dist/today-admin.mjs mountToday()` 추가. /admin 기본 화면을 오늘로 하고 예약 수/다음 예약/진행 주문/주방 대기/오늘 결제 매출/미결제/체크리스트/최소재고/미승인 출퇴근/저장된 근무표의 근무자/알레르기 주문 등 11개 카드를 기존 화면에 연결했다. 저장된 시프트가 없으면 “저장된 근무표 없음”으로 표시한다.
- KO/EN/TH 카드 실시간 전환을 실제 브라우저에서 확인했다([문구 결과](previews/eleventh/today-languages.json)). 390px에서 11개 카드, 문서 폭375px로 가로 넘침 없음.
- D2: `dist/admin-unified.css` 공통 모달 border-box, 24px 동일 여백. 직원 추가 창에서 computed padding-left/right **24px/24px** 확인.
- D3: 공통 checkbox label은 inline-flex/8px gap, checkbox18px 고정. 주방 계정 “사용” label48.49px/checkbox18px로 인접 배치 확인.
- D4: `dist/print-header.mjs` 공통 흑백 로고·문서명·출력 방콕 날짜/시각·출력자. 80mm 주방/포장, 80mm·A4 마감, A4 근무표/체크리스트/재고/급여 출력에 재사용. 급여 설정 로고는 유지하며 머리글 위치로 통합했다.
- 자동 주방 PC 출력은 실제 프린터 계정, 브라우저 출력은 로그인 계정 표시를 쓴다. 계정 정보가 없는 문맥은 “미기록”으로 표시하며 가짜 출력자를 만들지 않는다. 출력 머리글과 본문은 검정이며 알레르기 검정 바탕·흰 글자 반전은 보존한다.
- 기존 주문·결제·VAT·재고·급여 계산, 인쇄 접수/완료 시점은 바꾸지 않았다. 새 테이블·컬럼·마이그레이션 없음. 운영 자료 생성·취소·삭제, TEST 정리, 실제 메일/프린터 출력은 하지 않았다.

## 전후 캡처

전 사진은 변경 전 viewport 캡처, 후 사진은 전체 페이지 캡처다. 같은 크기의 전후 픽셀 비교로 오해하지 않도록 원본을 각각 제공한다.

| 화면 | 전 | 후 |
|---|---|---|
| 공개 홈 화이트 | [전](previews/eleventh/before-home-white.jpg) | [후](previews/eleventh/after-home-white.jpg) |
| 정산 화이트 | [전](previews/eleventh/before-sales.jpg) | [후](previews/eleventh/after-sales.jpg) |
| 손익 화이트 | [전](previews/eleventh/before-profit.jpg) | [후](previews/eleventh/after-profit.jpg) |
| 매뉴얼 화이트 | [전](previews/eleventh/before-manuals.jpg) | [후](previews/eleventh/after-manuals.jpg) |
| 오늘 (신규) | 기존 화면 없음 | [PC](previews/eleventh/after-today.jpg) · [휴대폰](previews/eleventh/after-today-mobile.jpg) |
| 공통 모달·체크박스 | — | [24px 여백](previews/eleventh/after-dialog.jpg) · [주방 계정](previews/eleventh/after-kitchen-account.jpg) |

## 테스트와 릴리스

- 전체 회귀 **257/257 통과**. 이후 추가한 언어 전환 evidence 검사를 포함한 11차 전용 테스트 **7/7 통과**. 읽기 전용 Today(결제일·미결제·시프트·저재고·알레르기), 관리자 인증, 출력 중복 방지/이스케이프/방콕 시간/흑백/반전 경고 포함.
- 기존 로딩 경쟁 상태 테스트의 준비 코드에 새 today handler를 추가했다. 실제 로딩 완료/이전 요청 무시 검증은 그대로 유지했다.
- `npm run deploy:check`, 변경 JS 구문 검사, `git diff --check` 통과.
- 마지막 사용자 지시가 push·배포를 명시하므로 커밋 후 기존 main/Cloudflare Worker로 배포한다. 실제 커밋/Worker 버전/운영 GET 결과는 아래 릴리스 기록에 완료 후 추가한다.
- 실물 80mm 인쇄 품질·태블릿 카메라·저장된 Chrome 자격 증명 자동 채움은 이번 11차에서 실제 시험하지 않았으므로 완료로 표시하지 않는다.

## 운영 배포 완료

- 코드 커밋: **caceb24baaaadb6f44ae69d928c6053085a51d6b**. 앞선 미푸시 승인 테스트 커밋 `09c007a`와 함께 `origin/main` push 완료.
- 기존 Worker `m31-myengga` 배포 버전: **5590ba66-20af-46cf-be37-1f6b81d5f166**.
- `myeong-ga.com`, `www.myeong-ga.com`, 기존 `myengga.m31.app` 연결 유지. DB 마이그레이션·비밀값 변경 없음.
- 운영 GET: `/ko /th /en /ko/menu /th/menu-book /en/privacy /admin /admin/recipes /attendance /checklists /kitchen /order` 모두 200. `/api/admin/today`는 비로그인 요청에 401로 차단.
- 운영 CSS/JS 7개 응답 SHA-256이 로컬 커밋의 바이트와 모두 일치([기록](previews/eleventh/production-get-check.json)).
- 실제 운영 `/th` 화이트 브라우저 재측정: **145개 글자/컨트롤, 미달 0, 예외 0**([결과](previews/eleventh/production-home-contrast.json), [운영 캡처](previews/eleventh/production-home-white.jpg)).
- 현재 브라우저의 운영 관리자 세션은 로그인 전이어서 운영 Today의 인증 후 값은 읽지 않았다. 로그인 화면과 인증 차단 확인, 로컬 관리자 화면/격리 API 테스트, 배포된 모듈 해시 확인을 구분한다.
