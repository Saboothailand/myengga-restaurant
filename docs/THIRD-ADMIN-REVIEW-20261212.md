# 명가 관리자 운영 화면 3차 점검 · 2026-12-12

범위: A1~A5 수정, B1~B9 조사 보고만. 관련 파일·함수·API·테이블을 먼저 조사해 채팅으로 보고한 뒤 수정했다. **커밋까지만 진행하며 push·배포하지 않는다.** 운영 직원·예약·주문·급여·계정·설정을 생성/변경하지 않았다.

## A. 수정 결과

| 항목 | 수정 파일·함수 | 관련 API·테이블 | 수정 내용·언어 |
|---|---|---|---|
| A1 첫 진입 오류 | `dist/kitchen.mjs`의 `api`, `enter`, `stop`; `kitchen-ui.mjs`의 `isKitchenSessionLoss` | `/api/kitchen/session`, `/login`, `/logout`; 기존 `pos_records.kind=kitchen_account`, 세션 쿠키. 서버 인증 코드 변경 없음 | 첫 session 조회 401은 로그인 안내만 표시. 실제 인증 중이거나 이 브라우저에 성공한 주방 로그인 기록이 있는 경우만 만료/폐기 안내. 기록은 자격증명 없는 boolean이며 로그인 성공에만 설정하고 세션 손실/로그아웃 때 해제. 잘못된 로그인은 계정 확인 안내. 로그아웃이 기존 서버 요구 POST와 달리 GET이던 부분도 POST로 정정. 한국어·태국어·영어·미얀마어 |
| A2 주방 언어·디자인 | `kitchen.html`, `kitchen.css`, `kitchen.mjs`, 새 `kitchen-ui.mjs` | 기존 주방 session/tickets/action API 유지 | `/recipes`와 같은 종이색·카드·로그인 패널·둥근 언어 버튼·반응형 구성. 같은 `mg-recipe-lang` 언어 선택 저장. 로그인·오류·연결·대기/완료·인쇄 상태/버튼/확인문 4개 언어. 메뉴 이름은 선택 언어 데이터가 있으면 그것을 표시하고 없으면 기존 원문으로 대체 |
| A3 전환 로딩 | `admin.html`의 `#admin-loading`, `admin.js`의 `render`, `admin-translations.mjs` | 기존 예약·테이블·QR·주방·정산·출퇴근·직원·급여 등 조회 API. 테이블 변경 없음 | 비동기 import/조회 시작 전에 공통 로딩 표시, 현재 화면 완료/오류 후 해제. 이전 화면의 늦은 완료가 새 화면 로딩을 지우지 않도록 요청 세대 구분. 한국어·영어·태국어 |
| A4 직원 없는 QR | `table-service.mjs`의 `mountGuestTables.draw`, `admin-translations.mjs` | GET `/api/admin/pos/guest-sessions`(관리자)/`/api/pos/guest-sessions`(캐시어); `pos_records.kind=employee/table/guest_session` | `serviceEmployees`가 비면 직원 등록 안내와 `/admin?section=employees` 링크. 기존 로그인 계정 fallback과 세션 열기/보기/닫기/인쇄 동작은 유지. 한국어·영어·태국어 |
| A5 사진 업로드 | `admin-translations.mjs` | 기존 `employee-photo-editor.mjs`의 `createEmployeePhotoEditor`; `/api/admin/pos/photo`, 직원 API 및 비공개 R2 사진 경로 그대로 | 기존 영어 key에 한국어·태국어 번역 추가. 한국어는 `사진 업로드 · JPG, PNG, WebP · 최대 2MB`. 업로드 크기/형식/카메라 로직 변경 없음 |

주방 인쇄의 claim → 로컬 journal → 폰트 준비/직전 세션 확인 → 브라우저 인쇄 → 결과 기록 순서, 5초 poll, 자동 인쇄 저장 키, 재인쇄 승인, 2분 확인 규칙, 서버 티켓 생성 시점 설정은 유지했다. 언어 변경은 화면만 다시 그리며 인쇄를 실행하지 않는다. 실물 인쇄는 이번에 수행하지 않았다.

