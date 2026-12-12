# 명가 배달앱 통합 1단계 · 2026-12-12

## 1. 사전 조사와 구현 계획

사장님 지시 이후 아래 근거를 조사·보고한 뒤 구현했다. 기존 Worker/회사/사이트/D1/R2를 유지한다. 실제 GrabFood/LINE MAN/ShopeeFood 계정/API에 접속하지 않았다. 공개 SDK 문서는 읽기만 했다.

| 현재 구조 | 파일·함수·API·테이블 |
|---|---|
| 매장/테이블QR 접수 | `server/pos-api.mjs` orders/order, `pos-catalog.mjs catalog/linesFromCatalog/total`, `/api/pos/orders`와 guest 경로 |
| 저장/버전/결제 | `pos-dal.mjs save/saveLocal`, `web-commerce.mjs createOrder/updateOrder`, `pos_records.kind=order`, `m31_shop_orders`, `m31_shop_order_items`, `m31_shop_payment_events`, GMP 버전/감사 |
| 주방 | `pos-service.mjs queueKitchen/kitchenOrder/listKitchen`, `kitchen-api.mjs`, `kitchen-print.mjs`, `dist/kitchen-ticket.mjs buildKitchenTicketHtml`. 기존 claim/journal/result 흐름 재사용 |
| 정산 | `order-statistics.mjs orderStatistics/statisticsAPI`, `dist/sales-admin.mjs`, 4차 `server/finance.mjs dailyReport/financeAPI` |
| 레시피/재고 | `server/recipes.mjs costs`, `recipe-costing.mjs`. 현재 원가 계산은 있으나 주문의 실제 재료 수불·차감 원장은 없음. `web-commerce.prepare`의 메뉴는 track_inventory=false |

별도 배달 주문 장부나 새 주문 DB를 만들지 않는다. 새 주문 채널/수동 입력 서비스를 기존 저장 엔진에 연결하며, 매장 주문의 인쇄 시점과 테이블 QR 인증은 유지한다.

## 2. 변경 파일·추가 데이터

새 SQL 테이블/컬럼/마이그레이션: **없음**. 삭제/컬럼 의미 변경 없음.

- 새 `server/delivery.mjs`: deliveryConfig/validateChannels/channelCatalog/deliveryOrderId/**createDeliveryOrder**/deliveryAPI.
- 새 `dist/delivery-core.mjs`: 기본 채널/수수료 추정/정산서 대조, `delivery-ui-tools.mjs`: 채널 가격 projection.
- 새 `dist/delivery-admin.mjs`: 관리자/캐시어 공통 빠른 입력·상태·가격 설정·포장 라벨·정산서 열 매핑 화면.
- `pos-api.mjs`에 관리자/운영자 인증 경로, `pos-service.mjs` ticket projection에 channel/delivery를 추가. `kitchen-ticket.mjs` 및 `kitchen.mjs`에 채널명/플랫폼번호/배달 4개 언어 표시.
- `cashier.mjs`, `pos-admin.mjs`, `sales-admin.mjs`에서 배달 화면으로 이동. `/order`에서는 캐시어·매니저 세션인 경우 `/cashier#delivery` 링크 제공. 기존 일반 직원 주문 로그인은 관리자 권한으로 승격하지 않는다.
- `web-commerce.mjs` first-party adapter가 채널별 가격 variant를 생성/검증한다. 원래 매장 가격 variant는 바꾸지 않는다. variant는 메뉴/채널/가격으로 구분하여 진행 중 주문 가격을 덮지 않는다. 기존 공통 주문/품목/결제/감사 테이블을 사용한다.
- 기존 policy kind에 `delivery-channels`: 6개 채널, enabled/name/color/gpRate/feeVat/priceMode/menu[variantId]{enabled,soldOut,priceMinor}.
- order.body에 `channel` snapshot과 `delivery`(플랫폼번호/상태/고객명/ETA/플랫폼총액/불일치/입력 담당자), source=delivery-manual, settlementMethod=platform 추가. 매장 주문의 channel 누락은 store로 읽는다.
- 플랫폼 주문번호의 회사/사이트/채널/번호 해시에서 결정한 주문 ID와 기존 공통 엔진의 idempotency 고유키를 사용한다. 다른 채널의 같은 번호는 별개, 같은 채널·번호 중복은 차단한다. 별도 mapping 행과 주문 행 사이의 부분 저장을 만들지 않는다.
- 새 kind `delivery_mapping`은 채널별 정산서 headers와 order/amount/fee 열 인덱스만 저장한다. 고객이 올린 실제 정산서 전체를 서버에 보관하지 않는다.

### 실제 운영 흐름

