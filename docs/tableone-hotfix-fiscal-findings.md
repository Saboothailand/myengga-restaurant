# TableOne 긴급 수정 조사 · POS 영수증 사용 해제

기준: 2026-12-14, 시작 커밋 7c77ca9. 이번 작업은 로컬 수정·테스트·커밋만 한다. push/배포/운영 D1·R2 쓰기 금지. 사용자가 제시한 운영 문서 번호는 상황 설명이며 이번에 운영 문서를 조회·변경하지 않는다.

## 조사 (수정 전)

- `server/fiscal.mjs:41` fiscalAPI(settings)의 `need(!docs.length||next.enabled,409,'fiscal_activation_locked')`가 문서가 한 건이라도 있으면 enabled=false 저장 전체를 거절한다. **직접 잠그는 값은 enabled=false**이며, 상호·주소·세금번호 자체를 잠그는 별도 조건은 없다. 이미 꺼진 상태라면 상호만 고쳐도 next.enabled=false여서 함께 거절되는 구조다.
- 같은 함수는 발행 이력이 있는 기존 기기를 다음 설정에서 삭제하거나 접두어를 바꾸면 terminal_number_locked로 거절한다. 이 잠금은 보존해야 한다. `0007_fiscal.sql`의 문서/이력 UPDATE·DELETE 차단 트리거도 유지한다.
- `server/fiscal.mjs:42` state는 enabled=false일 때 documents를 숨기고, 뒤의 공통 enabled 검사가 print/copy/refund/void까지 거절한다. 끄기 조건만 지우면 기존 문서 처리가 사라지므로 함께 분리해야 한다.
- `server/fiscal.mjs:77` fiscalOrders 및 `server/order-statistics.mjs:17`, `server/finance.mjs:25,37`은 현재 설정 enabled에 따라 과거 영수증/감액 projection과 마감 stamp를 선택한다. disabled 이후에도 과거 결제·환불은 같은 기준으로 집계해야 한다. 계산식 변경이 아니라 기존 문서 경로의 보존이다.
- `dist/fiscal-ui.mjs:37` fiscalOrder는 disabled면 즉시 반환하므로 기존 문서·환불 버튼도 사라진다. 정식 계산서 버튼은 기존 invoice 여부를 확인하지 않고 매번 표시한다.
- `server/fiscal.mjs:54` 중복 invoice와 환불된 영수증을 하나의 invoice_duplicate_or_refunded로 거절하며 기존 invoice 번호를 응답하지 않는다. worker 오류 응답은 error만 제공한다.
- `dist/fiscal-i18n.mjs:18` fiscal_activation_locked가 일반 설정 오류로 매핑되어 있다. terminal_number_locked는 전용 번역이 없다.
- `dist/fiscal-render.mjs`는 Operator에 issuedBy.name을 그대로 표시한다. 관리자 이름은 인증 응답의 한국어 이름이므로 TH/EN 문서에서도 한국어가 나온다. 원 저장 이력은 바꾸지 않고 출력에서 언어에 맞는 이름/코드를 선택해야 한다.
- `dist/fiscal-ui.mjs` checkout 품목·환불 수량 라벨은 name.th를 우선한다. 계산 화면 선택 언어(fiscalLanguage)에 맞춰 선택하도록 바꾼다.

## 최소 변경 계획

1. enabled=false의 발행 이력 잠금을 제거. 기기 접두어/문서 불변/번호 counter는 보존하고 변경 설정은 기존 policy 버전·감사 이력으로 저장한다. 발행 문서의 기기 snapshot 기준으로 잠금 검증한다.
2. 새 영수증·정식 계산서 발행과 기존 문서 유지 작업을 분리한다. 꺼져도 state/document 조회·print/copy/refund/void를 허용하고 기존 환불 승인·마감 잠금 유지. 원 문서의 seller snapshot을 환불에 유지한다.
3. disabled 이후 정산·통계·손익과 과거 문서 stamp를 유지한다. 이미 부분 세무 결제된 주문은 일반 결제로 전체 금액을 다시 받거나 배달 취소로 우회하지 못하게 한다.
4. 중복 오류 응답에 기존 정식 계산서 번호와 환불 여부만 추가하고 공통 오류 전달/4언어 설명에 연결한다. 기존 문서가 있으면 버튼 대신 번호 표시. 상호·세금 정보는 미래 발행 snapshot만 변경된다.
5. 출력자와 품목 라벨의 언어 선택만 보완. 설정 구조·운영 데이터·기존 문서/번호 변경 및 migration 없음.

## 구현·검증

### 변경 파일