## B1. 레시피 입력 언어와 확정 상태 · 보고만

근거: `dist/recipes-admin.mjs`의 `LANGS`, `blankWords`, `wordsEditor`, `stepsEditor`, `langSwitch`; `dist/recipes.mjs`의 `T`, `pick`, `stepList`; `dist/recipe-reading.mjs`의 `recipeText`, `partLabel`, `timingText`; `server/recipes.mjs`의 `words`, `kitchenState`, 확정 API.

- 관리자 입력 UI는 한국어/영어 두 개다. 서버 저장 형식은 `{ko,th,en,my}`를 지원하지만, UI에서 입력하지 않은 th/my는 빈 문자열이다. 자동 번역 서비스 호출은 없다.
- 주방 `/recipes`의 제목·검색·탭 등 UI 문구는 4개 언어 고정 사전이다. 이것은 레시피 본문 번역과 별개다.
- 주방 뷰어의 내용 선택은 **요청 언어 → 한국어 → 영어 → 태국어 → 빈 문자열** 순서다(`pick`). 따라서 Thai/Myanmar 내용이 비어 있으면 한국어가 있으면 한국어, 한국어가 없고 영어만 있으면 영어가 표시된다. 자동 생성된 Thai/Myanmar 문장이 아니다.
- 기본 재료 자동 목록도 ko/en만 채우고 th/my는 비운다(`recipe-ingredients.mjs`).
- 인쇄/읽기 도우미 `recipeText`는 없는 언어를 ko/en/th/my 원문으로 대체하며 `[Original]` 또는 `[원문]`을 붙인다. 번역이 완료됐다는 표시가 아니다.
- 주방 레시피 화면에는 확정일·버전 관리 링크·파트/숙성 시간 등 한국어 고정/기본값을 쓰는 부분도 있다. 4개 언어 버튼이 전체 본문·모든 보조 문구의 번역 완료를 뜻하지 않는다. B 범위이므로 이번에 수정하지 않았다.
- `/api/recipes`는 관리자 세션이 필요하고, `recipe_release`가 있는 레시피의 **확정 snapshot**만 주방 메뉴로 보낸다. 초안 수정만으로 주방 확정본은 바뀌지 않는다. POST `/api/admin/recipes/confirm`으로 특정 revision을 확정해야 한다. 원본 `recipe`와 확정 `recipe_release`는 기존 `pos_records`에 별도로 저장하며 버전 이력은 보존한다.
- 공통 소스·육수 `recipe_prep`는 현재 레코드를 주방에 표시하며, 메뉴 레시피와 같은 별도 확정 release 절차는 없다. 이 차이는 현황이며 이번에 새 확정 기능을 만들지 않았다.

## B2. 레시피·재료·단가 일괄 등록 · 보고만

근거: `recipes-admin.mjs`, `server/recipes.mjs`의 `ingredientData`, `adminState`, `costs`, 각 저장 API; `server/recipe-ingredients.mjs`의 `ensureIngredientStarters`; `dist/recipe-costing.mjs`의 `recipeCostSummary`.

- 레시피/재료/단가를 CSV·MD로 가져오는 UI/API는 없다. 공개 메뉴 번역 CSV 미리보기는 별도 기능이며 레시피나 단가를 등록하지 않는다.
- 기초 재료 목록 자동 생성은 존재한다. 구매량 기본값 1, `packPriceMinor:null`로 만들어 실제 구매가를 추정하지 않는다. 기존 가격을 덮어쓰거나 삭제 자료를 다시 만드는 방식이 아니다.
- 단가는 `packPriceMinor / packQuantity`, 재료별 원가는 단가 × 사용량이다. 사용 단위는 g/ml/ea이며 원화가 아니라 THB의 1/100 단위 금액을 저장한다. 필수 단가가 빠지면 완전한 원가 합계로 표시하지 않는다.
- 레시피 134개 미작성/재료 136개 단가 미등록은 사용자가 확인한 운영 상태다. 이번 조사에서는 운영 레시피 GET의 초기화 부작용을 피하려고 운영 전수 재호출로 건수를 새로 확정하지 않았다.

