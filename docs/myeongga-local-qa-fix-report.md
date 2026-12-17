# 명가 로컬 점검 수정 보고서 · 2026-12-17

후속 상태: 2026-12-18 사용자 push·배포 승인으로 운영 반영 완료. [배포 기록](DEPLOYMENT-LOCAL-QA-20261218.md). 아래의 “커밋 전용” 표기는 원래 로컬 작업 당시 범위다.

## 작업 범위와 선행 조사

아래 원인·수정 계획은 코드 수정 및 로컬 마이그레이션 적용 전에 작성했다. 확인 대상은 `127.0.0.1:8147`뿐이다. 운영 D1/R2 접근·설정 변경·메일 발송·push·배포를 하지 않는다. 기존 API·데이터 구조와 세무 문서/번호 카운터를 보존한다.

### 1. 로컬 API 500

- 원인: 로컬 `d1_migrations`에는 0001~0006까지만 있고 `0007_fiscal.sql`, `0008_cashier_accounts.sql`이 빠졌다. `sqlite_master`의 `pos_fiscal%` 테이블은 0개다.
- 실제 예외: 로컬 Wrangler에서 동일 SQL을 실행해 **`no such table: pos_fiscal_documents: SQLITE_ERROR`**를 재현했다. Worker `server/worker.mjs` 마지막 fetch catch는 내부 예외를 공개하지 않고 일반 500으로 바꾼다. 따라서 HTTP 서버 출력에는 GET 500만 있고 예외 문자열이 없다. 로컬 D1 재현 로그 `.local/wrangler.log`에서 정확한 예외를 확인했다.
- 경로: `server/fiscal.mjs:17` fiscalReporting, `:18` fiscalDocuments, `:46` fiscalAPI state. `orderId`가 있으면 disabled여도 기존 발행 문서를 보존·표시하려고 조회한다. orderId가 없으면 조회하지 않아 200이다. disabled일 때 빈 문서를 돌려주는 식으로 숨기면 기존 문서 이력을 잃으므로 그렇게 고치지 않는다.
- `server/today.mjs:2` todayReport → dailyReport → fiscalReporting, `server/order-statistics.mjs` statisticsAPI도 같은 조회를 거친다.
- 수정 방법: `npm run db:local` (wrangler d1 migrations apply --local --config wrangler.local.json)로 누락된 두 파일만 로컬 적용. 이미 발행된 문서·카운터 UPDATE/DELETE 없음. 적용 전후 문서/카운터 상태를 확인한다.
- 화면 원인: `dist/pos-admin.mjs:69` detail이 fiscalOrder를 await한 뒤 업무 버튼을 만든다. `dist/fiscal-ui.mjs:37`은 실패를 잡지 않아 버튼 생성이 끊긴다. fiscal 조회 실패를 창 안에 알리고 세무 버튼/수동 결제 대체는 막되 비세무 주문 확정·정정·취소는 유지한다. `today-admin.mjs:9`, `sales-admin.mjs:8`, `operations-admin.mjs:40`의 초기 조회 실패에는 안내와 재시도 버튼을 제공한다.
- 시작 시 누락 이유: package.json의 dev는 Wrangler 실행만 하고 db:local은 별도 명령이다. 이번에는 시작 구조를 임의 변경하지 않는다. 제안: 향후 별도 dev 준비 명령으로 로컬 미적용 여부 확인→명시적 로컬 적용→시작을 묶기. 원격 플래그를 넣지 않도록 고정한다.

### 2. 결제 창 오류 위치·PromptPay

- 원인: `dist/pos-admin.mjs:21` context.error가 `querySelector('dialog[open]')`로 최초(뒤쪽) 창을 찾는다. `dist/fiscal-ui.mjs:38–49`는 중첩 결제 창에서도 같은 c.run을 사용한다.
- 서버 근거: `server/fiscal.mjs:54` qr_confirm은 `config.promptPayId && b.qrConfirmed===true`가 조건이다. QR 생성 이력 자체를 서버에서 검사하지 않는다. 임의로 서버 결제 조건을 바꾸지 않는다.
- 수정 방법: 마지막 열린 창 내부에 오류를 표시. state의 기존 promptPayAvailable을 사용해 QR 선택 즉시 설정 안내, QR 미표시/미확인 때 순서 안내. 화면 QR 표시 후 금액/결제 구성 변경 시 QR·체크 초기화를 유지한다. 안내 4개 언어, 영수증 언어 설정 유지.

### 3. QR 장바구니