| 파일·근거 | 수정 내용 |
|---|---|
| `server/fiscal.mjs` fiscalAPI(settings/state), issue, fiscalOrders/fiscalReporting | 발행 이력으로 끄기 거절하는 조건 삭제. 실제 문서에 저장된 terminal.id/number로 접두어·기기 삭제 잠금. 상호/주소/세금번호 변경은 기존 policy revision·감사 before/after로 기록. disabled에서도 기존 문서 목록과 print/copy/refund/void 허용. 새 receipt/invoice는 차단. 발행 트랜잭션에서도 enabled를 검사해 저장 중 끄기와 경합해도 새 문서/번호를 남기지 않음 |
| 같은 파일 rejectInvoiceConflict / issue | 중복 정식 계산서 오류에 invoiceNumber/refunded 추가. 동시 중복 요청도 이미 발행된 번호를 반환. 환불이 먼저 기록되면 정식 계산서 발행 트랜잭션도 거절 |
| `server/finance.mjs`, `server/order-statistics.mjs`, `server/profit.mjs` | 새 문서 발행 enabled와 과거 문서 집계를 분리. disabled 이후에도 receipt/credit 기반 매출·VAT·환불·손익·일 마감 stamp를 그대로 사용. 이후 일반 결제 장부도 함께 집계. 계산식·세율·과거 금액 재계산 없음 |
| `server/pos-api.mjs`, `server/delivery.mjs` | 이미 부분 세무 결제한 주문을 disabled 일반 결제로 다시 전액 처리하거나 배달 취소로 우회하지 못하게 유지. 기존 엔진의 fiscal_order_locked와 추가 명시적 검증 사용 |
| `dist/finance-admin.mjs`, `server/finance.mjs` | 기존 Z 마감표는 꺼도 사본·비밀번호 승인 해제·재마감 경로 유지. 기존 Z 번호를 재사용하고 승인 이력 추가. 일반 영수증을 끈 이후 새 일반 영업일은 기존 일반 마감 사용 |
| `server/worker.mjs` | invoice_duplicate_or_refunded인 경우에만 기존 문서 번호와 환불 여부를 오류 JSON에 전달. 다른 내부 오류 정보 공개 범위는 확대하지 않음 |
| `dist/admin.js`, `dist/cashier.mjs` | 세무 API 오류를 공통 4언어 포맷으로 표시하고 invoiceNumber/refunded를 fiscalCall까지 전달 |
| `dist/fiscal-i18n.mjs` | activation/prefix 잠금 이유, POS 꺼짐, 이미 발행된 정식 계산서, 환불된 영수증 구분을 KO/EN/TH/MY 제공. 품목명 선택 함수와 기존 invoice 식별 함수 |
| `dist/fiscal-ui.mjs` | 꺼져도 기존 문서 카드·재출력·환불 표시. 새 계산/정식 계산서 버튼은 숨김. 정식 계산서가 있으면 발행 번호, 환불됐으면 발행 불가 이유를 표시. 품목별 분할·환불 품목 라벨은 계산 화면 언어 우선 |
| `dist/fiscal-render.mjs` | 출력자에 영어 이름이 있으면 영어 이름, 한국어 이름이면 직원 코드(admin 포함)를 사용. 저장된 issuedBy나 원 문서 snapshot은 수정하지 않음 |
| `test-fiscal-hotfix.mjs`, `test-support/fiscal-hotfix-fixture.mjs`, `test-support/fiscal-hotfix-preview.mjs` | 현재 Worker·메모리 SQLite를 사용하는 격리 테스트/화면. 실제 계정/운영 저장소/외부 결제/메일 미사용 |
| `docs/previews/fiscal-hotfix/*`, 기존 source-manifest | 아래 화면·대비 측정 증거. 스타일 변경 없이 이번 변경 화면을 다시 측정한 뒤 소스 검증표 갱신 |

새 테이블/컬럼/migration 없음. 문서 UPDATE/DELETE 차단 트리거, counter CAS, 원자적 D1 저장, 원 문서 seller/금액 snapshot, 기존 환불 승인/마감 잠금은 유지한다. 기존 TEST 문서를 삭제하거나 번호를 초기화하지 않는다.

### 끄기/다시 켜기 동작

- 사용 안 함: 신규 영수증과 신규 정식 계산서 발행을 멈춘다. 이미 발행된 문서의 조회/손님 링크/사본/인쇄와 승인된 환불·감액은 가능하다. 기존 X/Z 보고서 및 승인 후 재마감은 운영 보고 기능으로 유지한다.
- 일반 미결제 신규 주문은 기존 결제 장부 방식으로 처리되며 세무 문서를 만들지 않는다. 이미 일부 영수증 결제가 진행된 주문은 일반 방식으로 전액 재결제하지 못한다. 기존 문서를 승인 환불하거나 POS를 다시 켜서 남은 금액을 처리해야 한다.
- 다시 사용: 동일 기기 T1의 R/F/C 번호를 기존 counter 다음 번호로 이어 간다.
- 기기 접두어는 발행 이력 후 변경·삭제할 수 없다. 상호/주소/세금번호/승인정보 등 미래 문서 설정 변경은 가능하고 기존 기록은 보존된다. 원 영수증에 연결하는 정식 계산서/감액은 원 문서의 판매자 snapshot을 이어 쓴다.

### 자동 테스트

신규 8개 시험:

