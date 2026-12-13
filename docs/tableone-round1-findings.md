# TableOne 1차 조사·구현 기록

기준: 2026-12-13 (Asia/Bangkok), 시작 HEAD 0536929. 운영 D1/R2 쓰기·실제 결제·배포 금지.

## 0단계 판정 (구현 전)

| 항목 | 판정 | 근거 |
|---|---|---|
| 1 영수증·세무·기기 설정 | 일부 있음 | server/finance.mjs:7 financePolicy, policy/finance-policy. 판매자 세무 설정 없음 |
| 2 원자적 영수증 번호 | 없음 | server/web-commerce.mjs:68 createOrder의 주문 counter는 checkout과 분리. migrations/0004_web_commerce.sql:9는 주문/고객 번호만 지원 |
| 3 계산·혼합·분할·테이블 이동 | 일부 있음 | server/pos-api.mjs:188 settle 단일 payment, dist/finance-math.mjs:2 세금 계산. 혼합/분할/이동 없음 |
| 4 고객 80mm 영수증·사본·공개 링크 | 일부 있음 | dist/print-80mm.mjs:20 전송부, kitchen-ticket.mjs:23 주방표만 존재. 고객 영수증 없음 |
| 5 정식 세금계산서 | 일부 있음 | server/vendor/web-commerce/source/commerce-reuse/d1/checkout-invoice.mjs:2 구매자 검증만. POS 발행 없음 |
| 6 환불·감액 | 일부 있음 | pos-api.mjs:186 결제 전 승인 취소만. 결제 후 환불 없음 |
| 7 X/Z·시재 | 일부 있음 | server/finance.mjs:20 dailyReport, :27 financeAPI, cash_day. Z 번호/영수증 범위 없음 |
| 8 기존 테스트 | 있음 | scripts/run-tests.mjs:1, test-fourth-operations.mjs:20/22 등. 새 영수증 흐름 테스트 필요 |

현재 실제 출력은 `buildKitchenTicketHtml()` 주방표와 `closePrintHTML()` 마감표이며 고객 영수증은 없다. 주방표 예: `주방 주문 / Kitchen order`, 주문번호, 테이블, 메뉴·수량, 인쇄 시각. 가격·세금번호 없는 이 출력을 고객 세금영수증으로 취급하지 않는다. 위 표는 수정 전 코드에서 직접 재확인했다.

## 변경 계획과 최소 구조 변경 근거

- 기존 pos_records 주문/finance/cash_day, 승인·GMP 감사·web-v1 transaction, print-80mm 및 테마를 재사용한다.
- 문서번호는 결제와 같은 D1 batch에서 CAS로 발급한다. 기존 주문번호는 바꾸지 않는다. 문서·counter·공개 접근·사본/환불 이력은 새 fiscal 테이블에 추가하며 company_id/site_id를 모든 키에 포함한다. 사이트 전체 회사 구조는 바꾸지 않는다.
- 설정은 pos_records policy/fiscal-settings 한 레코드에 저장. 브라우저 기기 ID와 세무 terminal을 별도 매핑한다.
- 부분 결제를 위해 주문에 fiscal 결제 누계/문서 참조를 추가한다. 전액 도달 시 기존 payment/결제 완료 상태를 갱신한다. 환불은 원 문서를 유지하고 감액 문서를 추가한다. 회계 집계와 기존 재고 취소 연결의 영향은 테스트로 고정한다.
- Z는 기존 cash_day 확정에 연결해 한 번 발행하고 사본만 재출력한다. 종이 출력 성공/횟수 자체는 브라우저에서 보증할 수 없으므로 '1회 발행'과 '사본 요청'으로 구현한다.
- ESC/POS: 현재 OS 드라이버+브라우저 print 경로에는 raw ESC/POS 전송 권한/API가 없다. 돈통 펄스를 보냈다고 표시하지 않는다. 드라이버 돈통 연동은 현장 설정·시험 사항이다.

## 승인 및 범위