향후 적합한 가져오기 형식 제안(구현 안 함):

| 파일 | 제안 열 |
|---|---|
| 재료 CSV | `ingredient_id,name_ko,name_en,category,unit,pack_quantity,pack_price_thb,supplier,expected_revision` |
| 레시피 기본 CSV | `recipe_code,menu_id,variant_id,status,prep_time_minutes,expected_revision` |
| 사용 재료 CSV | `recipe_code,variant_id,part_id,ingredient_id,prep_id,quantity,note` |
| 단계 CSV 또는 MD | `recipe_code,step_number,part_id,text_ko,text_en,timing_mode,timing_amount,timing_unit,image_url` |

MD는 메뉴 관리 코드와 파트/단계 메타데이터를 front matter에 두고 본문을 ko/en으로 구분하는 형식이 적합하다. 아직 parser는 없다. 가져오기는 M-코드와 실제 메뉴/재료 ID 매칭, 단위, 소수 가격→minor 변환, 누락/중복/버전 충돌 미리보기 후 기존 저장·이력 API를 쓰는 방식이 필요하다. 일괄 등록으로 레시피를 자동 확정하는 것은 별도 사장님 결정이 필요하다.

## B3. 재료 분류 추가 위치 · 보고만

근거: `dist/recipes-admin.mjs`의 `ING_CATEGORIES`, 재료 목록/`ingredientPicker`/`ingredientEditor`; `server/recipes.mjs`의 `ingredientData` 허용 목록; `server/recipe-ingredients.mjs`의 `GROUPS`; `admin-translations.mjs`.

현재 허용 값은 vegetable/meat/herb/sauce/other 5개다. 꽃게·낙지 등 분류를 바꾸려면 다음이 함께 필요하다.

1. 관리자 분류 상수/필터/선택기와 3개 언어 문구에 새 분류를 추가.
2. 서버 검증 enum에 같은 값 추가.
3. 기본 재료 seed의 분류와 기존 `pos_records.kind=recipe_ingredient`의 `body.category` 재분류 계획 수립.
4. 기존 자료 변경은 현재 revision/소프트 삭제/감사 이력을 유지하며 처리. 파일만 고쳐도 운영 기존 재료의 분류가 자동 변경되지는 않는다.

해산물·곡물·건식품 등 어느 분류를 만들지는 사장님 확인 사항이며 이번에 추가/이동하지 않았다.

## B4. 테이블 좌석 수와 예약 연계 · 보고만

근거: `dist/pos-admin.mjs`의 `mountTables`/`editLayout`, `dist/table-layout.mjs`, `server/pos-api.mjs`의 table API, `server/dal.mjs`의 예약 저장, `server/validation.mjs`의 `booking`.

- 테이블은 `pos_records.kind=table`에 floor/number/active 및 방·붙임·연결 배치를 저장한다. 좌석 수 필드는 없다.
- 예약은 별도 `reservations.body`에 날짜·시간·인원·희망 공간 등을 저장한다. 특정 테이블 ID 지정·좌석 수에 따른 자동 배정·예약 시간 중복 점유와 연결되는 로직은 확인되지 않는다.
- 추가하려면 table의 좌석 수 UI/서버 검증/응답·이력, 기존 테이블의 실제 좌석 입력, 예약→테이블(또는 여러 테이블) 할당 모델, 합석·방 연결 시 인원 합산 기준, 시간 점유·중복 검증이 필요하다. 기본 4석 같은 임의 값을 넣지 않았다.

