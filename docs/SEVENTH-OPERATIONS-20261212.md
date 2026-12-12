# 명가 7차 · 재고·발주 / 할인 통제 / 일일 손익

7차는 별도 커밋 후 8차로 진행한다. 최종 지시에 따라 8차 검증까지 마친 뒤 두 작업을 함께 push·배포한다.

## 조사와 변경 계획

사전 조사·계획은 구현 전에 채팅으로 보고했다.

- 레시피: server/recipes.mjs의 costs(), ingredientData(), 확정 recipe_release.snapshot. recipe-costing.mjs는 기존 원가 집계를 유지한다.
- 주문: server/pos-api.mjs의 생성·추가·취소·정정, pos-service.mjs의 queueKitchen(), web-commerce.mjs의 생성 감사 batch / updateScopedOrder extraStatements.
- VAT·마감: finance.mjs, finance-math.mjs. 기존 결제 잠금 SQL과 현금 시재 의미를 유지한다.
- 출퇴근·급여: attendanceSummary()가 승인 대기를 제외한다. pos-hr.mjs의 기존 월 기준 30일·8시간 및 OT 정책을 같은 인건비 함수에서 사용한다. 급여 지급 기록은 수정하지 않는다.
- 배달: delivery.mjs와 기존 finance/channel snapshot 사용. 외부 플랫폼에 접속하지 않는다.

## 데이터·파일

새 SQL 테이블/컬럼/마이그레이션 없음. 기존 pos_records의 추가 kind:

- supplier: 이름·담당·전화·LINE·주요 재료·메모.
- stock_item: 재료 기본 공급처·최소 재고·기본 발주 수량.
- stock_entry: 입고/판매 사용/폐기/실사 조정/초기 재고, 반대 정정 기록. 수량은 기본 단위의 1/1000 정수(quantityMilli), 돈은 satang 정수.
- stock_count: 실사 당시 이론/실제/차이 수량·차이 금액 snapshot.
- purchase_order: 초안→발주함→입고 완료, 입고 원장 ID와 연결. 공급처별 부족 재료 초안 생성.
- stock_missing: 확정 레시피가 없거나 참조가 없는 판매 수량. 취소는 음수 기록으로 상쇄.
- expense: 경비·공급처·영수증·부가세 영수증 여부. profit-targets policy.
- receipt_file: 비공개 영수증 사진 등록 이력. R2 private-receipts/회사/UUID 경로이며 관리자 인증 API로만 읽는다.

주문 JSON에 inventory.lots를 추가해 메뉴 줄별 확정 레시피 개정·소스 개정·재료 수량과 당시 단가를 보존한다. 신규 티켓만 차감하며 취소/수량 감소는 이 snapshot으로 복귀한다. 레시피 변경 후에도 원래 양을 복귀한다. 요청 정정(quantity=0)은 차감하지 않는다. 주문 공통 엔진의 감사/수정 batch와 재고 원장을 함께 저장하며 기존 인쇄 시점은 유지한다. 이 기능 이전 티켓을 소급 차감하지 않는다.

관련 파일:

- dist/ingredient-categories.mjs, recipes-admin.mjs; server/recipes.mjs, recipe-ingredients.mjs, imports.mjs: 분류 5개 추가. 기존 기타 재료 이동 없음. CSV 분류도 허용.
- server/stock.mjs, stock-api.mjs: 원장·입고 단가 이력·반대 정정·폐기·실사·공급처·최소 재고·발주·입고 CSV. CSV는 미리보기/열 오류/저장 차단/기존 암호화 백업/DB batch 방식.
- server/web-commerce.mjs, pos-dal.mjs, pos-service.mjs: 재고 원장 연결. vendor 엔진 원본 변경 없음.
- dist/operations-math.mjs, server/discounts.mjs, pos-api.mjs, finance.mjs: 메뉴/전체 정액·정률·무료 제공, 사유, 매니저 또는 관리자 암호 승인. 원래 totalMinor는 메뉴 합계로 유지하고 finance의 discountMinor/discountAllocations로 VAT·청구액을 다시 계산한다. 여러 메뉴 줄 할인과 전체 할인은 함께 적용할 수 있다.
- server/profit.mjs: 채널별 VAT 제외 매출, recipe snapshot 이론 원가, 실사 양 끝이 있는 기간의 실제 원가, 승인 출퇴근 기반 인건비·OT, GP 추정, 경비, 추정 이익·비율, 메뉴 4분류, 할인 입력/승인자·사유별/직원별 집계. 환불 실행 API는 기존에 없어 추가하지 않았다.
- dist/operations-admin.mjs, operations-words.mjs: 관리자 재고·발주/손익/할인 통제, 공급처·재료 설정·입고·폐기·4개 언어 실사·발주서 Thai 복사/A4/80mm·경비·CSV·목표.
- dist/pos-admin.mjs, finance-admin.mjs, admin.js/html/translations: 할인 승인 진입, 마감 할인·무료·취소 줄, 재고 부족 대시보드, 관리자 메뉴/3개 언어 연결.

수정은 기존 개정·감사 기록을 사용한다. 원장은 지우지 않는다. 입고 사진은 JPG/PNG/WebP 최대 8MB. 실사는 동시 원장 변경 시 transaction guard로 확정을 거절한다. 기존 결제 완료/마감 잠금은 유지한다.

## 기본값 [사장님 확인]

- 차감 시점: 주방 티켓 생성 시. 주문 취소는 원래 양 복귀.
- 소스·육수: 구성 재료로 펼침.
- 무승인 할인 한도: 0฿, 모두 매니저 이상 승인.
- 목표 원가율·인건비율: 미설정(null).
- 실사: 주 1회 안내, 고기는 매일 가능. 강제로 일정을 잠그지 않는다.

## 검증

격리 SQLite fixture 전용. 운영 자료·외부 메시지·실물 출력 시험 없음.

- test-seventh-operations.mjs 4개 통과: 구매팩→기본 수량/단가, 확정 티켓 차감/소스 펼침/레시피 변경 후 취소 복귀, 레시피 누락 판매, 실사 차이 금액, 공급처별 발주→입고와 중복 차단, 매니저 승인 차단, 할인 후 VAT, 무료 식사 원가, 미승인 출퇴근 제외 손익, CSV 오류·무저장.
- 전체 검사 235개 중 16개 레시피 DOM 시험은 새 공유 분류 모듈을 VM harness에 주입하지 않아 실패했다. harness를 실제 모듈에 맞춰 수정한 후 해당 16개가 모두 통과했다. 최종 관련 20개 재검사를 실시했다. 전체 suite는 8차 최종 배포 전에 다시 실행한다.
- node 구문 검사, git diff --check, Worker deploy:check dry-run 통과. 실제 배포 아님.
- 실제 브라우저 localhost:8147: 재고·발주 목록, 입고/실사/경비 창, 새 분류, 손익 요약을 열어 확인하고 **저장하지 않고 닫음**. 초기 화면 함수 연결 오류를 발견해 수정한 후 목록·폼 정상 표시 확인.
- 실물 80mm/A4 프린터, 실제 원가/급여 데이터의 운영 대조는 미검증이다. 원가·단가·급여 자료가 없는 항목은 계산 누락으로 표시하며 실제 원가는 양 끝 실사가 없는 기간에 표시하지 않는다.

실제 경비 원가에는 영수증 총액을 사용하며 매입 VAT 신고 계산을 대신하지 않는다. 공급처 미설정 재료는 공급처별 자동 발주에서 제외하고 누락 수를 표시한다. 레시피/GP/급여 설정 누락이 있으면 이익은 불완전한 추정값으로 표시한다.