- 원인: `dist/order.mjs:136–137` sessionStorage 임시본과 공통 엔진 서버 cart를 보존한다. `:304` 409 후 재조회 버튼은 주문만 갱신하고 기본 메뉴 화면에 남으며 보존된 바구니 안내가 없다. quantity 제출 `:197–198`은 새로 담기를 새 줄로 추가하므로 합산 수량을 알아보기 어렵다.
- 수정 방법: 기존 구조/가격/저장 방식 그대로, 409 시 보존 안내와 바구니 화면을 제시한다. 새로고침 뒤에도 바구니로 돌아가 기존 수량을 확인하게 한다. 동일 메뉴 재추가 시 합산 수량 안내를 표시하되 다른 요청사항의 줄을 임의 병합하지 않는다. KO/TH/EN/MY.

### 4. 캐셔 상세 열

- 원인: `dist/pos-admin.mjs:79` 주문 표 9열의 텍스트와 기본 표 최소 폭으로 오른쪽 상세 열이 가려진다.
- 수정 방법: 표 순서와 데이터는 유지하고 주문 표에만 클래스를 붙여 1280px 이상에서 폭·열·줄바꿈을 제한한다. 모바일 내부 가로 스크롤 유지.

### 5. 모바일 메뉴 분류

- 원인: `server/seo.mjs:67` 검색/기본 HTML용 menu-category-links와 기존 `.tabs`가 함께 렌더링된다. `dist/style.css:154`는 모두 표시한다.
- 수정 방법: 모바일에서만 `.menu-category-links` 숨김. PC는 검색 가능한 분류 링크/기존 UI를 유지한다.

### 6. 한국어 화면 영어 중복

- 원인: admin-translations는 다국어 제목의 KO 항목이 없으면 원문을 유지한다. 테이블 폼/직원 연결/관리자 제목의 이중 언어 원문이 남는다. 캐셔 HTML은 admin-i18n을 로드하지 않아 기존 공통 번역도 적용되지 않는다. kitchenSummary는 영어 원문을 반환한다.
- 관련 위치: `dist/admin.js:378` names, `pos-admin.mjs:25–43,52–64,79` 테이블·주방·주문 표, `hr-admin.mjs:124,139` 직원 연결, `table-service.mjs` 주방 인쇄 제목, `admin-promotions.mjs:3`, `cashier.mjs:11–15`, `cashier.html:1`, `admin-translations.mjs`.
- 수정 방법: 기존 공통 번역에 정확한 KO/EN/TH 매핑과 주방 상태 수량 패턴을 추가. 캐셔에도 같은 언어 선택/번역을 연결. 계산 전용 언어·손님 영수증 언어·인쇄문서의 의도된 다국어는 변경하지 않는다. QR·VAT·POS·OT·CSV 같은 기능명은 유지.

### 7. 홈 여백

- 조사 위치: `dist/index.html:9–12`, `dist/style.css` hero/intro/section-pad. 실제 로컬 PC 렌더의 요소 크기/위치를 측정한 뒤 불필요한 구간만 줄인다. 제목 오른쪽 여백은 편집형 레이아웃일 수 있어 측정 후 판단을 덧붙인다.

## 실행·검증 결과

조사 완료 후 아래에 실제 변경과 검증 결과를 기록한다. 커밋까지만 하며 push·배포하지 않는다.

### 7. 측정 후 수정 계획 보완 (여백 변경 전)

1400×900 실제 렌더에서 hero 끝=900px, story 시작=900px로 중간 빈 섹션은 없다. story의 위·아래 padding 110px가 비어 보이는 원인이다. 데스크톱 story 위 padding만 72px로 줄이고 아래/모바일은 유지한다. 제목 오른쪽은 기존 3열(낙관·제목·본문) 구성의 여백이므로 변경하지 않는다.

## 실제 변경 파일과 동작