## B5. 테이블 QR 인쇄·다운로드와 손님 주문 흐름 · 보고만

근거: `dist/table-service.mjs`의 `mountGuestTables`/`showQR`, `dist/order.mjs`, `dist/table-qr-ticket.mjs`, `server/pos-api.mjs`, `server/pos-service.mjs`의 `setGuestSession`/`guestTable`/`guestSessions`.

1. 관리자/캐시어 테이블 QR 화면에서 `QR 세션 열기`를 누르면 서버에 세션을 요청한다. 이미 열려 있으면 `QR 코드 보기`로 같은 세션을 연다.
2. **QR 출력 버튼은 테이블 행에 바로 있는 것이 아니라 열린 모달 안의 `80mm QR 인쇄`**다. 모달에는 QR 이미지, 손님 메뉴 링크, 담당 직원·발급/만료 시각이 있다. 별도 이미지 다운로드 버튼은 현재 없다.
3. 일반 직원 `/order`에도 테이블 선택 후 `테이블 QR 발급·인쇄 / Print table QR` 버튼과 `/api/pos/table-qr` 경로가 있다.
4. 주소는 `https://myeong-ga.com/table-order#<tableId>.<nonce>.<signature>` 형태다. 실제 토큰 값을 문서에 복사하지 않았다. URL 해시를 읽은 주문 화면이 `X-Myengga-Guest`로 서버에 보내며 활성 테이블·서명·현재 nonce·만료를 검증한다.
5. 손님은 별도 직원 로그인 없이 해당 테이블 메뉴/수량을 선택해 접수한다. 기존 바구니·주문 엔진으로 접수/추가하고 캐시어 확인을 거친다. 주방 티켓 생성은 기존 confirm/submit 설정에 따른다.
6. 세션은 3시간이며 닫기·만료·테이블 서비스 종료 후에는 다시 발급해야 한다. 현재 QR은 영구 부착용 고정 QR과 다르다. 새 세션을 열면 예전 코드가 계속 유효한 구조가 아니다.
7. 직원 목록이 없어도 기존 서버는 로그인 계정을 기본 담당자로 쓰는 경로가 있다. “직원 0명이라 항상 발급 불가”가 서버의 일률적인 제한은 아니다. A4에서는 등록 안내만 추가하고 이 경로를 차단하거나 담당 데이터 규칙을 바꾸지 않았다.

저장: `pos_records.kind=guest_session/table/order`, 공통 주문 `m31_shop_orders/items`와 기존 감사/버전 테이블. 실제 운영 QR 세션 생성·인쇄는 이번에 하지 않았다.

## B6. 직원 일괄 등록과 추가 필드 · 보고만

근거: `dist/hr-admin.mjs`의 `employeeEditor`, `profileDefaults`; `server/pos-api.mjs`의 employee 저장; `server/pos-hr.mjs`의 `validatePayProfile`; 급여 인쇄 매핑.

- 직원 CSV 가져오기 기능은 없다. CSV 다운로드는 출퇴근·급여 등 일부 화면에 있으나 일괄 직원 생성과 다르다.
- 현재 저장 항목은 코드/이름/역할/활성·근무 상태/사진/비밀번호 해시/급여 프로필이다. 주방 전용 `kitchen_account`는 HR `employee`와 주문용 `order_account`와 별개다. 급여 프로필에는 급여 기준·금액·마감/지급일·입퇴사일·근무 시작/종료·지급 방식·SSO·보류 등이 있다.
- 전화번호, 사용 언어, 주 휴무 요일, 은행명/계좌번호, 워크퍼밋 만료일은 현재 등록 UI와 정식 저장 payload에 없다. 지급 방식 bank는 선택할 수 있지만 계좌번호 입력은 별개이며 인쇄 매핑의 bank_name/bank_account도 빈 문자열이다.
- 추가하려면 관리자 폼→payload→서버 검증/whitelist→직원 JSON 프로필→관리자 응답/인쇄·CSV 연결을 함께 확장해야 한다. 주문 계정과 직원코드 연결을 유지해야 하며 개인정보 필드를 손님/일반 직원 응답에 노출하지 않아야 한다.
- 사용 언어를 추가해도 주방 인쇄 언어가 자동 연결되지는 않는다. 테이블 담당 직원/주문 직원/주방 PC 중 어느 기준으로 인쇄할지 먼저 결정해야 한다.
- 일괄 등록 시 코드 중복·기존 계정 연결·역할·은행 정보 형식·날짜·revision 미리보기와 명가 범위 검증이 필요하다. 새 비밀번호 생성·권한 부여는 이번에 하지 않았다.