형식/번호 준비는 ภ.พ.06 승인 취득을 뜻하지 않는다. 국세청 기기 코드와 승인번호는 관리자 입력을 보존하며, 실제 승인·적용 범위는 식당이 확인해야 한다. e-Tax, 자동 입금 확인, 오프라인, 전체 멀티테넌트는 제외한다.

## 구현·테스트 결과

기능 구현을 완료했고, 로컬·격리 fixture에서 검증했다. 운영 DB·R2에는 접속하거나 쓰지 않았다. 실제 결제, 메일 발송, 물리 프린터 출력, push·배포는 실행하지 않았다. `dist/`는 이 저장소의 원본이며 별도 프런트엔드 빌드로 덮어쓰는 폴더가 아니다.

### 구현 위치

| 항목 | 구현·저장 위치 | 결과 |
|---|---|---|
| 영수증·세금 설정 | `server/fiscal.mjs:14` fiscalConfig / `:15` validateFiscalConfig / `:40` fiscalAPI, `dist/fiscal-ui.mjs:16` mountFiscalSettings, `dist/admin.js` settings | `policy/fiscal-settings` 단일 레코드. TH/EN 상호, 주소, 세금번호 13자리, 지점 5자리, 전화, VAT 등록, PromptPay, 머리말·꼬리말·언어·로고·기기·승인번호·국세청 기기 코드. 설정 기본값은 비활성이고 실정보를 만들지 않음 |
| 원자적 번호 | `server/fiscal.mjs:25` issue, `migrations/0007_fiscal.sql` | `(company_id,site_id,terminal,type)` CAS counter + 결제·감사·문서를 D1 batch 하나에 저장. R/F/C/Z 별도 연속번호. 날짜마다 초기화하지 않음. 실패 batch는 번호도 rollback. 요청 재시도는 같은 문서. 사용한 기기 접두어 변경·삭제 금지 |
| 계산 | `server/fiscal.mjs:34` remainingReceipt / `:35` splitLines, `dist/fiscal-math.mjs` allocate/payments/promptPay, `dist/fiscal-ui.mjs:20` fiscalOrder | 현금·잔돈, 금액 포함 PromptPay 및 직원 수동 확인, 카드 기록, 플랫폼, 혼합, 균등·품목별 분할. 결제 이후 가격/수량 수정은 막고 환불 경로 사용 |
| 테이블 | fiscalAPI move / merge | 비결제 매장 주문 이동·병합. 병합은 세금 정책이 같고 할인 없는 주문만 허용. 할인/정책이 다른 주문의 금액을 임의로 재계산하지 않고 명확히 거절. 주방 재접수·중복 차감 없음 |
| 고객 영수증 | `dist/fiscal-render.mjs` fiscalHTML, fiscalAPI pay/print/copy, `publicFiscalReceipt` | 80mm, TH 또는 TH+EN. 세무·기기·품목·VAT·결제·잔돈. 최초 인쇄 요청은 원본, 이후는 สำเนา / COPY와 사용자·시각 이력. 브라우저 PDF 인쇄 지원 |
| 디지털 조회 | `server/worker.mjs`, `server/fiscal.mjs:75` publicFiscalReceipt | 무작위 접근값의 해시만 DB에 저장. 영수증 링크·QR, 회사/사이트 범위 조회, no-store/noindex/no-referrer/CSP. 정식 세금계산서의 손님 정보는 익명 영수증 경로로 제공하지 않음. 접근값은 이 문서와 예시 파일에서 제외 |
| 정식 세금계산서 | fiscalAPI invoice | 이름/주소/세금번호/지점, 별도 F 번호, 원 영수증 참조, 중복 발행 UNIQUE 제약, A4 PDF 인쇄·80mm |
| 결제 취소·환불 | fiscalAPI void/refund, 기존 supervisor/employeePassword, stock inventoryPlan | 매니저 또는 관리자 비밀번호 승인과 사유. C 감액 문서와 원 영수증·정식 계산서 참조. 원본 수정/삭제 없이 취소/환불 표시. 중복·초과 환불 차단. 기존 확정 레시피 snapshot으로 복귀 |
| 집계 | `server/fiscal.mjs:77` fiscalOrders, finance dailyReport, order-statistics statisticsAPI, profit profitReport, today todayReport | 영수증 수납/감액 원장으로 결제 완료 금액 집계. 부분 결제 잔액은 미결제에만 남김. 원본 주문과 중복 합산하지 않음. 혼합 결제의 실제 현금 부분만 시재. 원가와 GP도 정수 snapshot을 취소 시 역배분 |
| X/Z 마감 | fiscalAPI x/z/reopen, financeAPI, `dist/finance-admin.mjs` financePanel | X는 번호 초기화 없이 조회·출력. Z는 cash_day와 같은 batch로 하루 한 번 발행, 현금·VAT·할인·취소·환불·범위·차액. 승인 해제 후 재마감은 같은 Z 번호 + 정정 이력·표시. 마감과 결제가 경합해도 SQL guard로 차단 |
| 배달 결제 | `server/delivery.mjs` deliveryAPI, `dist/delivery-admin.mjs` | 기존 상태 흐름의 완료 시 공통 fiscal payment, 플랫폼 결제 영수증 발행, 현금 시재 제외. 결제된 배달 취소는 감액/환불 기능으로 안내 |
| 백업·복원 | `server/backups.mjs` createSnapshot / backupsAPI | 새 fiscal 문서·counter·이벤트·접근 해시를 기존 암호화 백업에 포함. 영수증 발행 주문의 이전 버전 복원과 사용 중 세무 설정 복원으로 결제 이력·번호를 우회하지 못하도록 차단 |
| 언어·디자인 | `dist/fiscal-i18n.mjs`, fiscal-ui, 기존 admin/print CSS | 관리자 KO/EN/TH, 신규 계산·승인 UI KO/TH/EN/MY. 캐셔 신규 계산 영역에 네 언어 선택. 기존 테마·버튼·모달·단일 사용 승인 입력 보호 재사용 |