| 항목 | 변경 파일 | 반영 | 유지한 것 |
|---|---|---|---|
| 1 | 로컬 D1 마이그레이션 / `dist/fiscal-ui.mjs`, `dist/fiscal-i18n.mjs`, `dist/pos-admin.mjs`, `dist/today-admin.mjs`, `dist/sales-admin.mjs`, `dist/operations-admin.mjs` | 누락 스키마 추가. 영수증 조회 실패를 상세 창에 표시하고 확정·정정·취소 생성 계속. 자료 조회 실패 카드와 재시도 | 서버 SQL·disabled 이력 조회·API 이름 유지. 영수증 상태를 모르면 일반 결제 버튼으로 우회하지 않음 |
| 2 | `dist/pos-admin.mjs:21`, `dist/fiscal-ui.mjs:38–49`, `dist/fiscal-i18n.mjs` | 마지막 열린 모달에 오류. 기존 promptPayAvailable로 설정 안내. QR 표시/확인 순서 안내 | 서버 qr_confirm 조건·입금 직접 확인 방식·금액/번호 계산 유지 |
| 3 | `dist/order.mjs`, `dist/order.css` | 409이면 보존 안내+바구니. 주문 재조회 후에도 바구니로 돌아옴. 브라우저 새로고침 때 보존 수량 표시. 담기 후 동일 메뉴의 합산 수량 안내 | 장바구니 구조·sessionStorage 키·서버 draft·API payload·수량/가격 계산 유지. 요청사항이 다른 줄을 합치지 않음 |
| 4 | `dist/pos-admin.mjs`, `dist/admin-unified.css:66–75` | 기존 주문 표에만 클래스. 1280px 이상 열 폭·줄바꿈 조정 | 열 순서·데이터·모바일 내부 스크롤 유지 |
| 5 | `dist/style.css` | 760px 이하에서 menu-category-links만 숨김 | 인터랙티브 tabs·PC 분류 링크·검색용 HTML 유지 |
| 6 | `dist/admin-translations.mjs`, `dist/cashier.html` | 정확한 KO/EN/TH 라벨 매핑. 주방 상태+수량·상세 주방 접두어 번역. 캐셔에 기존 공통 언어 선택/번역 연결 | 기존 계산 화면/영수증 언어 설정, 문서의 TH/EN 병기, 실제 직원 이름·메모·주문 기록 유지 |
| 7 | `dist/style.css` | PC story 위 padding 110px→72px | 오른쪽 여백·3열 배치·모바일·다른 섹션 유지 |

한국어에서 제거한 이중 표기는 테이블관리/층 폼·목록·삭제, 주방 인쇄 설정, 출퇴근, 급여 목록, 직원 연결·주문 계정, 코스·세트 검토, 캐셔 메뉴·제목·테마 버튼, 주문 표 주방/대기 상태, 상세 주방 접두어다. EN/TH 선택 시 번역을 유지한다. POS·VAT·QR·CSV 등 기능 약칭과 인쇄물의 의도된 다국어 병기는 그대로다.

### 로컬 API 재확인

`docs/previews/local-qa/api-after.json`에 `/api/admin/today`, statistics day/month, `/api/pos/fiscal?orderId=…` HTTP 200을 기록했다. `local-schema-after.json`: 0007/0008 적용, 실제 로컬 세무 문서 0건·카운터 0건. 기존 세무 문서/카운터의 수동 수정·삭제는 없었다.

### 검사 환경과 한계

화면 크기는 PC 1400px·휴대폰 390px다. 로컬 서버의 실제 화면과 API 읽기를 확인했다. 결제·QR 주문·충돌은 같은 8147 화면을 사용하되 API 쓰기를 메모리 SQLite fixture로 대체해 검증한다. 이 fixture만 TEST 상호·기기를 사용하며 기존 로컬 DB의 설정/주문/세무 원장에 시험 결제를 남기지 않는다. 실제 결제·메일·인쇄·운영 D1/R2 접근은 없다.

재현 가능한 UI 검사: `PLAYWRIGHT_MODULE=<설치된 Playwright 모듈 경로> CHROME_PATH=<로컬 Chrome 경로> node test-support/local-qa-browser.mjs` (기존 로컬 도구 사용). 기능 검사는 `npm test`. 검증 결과·캡처는 `docs/previews/local-qa/`에 보관한다.

### 장바구니 안내 캡처 확인 후 색 보완 계획 (적용 전)

`dist/order.css:2`의 기존 `#order-message{color:#f0c884}` 때문에 새 보존 안내도 화이트 배경에서 옅게 보였다. 화이트 테마에서만 기존 글자용 강조 토큰 `--ink-accent`를 사용하고 블랙은 유지한다. 저장/계산/레이아웃 변경은 없다. 안내가 실제 표시된 바구니 상태를 두 테마에서 추가 측정한다.

## 최종 검증 결과

- **전체 회귀 테스트 300/300 통과**, 실패·취소·건너뜀 0. `npm test`, 약 77초. [기록](previews/local-qa/full-test-summary.json).
- **로컬 UI 121/121 통과**, JavaScript 오류 0. [UI 기록](previews/local-qa/ui-check.json).
- **기존 QR UI 회귀 59/59 통과**, JavaScript 오류 0. [QR 기록](previews/local-qa/qr-regression/browser-check.json).
- 관리자 20·공개 48·직원 8 조합의 대비 기준 미달 0. 메뉴북은 별도 테마 키로 3언어×2테마를 다시 측정했다. 실제 보존 안내도 별도로 측정해 화이트 **6.693:1**, 블랙 **12.383:1**을 확인했다. [안내 대비](previews/local-qa/guest-contrast.json).
- `git diff --check`, 변경 JS 구문 확인 통과.