## B7. 직원 직접 출퇴근 방법 · 보고만

근거: `dist/attendance-admin.mjs`의 `mountAttendance`/`editor`, `server/attendance.mjs`의 `attendanceAPI`, `server/pos-api.mjs`의 관리자 라우팅.

현재 `/api/admin/pos/attendance`만 있으며 관리자가 직원·근무일·출퇴근 시각·상태·승인 OT를 입력한다. 서버는 방콕 시각에서 UTC clockIn/clockOut을 만들고 야간 퇴근일을 처리하며 `approvedBy`와 이력을 보존한다. `pos_records.kind=attendance`에 저장한다.

직원카드 스캔, 직원 개인 비밀번호로 시계 찍기, `/order`의 출퇴근 버튼/자가 기록 API는 확인되지 않는다. 주문 전용 로그인은 존재하지만 자동으로 출퇴근 기록을 만들지 않는다. 직접 기록을 원하면 직원 인증·본인 범위·서버 시각·중복 방지·수정 승인과 급여 연결 기준을 별도 결정해야 한다. 이번에는 만들지 않았다.

## B8. 급여 계산과 원천징수 · 보고만

근거: `server/pos-hr.mjs`의 `payrollResult`/`validatePayProfile`/OT 설정, `dist/hr-admin.mjs`의 `calculate`/`otSettings`/인쇄 매핑; 읽기 참조 원본 `server/vendor/gmp/payroll/lib/payroll-calc.ts`, ERP `estimateOtPay`.

아래는 **현재 소프트웨어 계산식**이며 세법에 따른 적정 원천징수액을 판단한 내용이 아니다.

- 기본 OT 설정은 하루 8시간·월 30일, 평일/휴무/공휴일 배율 1.5/2/3. 관리자 policy가 있으면 그 값을 사용한다.
- 시간 단가: 월급은 `월 기본급 ÷ 기준 월 일수 ÷ 기준 하루 시간`, 일급은 `일급 ÷ 기준 하루 시간`. 각 OT는 시간 단가 × 해당 배율 × 승인 시간이다. 직접 OT 금액 입력 모드도 있다.
- `total_earnings = base_earned + holiday_pay + weekday/offday/holiday OT`.
- `total_deductions = SSO + 결근 공제 + 유니폼 + 선지급 + 무급 공제 + 기타 공제`.
- `net_pay = total_earnings - total_deductions`. 금액은 계산 후 minor 정수로 저장. base_earned와 공제는 입퇴사/급여 기간·월급/일급 처리의 기존 엔진을 사용한다.
- **전용 원천징수세 입력·세액·누적 연간 계산·원천징수 서식은 없다.** 기타 공제 필드가 원천징수 자동 계산 기능이라는 뜻은 아니다.
- 추가 위치는 직원 세금 프로필/관리자 급여 입력, `payrollResult`의 검증/amountsMinor/합계, 급여 기록 snapshot, 목록·상세·CSV·인쇄 매핑이다. 기존 `pos_records.kind=payroll` 및 policy/employee 프로필과 이력을 함께 설계해야 한다.
- 세액을 직접 입력할지 별도 규칙으로 계산할지 사장님·담당 회계 측 범위 확인이 먼저 필요하다. 보존 원본 `server/vendor/`는 직접 고치지 않고 프로젝트 adapter 또는 검증한 새 원본 버전으로 연결해야 한다. 이번에는 계산식이나 공제를 변경하지 않았다.

