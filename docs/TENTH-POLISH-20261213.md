# 명가 10차 · 승인 보안 / TEST 오류 / 관리자 정렬

2026-12-13 · 기존 9차 `d0afa06`과 배달 간격 수정 `bc2344e`를 기준으로 작업. **커밋만, push·배포 없음.** 운영 TEST-0001 취소·입고 정리·레시피 변경·채널 변경을 하지 않았다.

## 사전 조사

- A: `dist/pos-admin.mjs detail()/act()`, `delivery-admin.mjs openDelivery() 취소`, `operations-admin.mjs discountDialog()`. 서버 승인은 `pos-api.mjs` 및 `discounts.mjs`의 기존 인증/감사 흐름. 캐시어에서도 공통 화면 재사용.
- B1: `request-controls.mjs requestEditor()`가 선택한 알레르기 표시 문구를 저장했다. `request-buttons.mjs`, `kitchen-ticket.mjs`, `kitchen.mjs`, `table-service.mjs`가 그 문자열을 그대로 출력했다.
- B2: `server/profit.mjs profitReport()`는 주문일 범위의 confirmed/closed를 매출로 집계했다. `finance.mjs dailyReport()`, `order-statistics.mjs`는 결제 완료 및 태국 결제일 기준이었다.
- B3: `table-service.mjs ticketContent()`에 영어 라벨, 공통 층/테이블 표시와 양수 '+' 표시가 하드코딩돼 있었다. `pos-service.mjs kitchenOrder()`는 배달 channel/delivery/플랫폼 번호를 이미 제공한다.
- B4: `operations-admin.mjs receipt()` / `server/stock.mjs receiveStock()`에 입고 메모가 없었다.
- B5: `migrations/0003_pos_engine.sql pos_table_number`는 **회사+사이트+층+번호** unique다. `mountTables()`의 기본 번호도 선택 층의 최대 숫자+1이다. 다른 층에 같은 번호가 있어도 정상이다.
- C: 공통 `pos-admin.mjs` 도우미, admin CSS와 각 화면의 직접 나열된 버튼/날짜 필드가 원인. 데이터 처리와 분리한 공통 레이아웃 계층으로 정리했다.

## A · 승인 보안

새 `dist/approval-security.mjs`:

- 직원번호 `approval-badge-entry`, `autocomplete=off`, `inputmode=numeric`; 비밀번호 `approval-once-secret`, `autocomplete=new-password`. 각 입력에 충돌 없는 ID.
- 열릴 때 강제 비움, 처음 사용자 focus 전 readonly, 첫 focus에서도 복원값 비움. 전송 payload를 만든 즉시 두 값 삭제. 닫힐 때도 삭제.
- 적용: 공통 주문 수량/요청 정정·취소, 배달 주문 취소, 할인·무료 제공. 캐시어는 동일 공통 창을 사용한다.
- 마감 해제: 원래 로그인된 매니저/관리자 권한+사유 방식이며 별도 비밀번호 필드가 없다. 고객 삭제: 원래 관리자 인증+확인 체크+사유 방식이며 별도 비밀번호 필드가 없다. 두 흐름에 새 인증 절차를 임의로 추가하지 않았다.
- 환불 실행 기능은 없다. 새 환불/승인 기능을 만들지 않았다.
- `/admin`, `/kitchen` 로그인 입력은 수정하지 않았다.

브라우저 확인: 로컬 기존 11월 주문 상세를 열어 두 승인 필드가 빈 값, readonly, off/new-password인 것을 확인하고 **저장 없이 닫음**. 격리 시험에서 복원값 삭제, 첫 focus 삭제, payload 후 즉시 삭제 통과.

**미검증:** 테스트에 연결된 인앱 브라우저에는 사장님 Chrome 비밀번호 저장소가 연결되지 않아, 저장된 관리자 로그인으로 실제 Chrome 자동 채움을 재현·차단했다고 단정하지 않는다. 비밀번호를 새로 저장하거나 운영 계정으로 승인하지 않았다. 해당 Chrome 확인은 배포 후 남아 있다.

## B1 · 알레르기 코드

`request-buttons.mjs`, `request-controls.mjs`, `order.mjs`, `pos-admin.mjs`, `delivery-admin.mjs`, `table-service.mjs`, `kitchen.mjs`, `kitchen-ticket.mjs`.

8종 안정 코드 pn/cr/sf/eg/mk/wh/sy/ss. 기존 allergy/orderAllergy 문자열 필드에 `@a[pn,cr] 직접 입력` 형태로 직렬화한다. DB 컬럼/레코드 구조를 늘리지 않고 새 선택만 코드화한다. 편집 시 코드 체크를 복원하고 출력 시 KO/TH/EN/MY 이름을 사용한다. 직접 입력 텍스트 및 기존 '땅콩' 같은 과거 기록은 변환하거나 다시 저장하지 않는다. 기존 100자 제한/빈 알레르기 저장 차단 유지. 80mm는 선택한 출력 언어들의 이름을 표시하며 흑백 반전 경고 유지.

## B2 · 결제 기준 손익과 채널 이름