1. 매니저/관리자가 정산 또는 주문 화면의 `배달 주문` → `주문 채널·메뉴 가격 설정`에서 사용할 채널을 켠다. GP/VAT 여부를 확인하고, 필요하면 메뉴별 판매/품절/별도 가격을 설정한다. 빈 채널 가격은 매장 가격을 쓴다.
2. 캐시어/매니저가 배달 주문 입력에서 플랫폼 번호, 채널, 검색한 메뉴·수량·옵션·요청을 입력한다. 고객명/라이더 ETA는 선택이다. 플랫폼 총액과 계산액이 다르면 경고와 별도 확인 체크 없이 저장하지 않는다.
3. 저장하면 기존 주문 구조의 confirmed 주문이 생기고 **배달 주문만** 기존 주방 대기열로 즉시 들어간다. 주방 PC 자동 인쇄가 활성화돼 있어야 물리 출력 요청까지 진행한다. 서버 접수만으로 종이 출력 완료라고 표시하지 않는다.
4. 채널명/플랫폼번호를 티켓 위에 크게 표시하고 배달/จัดส่ง/DELIVERY/ပို့ဆောင်ရန်을 함께 인쇄한다. 색상은 화면 채널 구분용이며 흑백 80mm 티켓에서도 이름·번호로 구분한다.
5. 배달 화면의 접수→조리 중→준비 완료→라이더 픽업→완료 순서로 처리한다. 준비 완료 이후 포장 라벨 80mm를 수동 출력할 수 있다. 메뉴·수량·요청사항 포함.
6. 취소 사유와 기존 승인 직원번호/비밀번호 검증을 거친다. 기존 감사/취소 티켓을 사용한다. 완료/취소는 종료 상태다.
7. 완료 시 기존 결제 장부에 method=platform으로 기록한다. 이는 플랫폼에서 실제 입금이 확인됐다는 뜻이 아니라 수동 주문의 플랫폼 정산 방식 기록이다. 예상 입금액과 실제 정산서 대조는 별도다. 현금 시재에는 포함하지 않는다.
8. 정산서 대조에서 채널/조회 기간 선택→CSV 업로드→주문번호·판매금액·수수료 열 선택→대조한다. 금액 열은 **주문별 총 판매금액 THB**, 수수료 열은 총 수수료 THB로 연결한다. 플랫폼 정산서가 순입금액만 제공하면 동일한 총액 열로 비교할 수 없으므로 총 판매금액 열/명세를 먼저 확인한다.
9. 일치/금액 차이/시스템에 없음/정산서에 없음, 빈 금액·중복 번호 오류를 표시하고 결과 CSV를 내려받는다. 수수료율/VAT 설정이 없어 추정 불가하면 수수료 미검증 안내를 붙인다. 대조 결과가 결제 금액을 자동 수정하지 않는다.

### 정산·재료

- 정산과 일일 마감에 채널별 주문 수/판매액/수수료/예상 입금을 추가. GP 및 VAT 여부는 **주문 당시 snapshot**으로 추정하여 설정 변경이 과거 주문을 바꾸지 않는다. 수수료 VAT를 켜면 GP 수수료의 7%를 별도로 추정한다. 실제 플랫폼 할인·보조금·환불·추가 공제는 정산서를 대조해야 한다.
- 서비스차지는 배달 주문에서 항상 꺼진 정책 snapshot으로 저장한다. VAT 방식/율은 4차 주문 계산과 공유한다.
- 메뉴/variant/product ID와 품목 수량은 매장과 같은 구조다. 따라서 기존 메뉴별 판매 집계와 레시피 연결 기준에서 배달도 누락하지 않는다. **현재 자동 재고 차감 기능이 없으므로 이번에 있다고 만들거나 실제 재고를 임의 차감하지 않는다.**
- 배달 용기/봉투는 ea 재료로 원가 등록은 가능하지만, 조리 재료와 별도 재고·포장 지시를 구분하려면 menu/variant별 consumables[{ingredientId,quantity}]와 재고 수불/취소 복귀 규칙이 필요하다. 이번에는 칸·원장을 추가하지 않았다.

## 3. 사장님 확인

| 항목 | 현재 기본값/미구현 |
|---|---|
| 사용할 채널 | 매장만 켬. GrabFood/LINE MAN/ShopeeFood/전화·포장/기타는 끔. 실제 사용할 채널은 사장님이 켬 |
| GP 수수료율 | 모든 채널 null(빈값). 미설정은 0원으로 추정하지 않음 |
| 수수료 VAT 여부 | null(미확인). 수수료 추정/예상입금은 미확인 상태로 둠 |
| 채널 가격 | 매장 가격과 같음, 별도 가격 빈값. 실제 플랫폼 가격은 사장님이 등록 |
| 배달 전용 세트 | 미구현. 기존 검토 시안 프로모션을 임의 공개하지 않음. 확정한 세트의 구성/판매가/채널만 기존 menu/variant에 등록하고 adapter에서 플랫폼 상품 ID로 매핑하는 방향 제안 |
| 배달 소모품 | 조사만. 포장 종류/메뉴별 수량/복수 세트의 포장 합산 기준 확인 필요 |
| 재고 수불 | 현 시스템에 없고 이번 지시의 기존 재고 로직 재사용만으로 차감을 구현할 수 없음. 초기재고/입고/폐기/단위환산/확정 레시피 version별 사용량/취소 복귀 범위를 정해야 함 |