## B9. VAT·서비스차지·하루 마감 · 보고만

근거: `dist/sales-admin.mjs`의 `mountSales`, `dist/cashier.mjs`의 views, `dist/pos-admin.mjs`의 주문 처리; `server/order-statistics.mjs`의 `orderStatistics`; `server/web-commerce.mjs`의 `createOrder`; `server/pos-api.mjs`의 settle.

- 관리자 정산과 캐시어 정산은 같은 mountSales를 사용한다. 결제 완료/미결제/취소, 기간별·결제 방식별·메뉴별 합계와 CSV/인쇄가 있다.
- **VAT 7%와 서비스차지를 분리 계산·표시하는 항목은 없다.** 주문은 메뉴 가격×수량 합계와 공통 quote 합계가 같은지 검사한다. quote에 별도 세율/서비스 설정을 넘기지 않고 taxSnapshot은 `source:existing-menu-prices` 표기다. 메뉴 가격에 세금이 포함되는지 등 실제 영업 정책을 코드가 별도로 확정하지 않는다.
- 캐시어 주문 처리의 결제 완료 기록은 현금/카드/이체 방식과 금액·시각·담당자를 기록한다. 테이블 종료는 테이블 서비스 종료이며, 매장 하루 마감과 다르다.
- **시작 시재·현금 입출금·예상 현금·실사 현금·차액·마감 승인/잠금 기능은 현재 없다.** 캐시어에도 별도 위치가 확인되지 않는다.
- 현재 테이블/주문과 공통 `m31_shop_orders/items`의 결제 기록이 집계 근거다. 앞으로 세전/세후·포함/별도·서비스차지 기준·반올림·수정/취소 스냅샷 및 일일 마감 장부 모델을 정해야 한다. 이번에는 가격·세금·결제·정산 로직을 바꾸지 않았다.

## 검증·범위

- 수정은 A UI/상태 안내에 한정. B 관련 서버·계산·스키마·데이터 변경 없음.
- 로컬 실제 화면: 주방 최초 로그인 안내(만료 alert 숨김), 4개 언어 전환·디자인, QR 직원 안내/직원 화면 링크, 직원 추가창 사진 업로드 3개 언어 표시 확인. 폼 저장/계정 생성/QR 발급/인쇄는 하지 않았다. 390px 미얀마어 화면도 좌우 넘침 없이 확인했다.
- 첫 401/이전 성공 로그인 후 401/활성 세션 만료/잘못된 로그인 구분을 4개 언어 격리 테스트로 확인. 인증 없는 상태에서 인쇄 action 호출 없음.
- 현재 화면 로딩만 해제하고 이전 요청이 새 화면 로딩을 숨기지 않는 검사 통과. QR 직원 안내의 유무 및 기존 세션 버튼 보존, 조회 외 데이터 요청 없음 검사 통과.
- 최종 인쇄·QR·UI 집중 검사 32개 통과, 추가 UI 검사만 별도 실행 시 6개 통과. 전체 회귀 203개 통과(실패 0개), 로컬 `output/third-full-tests.log`. 뒤에 추가한 QR 안내 검사까지 포함한 별도 UI 검사 6개도 통과.
- 배포 dry-run 성공(`output/third-dry-run.log`). 실제 배포는 하지 않았다.
- 물리 프린터 출력/실제 운영 세션 만료/실제 급여·세금 정산의 완료를 주장하지 않는다. 본문의 확장 제안은 구현/배포 승인으로 취급하지 않는다.

구현·보고서를 함께 커밋하고 해시는 완료 응답에 남긴다. **push·배포하지 않는다.**