### 추가 데이터와 마이그레이션

`0007_fiscal.sql`은 **추가 전용**이다. 운영에는 적용하지 않았다.

- `pos_fiscal_counters`: 회사·사이트·기기·문서 유형의 마지막 번호.
- `pos_fiscal_documents`: 유형, 연속 번호, 표시 번호, 주문/원문서 ID, 영업일, 중복 요청 ID, 발행 당시 판매자·기기·가격·세금·원가·수수료·구매자 snapshot. UPDATE/DELETE 금지 trigger.
- `pos_fiscal_events`: 발행·원본 인쇄 요청·사본·승인 후 재마감 이력. UPDATE/DELETE 금지. 문서별 최초 인쇄 요청 UNIQUE.
- `pos_fiscal_access`: 영수증 접근 해시. 원문 접근값은 저장하지 않음.
- `pos_fiscal_guards`: batch 내부 CAS·마감 guard이며 성공 후 제거. 회사 데이터를 담는 영구 레코드가 아님.
- 기존 주문 body에 `fiscalManaged`, `fiscalPayments`, `fiscalPaidMinor`, `fiscalRefunds`, 병합 시 `fiscalTransferredTo`를 추가. 기존 컬럼 의미·이름은 유지.
- 기존 `cash_day` body에 `fiscalZId` 추가. 동일 GMP 감사 버전에 함께 기록.
- 전체 company_id 전환은 하지 않았다. 새 SQL과 새 설정은 기존 company/site 범위를 따른다.

### 계산·반올림 기준