1. 영수증/정식 계산서 발행 → 사용 끄기 → 새 발행 거절 → 기존 문서 사본/인쇄/손님 링크 유지 → 잘못된 환불 승인 거절 → 승인 환불 C-00000001 → 다시 켜기 → R/F-00000002 이어짐. 원 문서 JSON 불변 확인.
2. 꺼져도 T1 변경·기기 삭제 거절, 미래 상호/세금번호 변경 허용, 변경자·시각·전후 값 이력 및 DB 문서 불변 트리거 확인.
3. 중복 정식 계산서의 worker HTTP 409 + 기존 번호 + 4언어 오류 설명, 환불만 있는 경우 별도 문구, 버튼 상태 계산 확인.
4. 꺼진 상태의 과거 부분 결제/감액과 새 일반 결제 혼합: 매출·VAT·결제수단·환불·손익·통계 일치. 세무 문서 추가 없음. 이미 부분 결제한 주문의 일반 전액 결제 차단.
5. 기존 Z 문서 사본, 일반 API 승인 우회 차단, 승인 해제·재마감 후 동일 Z 번호 유지.
6. TH/EN 출력에서 한국어 관리자 이름 대신 admin 표시, 저장 이력의 원 이름 보존. 선택 언어별 분할/환불 품목명과 누락 번역 fallback 확인.
7. 영수증 또는 정식 계산서 발행 진행 중 설정 끄기 경합: 트랜잭션 전체 거절, 번호 소비 0, 다시 켜기 후 1번부터 정상 발급.
8. 동시 정식 계산서 2건 요청: 1건만 발행, 나머지는 일반 충돌 대신 이미 발행된 번호로 안내.

최종 `npm test`: **297개 모두 통과**, 실패/건너뜀 0개. 신규 8개를 포함한다. `npm run deploy:check` dry-run 및 변경 파일 구문/공백 검사도 통과했다. 실제 배포는 하지 않았다.

### 격리 브라우저 확인

- R-00000001/F-00000001이 이미 존재하는 격리 설정에서 사용 안 함 저장 → 저장됨 확인, 다시 켜기 → Saved 확인.
- T1을 T2로 변경 → 발행 이력 때문에 접두어 변경/기기 삭제 불가라는 설명이 설정 아래와 알림에 표시.
- 꺼진 상태에서 기존 R/F 문서 카드·사본 재출력·부분/전체 환불·결제 취소 표시. 정식 계산서 신규 버튼은 없으며 발행 번호는 표시됨.
- 계산 언어 한국어 → 품목별 분할의 수량 입력 라벨 ‘등심’ 확인. 브라우저에서 시험 결제 버튼은 누르지 않았다.
- 설정 잠금 오류 3언어×2테마, 기존 문서 disabled 카드 2테마, 한국어 분할 화면 총 9개 측정: 대비 미달 0개. 이전 전체 사이트 대비 측정은 다시 수행했다고 주장하지 않는다.

캡처:
- [꺼짐 저장 성공](previews/fiscal-hotfix/disabled-saved.jpg)
- [접두어 잠금 설명](previews/fiscal-hotfix/prefix-locked.jpg)
- [발행된 정식 계산서 번호](previews/fiscal-hotfix/existing-invoice.jpg)
- [꺼진 뒤 기존 문서](previews/fiscal-hotfix/existing-documents-disabled.jpg)
- [한국어 분할 품목](previews/fiscal-hotfix/split-korean.jpg)
- [대비 측정 JSON](previews/fiscal-hotfix/contrast.json)

## 배포 후 운영 확인 순서 (사장님 또는 Claude)

**현재 작업에서는 배포·운영 설정 끄기를 하지 않았다. 기존 운영 TEST 상호 설정은 이 커밋만으로 바뀌지 않는다.**

1. 이 커밋을 확인한 후 별도 승인한 push·배포를 진행한다. DB migration은 없다.
2. 관리자 > 사이트 설정 > POS 영수증·세금 설정에서 **POS 영수증 사용 = 사용 안 함**만 바꾸고 해당 카드의 저장을 누른다. T1 접두어는 바꾸지 않는다.
3. 카드 아래 **저장됨** 확인. 페이지를 새로 열어도 사용 안 함인지 확인한다. 기존 R/F 번호·상호가 과거 문서에서 그대로 보이는지 확인한다.
4. 캐셔를 새로 열어 새 미결제 주문에서는 ‘결제 완료·영수증 발행’ 대신 기존 일반 결제 기록 흐름이 나오는지 확인한다. 별도로 허용한 시험 주문에만 일반 결제를 기록한 뒤 새 R/F 문서가 발행되지 않았는지 확인한다. 이번 코드 검증에서는 운영 시험 주문·결제를 실행하지 않았다.
5. 이미 발행된 문서의 사본과 정식 계산서 번호 표시를 확인한다. 환불/취소는 사장님이 직접 승인할 때만 진행한다. 기존 TEST 문서를 삭제하거나 번호를 되돌리지 않는다.
6. 실제 승인·세무 정보가 준비될 때만 값을 고치고 POS를 다시 켠다. 같은 T1 번호가 이어져야 한다.

## 변경 범위 준수

운영 D1/R2 읽기·쓰기 및 외부 결제·메일 전송 없음. 운영 TEST 데이터 변경 없음. 비밀번호·토큰·해시 값 기록 없음. 커밋 전용, push·배포 금지 유지.