| 시나리오 | 결과 |
|---|---|
| 오늘 / 손익 / 할인 통제 / 정산 실제 로컬 표시 | 통과 |
| 해당 화면 GET 실패 → 안내+재시도 → 회복 | 통과 |
| fiscal GET 강제 실패 → 정정·취소 유지 / 상세 안내 표시 | 통과. 일반 결제 우회 버튼은 표시하지 않음 |
| 손님 QR 접수 → 캐셔 상세 → 기존 확인창 → 확정 | 메모리 fixture에서 실제 API/브라우저 통과 |
| POS TEST 설정에서 현금 결제·영수증 / 균등 분할 | 메모리 fixture에서 통과. 합계 10,700 satang 유지 |
| PromptPay ID 미입력 선택·QR 표시 클릭 | 현재 결제 창에 설정 안내/오류 표시 |
| QR 미표시 확인 / 서버 qr_confirm 응답 | 맨 위 결제 창에 순서 안내, 뒤 창 오류 없음 |
| 첫 주문 결제 직후 이전 revision으로 추가 접수 | 실제 409 재현. 바구니 유지·재조회·브라우저 재접속 후 수량 그대로 |
| 같은 메뉴 다시 담기 | 합산 수량 증가 안내, 요청이 다른 줄은 합치지 않음 |
| 캐셔 상세 열 1400px / 1280px | 내부 가로 스크롤 없이 버튼 표시 |
| 캐셔 390px | 문서 밖 넘침 없음, 표 내부 스크롤 유지 |
| 메뉴 390px KO/TH/EN | 버튼형 tabs만 표시 |
| 한국어 중복 영어 / EN 선택 | KO 정리·EN 전환 확인, 정확한 라벨별 KO/EN/TH 단위 검사 통과 |

검사 도구도 보완했다. `test-thirteenth-polish.mjs`의 가짜 DOM이 dialog 목록과 오류 노드를 구분하고 맨 위 창 선택을 검증한다. `test-support/qr-sessions-browser.mjs`의 이전 화면 비교 기준을 변경 가능한 HEAD 대신 기존 커밋 `d31e03b`로 고정하고 로컬 URL/결과 경로를 인자로 지정할 수 있게 했다. 제품 데이터나 API 구조 변경은 아니다. `test-local-qa.mjs`에 번역·안내·실제 브라우저 검증 결과의 회귀 검사를 추가했다.

## 화면 캡처

- 캐셔: [변경 전](previews/local-qa/cashier-before.png) / [1400px](previews/local-qa/cashier-1400.png) / [390px](previews/local-qa/cashier-390.png)
- [영수증 조회 실패에도 업무 버튼 유지](previews/local-qa/fiscal-failure-core-actions.png)
- [PromptPay 오류가 결제 창 안에 표시](previews/local-qa/promptpay-missing-top-dialog.png)
- [보존된 장바구니](previews/local-qa/guest-retained-basket.png)
- 모바일 메뉴: [한국어](previews/local-qa/menu-ko-390.png) / [태국어](previews/local-qa/menu-th-390.png) / [영어](previews/local-qa/menu-en-390.png)
- [테이블 한국어 표기](previews/local-qa/admin-tables.png), [손익](previews/local-qa/admin-profit.png), [정산](previews/local-qa/admin-sales.png)
- [홈 이야기 여백](previews/local-qa/home-story-after.png)

## 수정하지 않은 것과 이유

- 서버 계산·주문/결제/QR API·데이터 구조: 로컬 스키마 누락과 화면 처리 문제이므로 변경할 필요 없음.
- 운영 D1/R2·운영 TEST 데이터·메일·배포: 이번 범위에서 금지. 접근/발송하지 않음.
- 기존 세무 문서·번호 카운터: 수동 변경·삭제 없음. 실제 로컬 D1의 문서/카운터는 계속 0건. 테스트 발행은 메모리에만 존재하며 기존 기록을 수정/삭제하지 않음.
- dev 자동 마이그레이션: 시작 구조 변경은 하지 않고, 상단에 보완 방법을 제안으로 남김.
- PC 메뉴 분류 링크·홈 제목 오른쪽 여백·인쇄물 다국어 병기·계산/영수증 언어: 기존 목적과 설정을 유지.

**커밋까지만 진행. push·배포하지 않음.** 로컬 서버는 계속 `http://127.0.0.1:8147`에서 실행한다.

## 커밋

- 코드·보고서·검증 자료: **`8af8525`** (`Fix local QA recovery, checkout feedback and Korean interface labels`).
- 이 커밋 번호를 보고서에 남기는 후속 문서 커밋도 로컬에만 보관한다. **push·배포하지 않음.**