1. 기존 `repriceDiscounts`를 그대로 사용: 메뉴 줄 할인 → 주문 전체 할인 → 할인 후 메뉴 금액.
2. VAT 포함 가격은 할인 후 금액에서 공급가액을 구하고, 공급가액 기준 서비스차지와 그 서비스차지 VAT를 더한다. VAT 별도는 공급가액 → 서비스차지 → 둘을 합한 VAT.
3. 기본값 **VAT 포함 7%, 서비스차지 없음**은 변경하지 않았다. 영수증의 VAT 미등록 설정인데 주문에 VAT가 있으면 발행을 막는다. 미등록 식당은 이후 주문용 VAT 세율 0 설정을 먼저 확인해야 한다.
4. 금액은 정수 satang. 기존 세금 계산의 양수 half-up 반올림을 유지한다. 분할의 누적 비례 배분은 BigInt 정수 계산으로 합계를 보존한다. 예: 100.00 THB를 3명으로 나누면 33.34 / 33.33 / 33.33 THB. 품목별·환불의 마지막 분량은 남은 1 satang까지 가져간다.
5. 원가·GP·수수료 VAT도 문서 snapshot과 누적 차액으로 배분해 전체 환불 시 1 satang이 남지 않게 한다. 혼합 결제 합계는 청구 금액과 정확히 같아야 하며, 현금 받은 돈은 현금 결제분 이상이어야 한다.
6. 영수증 줄은 메뉴 금액을 표시하고 할인·공급가액·서비스차지·VAT·최종 합계는 별도로 표시한다. 서비스차지를 메뉴 가격에 다시 더해 보여 주지 않는다.

### 실제 격리 TEST 흐름

`test-fiscal.mjs`의 실제 주문 API 테스트는 다음 순서로 실행한다.

1. 로컬 카탈로그의 등심 2인분을 `/api/pos/orders`로 접수, 캐셔로 확정: **1,500.00 THB**.
2. 현금 **1,600.00**, 거스름돈 **100.00**, `POS1-R-00000001` 발행. 공통 web-v1 주문도 결제 완료 상태/1,500.00으로 일치.
3. TEST 구매자의 정식 세금계산서 `POS1-F-00000001`, 원 영수증 연결. 중복 발행 거절.
4. 1인분 **750.00 THB** 부분 환불, `POS1-C-00000001`, 매니저 승인과 사유 기록. 기존 문서는 유지.
5. 현금 잔액 **750.00 THB**, 공급가액 **700.93**, VAT **49.07**. 마감 실제 현금 **750.00**, 차액 **0.00**. `SITE-Z-00000001`과 cash_day가 함께 저장됨.
6. 마감 뒤 추가 결제 차단. 승인 없는 마감 해제 차단. 승인 재마감은 Z 번호를 새로 소모하지 않고 정정 이력을 남김.

별도 107.00 THB fixture에서는 현금 70.00 + PromptPay 37.00 → 53.50 현금 환불 → 순매출 53.50 / 현금 16.50 / QR 37.00 / VAT 3.50을 대조했다. 재고 fixture에서는 3회 균등 결제/환불 후 재료 2,000 milli-unit와 원가 200 satang이 정확히 복귀했다. 실제 은행·카드·배달 플랫폼에는 접속하지 않았다.

### 출력 예시와 브라우저 확인

- [80mm 영수증 HTML](previews/tableone-round1/receipt-80.html), [A4 정식 세금계산서](previews/tableone-round1/invoice-a4.html), [80mm 감액 문서](previews/tableone-round1/credit-80.html), [Z 예시](previews/tableone-round1/z-80.html).
- 브라우저는 **127.0.0.1의 별도 메모리 SQLite fixture**로만 열었다. 코드·영수증 renderer는 실제 변경 파일과 동일하다. 화면 예시용 신분/상호/세금번호는 모두 TEST다. 운영 관리자 로그인은 사용하지 않았다.
- 현금 입력 107.00 / 받은 돈 200.00 / 잔돈 93.00을 실제 UI에서 확인하고 영수증을 발행했다. 구매자 입력 후 A4 세금계산서 미리보기와 원문서 참조도 확인했다.
- 환불 승인칸이 열릴 때 비어 있고 password autocomplete=new-password/readOnly 초기 보호가 적용된 것을 확인했다. **저장된 관리자 로그인이 있는 실제 매장 Chrome 자동 채움은 이 환경에서 시험하지 않았다.** 실제 비밀번호 승인 성공/실패는 로컬 API 테스트로 별도 확인했다.
- 새 설정 4개 언어 × 2테마, 계산 4개 언어 × 2테마, 마감 2테마 **18개 렌더링 검사에서 대비 미달 0건**. JSON 근거: `settings-contrast.json`, `checkout-contrast.json`.
- 기존 공개 48 / 관리자 20 / 직원 8개 대비 결과를 다시 측정했다고 주장하지 않는다. 해당 CSS/템플릿은 유지했고, 관리자 설정 진입에 추가된 한 줄과 새 화면을 실제 측정한 근거로 source manifest를 갱신했다.
- 예시 문서에는 영수증 접근값을 넣지 않았다. 브라우저 캡처도 해당 영역을 제외했다.