## 4. 나중의 API 연결 준비 · 설계만

**외부 API/웹훅/자동 수락·거절 코드는 만들지 않았다.** 추후 플랫폼 승인과 별도 인증/권한 검토가 선행되어야 한다.

- 연결 지점: 수동 HTTP 처리와 분리된 `createDeliveryOrder(env,who,normalizedInput)`. 외부 adapter는 인증된 이벤트를 사내 메뉴/variant/옵션·금액에 매핑한 뒤 같은 검증·중복 방지·주문/티켓 서비스를 호출한다. 외부 payload가 관리자 역할을 지정하도록 하지 않는다.
- 제안 웹훅 경로(현재 미생성): `/api/integrations/delivery/{channel}/webhooks`. 채널별 HMAC/서명/시간/재전송 검증, merchant ID의 회사·사이트 연결, 원문 hash/이벤트 고유키, 재시도·격리 오류함 필요.
- 제안 mapping 테이블(현재 미생성): company_id, site_id, channel_id, merchant_id, platform_order_id, order_id, last_event_id, received_at, status, payload_hash. UNIQUE(company_id,site_id,channel_id,merchant_id,platform_order_id) 및 이벤트 ID 고유키. 초기 수동 주문과의 중복 전환 규칙도 필요.
- 플랫폼 상품/옵션 ID↔기존 menu/product/variant/요청 옵션 ID 매핑을 별도로 관리한다. 금액이나 사람 이름으로 매칭하지 않는다.

[Grab 공식 Go SDK README](https://github.com/grab/grabfood-api-sdk-go/blob/main/README.md)에서 확인한 기능과 대응안:

| 공식 SDK 기능 | 공식 경로 | 명가 대응 지점·미구현 사항 |
|---|---|---|
| AcceptRejectOrder | POST /partner/v1/order/prepare | 외부 수락/거절 확인 뒤 공통 createDeliveryOrder 또는 사유 취소. 현재는 사람이 앱에서 처리 |
| MarkOrderReady | POST /partner/v1/orders/mark | delivery.state=ready 확정 이벤트를 adapter 작업 큐에서 전송. 현재 버튼은 명가 내부 상태만 변경 |
| UpdateMenuNotification | POST /partner/v1/merchant/menu/notification | 관리자 채널 메뉴/품절 변경 이벤트에서 동기화 큐. 현재 수동 앱 품절 안내만 표시 |
| UpdateMenu / BatchUpdateMenu | PUT /partner/v1/menu, /partner/v1/batch/menu | 채널별 판매/가격/플랫폼 ID 매핑의 확정 snapshot 전송 |
| UpdateDeliveryState | POST /partner/v1/order/delivery | picked_up/completed와 플랫폼 상태의 의미·중복 처리 확인 후 연결 |

## 5. 테스트와 한계

- 격리 SQLite에서 같은 채널/플랫폼 번호 중복 거절, 일반 직원 생성 금지, 채널 별도 가격 적용, 공통 주문 장부/품목 일치, 품절 선택 제외, 서비스차지 0 확인.
- 실제 티켓 HTML에 채널명/플랫폼 번호/4개 언어 배달 표시/요청사항 확인. 기존 주방 자동 출력 claim/result/재인쇄 회귀 검사 유지.
- 테스트 정산 CSV의 일치/금액차이/양쪽 누락/중복·빈 금액 오류와 수수료 대조를 확인.
- 상태 순서와 완료 시 플랫폼 결제, 일일 마감 현금 합계에서 플랫폼 금액 제외 확인.
- 로컬 실제 브라우저에서 관리자 정산의 배달 버튼·KO/TH 모달 확인. 실제 앱 태블릿/계정/실주문/입금/물리 프린터 출력은 수행하지 않았다.

4차 기능 검증과 최종 커밋 해시는 완료 응답에 함께 남긴다. **push·배포하지 않는다.**

## 최종 검증 기록

- 전체 `npm test`: 222개 통과, 실패 0개.
- `npm run build:engines`: 보존 원본 해시 검증과 엔진 재빌드 통과. vendor 원본 변경 없음.
- `npm run build:recipe-pdf`: 재현 빌드 통과. Thai/Myanmar 전체 TTF 프로그램 보존 및 실제 PDF 렌더링 확인.
- `npm run deploy:check`: dry-run 통과. 실제 배포 아님.
- JS 구문 검사와 `git diff --check` 통과.
- 실제 브라우저에서 직원 추가 항목/은행 이체 선택 시 은행 3항목 표시/KO·EN 문구 확인. 저장 없이 종료.
- 커밋 해시는 완료 응답에 기록. push·배포하지 않음.