- `server/profit.mjs`: 결제 완료 + 취소 아님 + 태국 결제일이 조회 기간인 주문만 매출/이론 판매 원가/메뉴 수익/GP에 포함한다. 주문일이 기간 밖이어도 기간 안에 결제됐으면 포함한다. 과거 주문 금액을 다시 쓰지 않는다.
- 조회 기간에 생성된 미결제는 `{count,totalMinor}`를 별도 보고해 매출에 더하지 않는다. 재고 차감은 여전히 기존 주방 티켓 시점이며 바꾸지 않았다. 실제 실사 원가/기간 경비/승인 인건비 기준도 그대로다.
- `server/finance.mjs` 채널 요약에 표시 이름 제공, `dist/tenth-copy.mjs channelName()`으로 기본 채널 번역 및 사용자 지정 이름 보존.
- `operations-admin.mjs`, `finance-admin.mjs`, `sales-admin.mjs`: 손익 채널 표, 일일 마감 화면/마감 인쇄, 정산 채널 화면/CSV의 표시 이름 통일. 채널 ID 자체는 저장/계산에서 유지한다.
- 격리 시험에서 미결제 750฿ 분리, 전일 주문의 금일 결제 포함, 취소 제외, 손익 공급가액과 dailyReport 공급가액 일치 확인.

## B3 · 관리자 주방 카드

- `table-service.mjs`: 주문/정정/취소/추가 주문, 주문 시각, 층/테이블은 관리자 KO/EN/TH로 표시.
- 배달은 `채널 이름 · 주문번호 플랫폼번호`로 표시, 층 0 표시 제거.
- 양수 '+'는 추가 주문 때만 유지. 최초 주문은 `1 ×`, 취소/감소는 음수 유지.
- 80mm에는 기존부터 플랫폼 번호가 있었다. 테스트에서 번호 및 태국어 알레르기 출력 확인. 인쇄 시점/전송 로직 변경 없음.

## B4 · 입고 메모

`operations-admin.mjs receipt()`, `stock.mjs receiveStock()`, `admin-translations.mjs`, `tenth-copy.mjs`.

선택 100자, 클라이언트 maxlength 및 서버 제한. 기존 JSON 입고 기록에 선택 `note`를 보존하고 재고 원장 사유 옆에 표시한다. DB migration 없음. 기존 입고 수량/금액/가격 기록 로직 유지. 시험에서 메모 보존/101자 거절 확인.

## B5 · 테이블 번호

**현행 층별 번호를 유지한다.** 전체 단일 번호라면 25로 하라는 조건에 해당하지 않는다. 같은 층 중복은 기존 DB unique로 거절되고 다른 층 동일 번호는 허용됨을 fixture로 확인했다. 운영 테이블을 바꾸거나 번호를 재배정하지 않았다.

## C · 공통 정렬

새 `dist/admin-layout.mjs`, `admin-unified.css`; `admin.html`, `recipes-admin.html`, `cashier.html`에서 공통 로드.

- 일반 44px / 표 버튼 36px, 공통 actions·toolbar gap 8px.
- 기간·월 180px, 조회 조건 왼쪽/작업 오른쪽, 아래 선 정렬. 좁은 화면은 줄바꿈.
- 숫자·금액 헤더/값 오른쪽, 문자 왼쪽, 상태·관리 가운데. 금액은 공통 money()로 천 단위 및 소수 둘째 자리.
- 빈 표 안내, 표별 CSV·인쇄를 위쪽 오른쪽 도구 줄로 이동. 기존 노드/이벤트를 이동해 저장 동작은 유지.
- 카드 auto-fill 격자, 제목 한 줄·말줄임·title 툴팁, 금액 nowrap 및 넘칠 때 글꼴 축소.
- 손익 미승인/비율 작은 요약 카드, 상단 탭 현재 강조. 정산 배달 버튼 오른쪽, 체크리스트 중복 제목을 직원 화면 링크로 변경. 사이드바 레시피 링크 테두리 통일.

## 테스트·캡처

- 전체 회귀 **246/246 통과** (`.local/tenth-all.log`), 추가 공통 정렬 분류/실제 브라우저 audit 2개 통과. 마지막 관련 6개 재검사 통과. 새 고객/9차와 기존 승인·재고·주문 시험 포함.
- `test-tenth-operations.mjs`: 4개 언어 알레르기/직접 입력/과거 기록/80mm, 승인 값 일회 사용, 결제일 손익 일치, 입고 메모, 층별 번호 유일성.
- `test-admin-layout.mjs`: KO/EN/TH 열 분류 및 실제 27개 브라우저 결과 검사. UI 의미/높이 검사와 운영 데이터 결과는 별개다.
- 실제 브라우저 9개 화면 × 1393×868 / 768×1024 / 390×844, 전후 **54장**. 각 상태에서 버튼 높이 종류/붙은 버튼/숫자 정렬 위반 0. 로컬 자료를 조회했으며 저장 버튼은 누르지 않음.
- [전체 전후 비교](previews/tenth/index.html), [자동 검사 원본](previews/tenth/layout-audit.json).
- 구문 검사, git diff --check, Worker deploy:check dry-run 통과. 실제 배포 아님.

## 남은 확인

저장된 로그인 상태의 실제 Chrome 자동 채움, 매장 80mm 실물 출력, 운영 TEST-0001의 취소 및 재고 복귀는 이번에 실행/검증하지 않았다. 기능 시험은 SQLite 격리 fixture이며 운영 기록은 수정하지 않았다.