![현금 결제](previews/tableone-round1/checkout-cash.jpg)
![영수증 상단](previews/tableone-round1/receipt-top.jpg)
![A4 세금계산서 미리보기](previews/tableone-round1/invoice-a4.jpg)
![태국어 계산](previews/tableone-round1/checkout-th.jpg)

### 테스트 결과

- 신규 fiscal 테스트 **17개 통과**: satang 계산/CRC, 혼합 결제·잔돈, 실제 주문 API 연결, 독립 번호·중복 요청, 동시 발행, 실패 rollback·번호 미소모, 정식 계산서 중복 금지, 부분/전체 환불·감액 참조, 실제 매니저 비밀번호 성공/실패, 공개 영수증 접근 거절/성공·회사 격리, 최초/사본 이력, 마감 잠금·승인 재마감, 재고 복귀, paid 기준 손익/정산, 배달 플랫폼 시재 제외, 테이블 이동/병합, 백업·복원 제한, 할인/서비스/VAT 순서·0원 서비스, 원가/수수료 환불 1 satang 보존.
- 전체 회귀 검사: **280개 통과, 실패 0** (`npm test`). 마지막 인쇄 양식 정리 후 재실행도 **280개 통과, 실패 0**.
- `npm run deploy:check` 번들 dry-run 통과. **실제 배포 아님**.
- `git diff --check` 확인. `.local`, 운영 비밀 설정, 기존 미추적 samples 및 이전 조사 보고서는 이번 커밋 대상에서 제외.

### 남은 문제·현장 확인 범위

- **돈통 신호**: 기존 브라우저/OS 인쇄 경로에는 raw ESC/POS 전송 인터페이스가 없어 자동 펄스를 구현하지 않았다. 프린터 드라이버의 현금 인쇄 시 돈통 열기 설정 또는 별도 검증된 로컬 브리지 필요. 드라이버가 모든 인쇄에 돈통을 여는 경우를 주의해 현금/QR·사본을 각각 시험해야 한다.
- **실물 출력**: A4/80mm 렌더링과 인쇄 호출 경로를 검증했다. 프린터 연결·용지 잘림·실제 인쇄 성공·돈통 작동은 미검증이다. PDF는 기존 브라우저의 인쇄 → PDF 저장 방식이며 별도 전자세금계산서 국세청 전송 기능이 아니다.
- Z는 하루 한 번 **발행**한다. 브라우저는 실제 종이 배출을 알 수 없으므로 최초/사본 **요청**을 기록한다. 손님이 자신의 디지털 영수증을 브라우저에서 인쇄하는 행동까지 직원 재출력 기록으로 추적하지는 않는다.
- 할인·세금 정책이 다른 테이블의 병합은 차단한다. 자동 재계산/할인 합성은 하지 않았다. 부분 결제 뒤 메뉴 수정은 환불 후 새 주문으로 처리한다.
- 번호/동시성은 실제 SQLite transaction fixture로 검증했다. fixture DB.batch는 D1의 직렬 transaction을 재현하도록 큐로 실행한다. 원격 D1 부하·실제 매장 2대의 네트워크 장애 시험은 하지 않았다.
- POS 기능이 구현됐다는 사실만으로 **ภ.พ.06 승인 완료 또는 바로 세무 영수증 운영 가능**이라고 표시하지 않는다. 간이/정식 계산서의 승인 범위와 제출용 프로그램·기기·일일 사본/보고서 운영 방식은 매장과 담당 기관이 확인해야 한다.
- e-Tax Invoice & e-Receipt, 오프라인 결제, 카드 단말/입금 자동 확인, 전체 company_id 분리는 지시대로 제외.

공식 근거: [태국 국세청 VAT 고시 46](https://www.rd.go.th/3394.html)의 기기/프로그램·번호/일일 보고 및 정식 계산서 승인 범위, [태국 중앙은행 Thai QR 표준](https://www.bot.or.th/content/dam/bot/documents/th/our-roles/payment-systems/about-payment-systems/ThaiQRCode_Payment_Standard.pdf)의 PromptPay Tag 29. 확인일 2026-12-13. 이번 구현은 해당 기관의 인증 심사를 대신하지 않는다.

### 사장님 운영 확인 목록 (이번에는 운영에서 실행하지 않음)

- [ ] 승인된 범위에 맞는 실제 상호·주소·13자리 세금번호·지점·기기 코드·ภ.พ.06 승인번호 입력.
- [ ] VAT 등록/미등록과 이후 주문 VAT 정책 일치 확인. 기존 7% 포함/서비스 없음 기본값은 그대로임.
- [ ] 각 캐셔 기기에 서로 다른 접두어를 등록하고 실제 브라우저를 연결. 두 기기 동시 결제 후 번호·금액 대조.
- [ ] `0007_fiscal.sql` 적용과 배포는 별도 승인된 출시 절차로 진행. 이번 작업은 커밋까지만.
- [ ] 테스트 주문에서 받은 돈/잔돈, 현금+QR 합계, 실제 PromptPay 수취인/금액과 직원 수동 입금 확인 점검.
- [ ] 균등/품목별 분할 후 잔액 0과 중복 수납 차단 확인.
- [ ] 80mm 원본·สำเนา, TH/TH+EN, 로고 흑백, A4 PDF 줄바꿈·페이지 경계 확인.
- [ ] 영수증 QR을 다른 손님 휴대폰으로 열어 확인. 접근 주소를 공개 게시하거나 분석 로그에 수집하지 않음.
- [ ] 정식 세금계산서 발행·중복 금지·원 영수증 연결 확인.
- [ ] 매니저 승인 실패/성공, 부분/전체 환불·감액 문서·재고·순매출 대조. 저장된 관리자 로그인이 있는 매장 Chrome 승인창도 직접 확인.
- [ ] 배달 완료는 플랫폼 결제로 기록되고 현금 시재에서 제외되는지 확인.
- [ ] X 출력 후 누계가 유지되는지, Z의 VAT·할인·취소·환불·범위·차액 일치, 재발행 COPY, 승인 후 재마감 정정 표시 확인.
- [ ] 현장 돈통/프린터 설정 확인 후 영수증 발급 시작. 운영 전 세무 승인 범위 확인.


### 이번 커밋의 변경 파일 목록 (39개)

```text
CODEX_HANDOFF.md
dist/admin.js
dist/delivery-admin.mjs
dist/finance-admin.mjs
dist/fiscal-i18n.mjs
dist/fiscal-math.mjs
dist/fiscal-render.mjs
dist/fiscal-ui.mjs
dist/pos-admin.mjs
dist/sales-admin.mjs
docs/previews/eleventh/source-manifest.json
docs/previews/tableone-round1/checkout-cash.jpg
docs/previews/tableone-round1/checkout-contrast.json
docs/previews/tableone-round1/checkout-th.jpg
docs/previews/tableone-round1/credit-80.html
docs/previews/tableone-round1/invoice-a4.html
docs/previews/tableone-round1/invoice-a4.jpg
docs/previews/tableone-round1/receipt-80.html
docs/previews/tableone-round1/receipt-top.jpg
docs/previews/tableone-round1/settings-contrast.json
docs/previews/tableone-round1/x-report.jpg
docs/previews/tableone-round1/z-80.html
docs/tableone-round1-findings.md
migrations/0007_fiscal.sql
server/backups.mjs
server/delivery.mjs
server/discounts.mjs
server/finance.mjs
server/fiscal.mjs
server/order-statistics.mjs
server/pos-api.mjs
server/profit.mjs
server/stock.mjs
server/today.mjs
server/worker.mjs
test-fiscal.mjs
test-support/fiscal-examples.mjs
test-support/fiscal-preview.mjs
test-support/pos-fixture.mjs
```
