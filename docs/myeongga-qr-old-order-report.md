# QR 오래된 주문 합쳐짐·재전송 합계 조사 · 2026-12-18

## 결론과 중단

**1번은 ‘테이블당 열린 주문 하나’라는 기존 설계와 DB 제약에 걸린다.** 이전 주문을 열린 상태로 그대로 보존하면서 새 세션 주문을 만드는 기본안은 현재 구조에서 불가능하다. 지시문의 “의도된 설계면 고치지 말고 멈춘 뒤 근거와 선택지만 보고” 조건을 적용해 **이번에는 보고서만 작성하고 코드 수정은 중단**했다. 2번 원인과 독립 수정 방법도 아래에 적었지만 중단 조건에 따라 아직 구현하지 않았다.

명확히 구분할 점: **테이블 단위 추가 주문 자체가 의도된 설계라는 근거는 있다. 오래된 날짜의 주문까지 무기한 합치는 것이 사장님의 의도라는 명시적 문서·테스트는 찾지 못했다.** 날짜/세션 경계가 없는 현재 구현 때문에 발생하는 운영 위험이다. 이를 임의로 정상 운영 정책이라고 결론 내리지 않는다.

기준은 코드 `8af8525` 및 보고서 `af418df` 위의 현재 HEAD `7efd62d`다. 이후 변경은 배포 기록 문서뿐이며 앱 코드는 같다. 운영 D1/R2에는 접근하지 않았다. 로컬 D1은 SQLite `mode=ro`로 읽었다. 주문·세션·세무 문서·번호 카운터는 변경하지 않았다.

## 1. 오래된 미결제 주문 합쳐짐

### 원인 → 가능한 수정 방법 (실제 수정 전 기록)

| 조사 대상 | 근거(현재 파일·함수·라인) | 현재 규칙 / 영향 | 수정하려면 |
|---|---|---|---|
| 기존 주문 조회 | `server/pos-dal.mjs:26` `tableOrder` | 회사+사이트+테이블 ID, kind=order, 삭제 아님, status pending/confirmed. 세션 ID·영업일·결제 상태 조건 없음. 정렬도 없음 | 세션·영업일을 구분하려면 아래 고유 제약 및 모든 호출자와 함께 설계 필요 |
| DB 제약 | `migrations/0003_pos_engine.sql:116` `pos_active_table_order` | 같은 회사·사이트·테이블에서 pending/confirmed 주문은 **한 건만** 허용 | 이전 주문을 그대로 열어 두고 새 주문 생성은 제약 위반. 단순 WHERE 추가만으로 해결 불가 |
| 손님 첫 화면 | `dist/order.mjs:142` `pickTable` | table-order 조회 결과를 전역 `existing`에 저장 | 새 QR만으로 기존 주문이 비워지지 않음 |
| 조회 API | `server/pos-api.mjs:162–163` table-order | 손님 테이블 일치만 검사하고 `dal.tableOrder` 호출 | 세션을 주문 범위로 쓰지 않음 |
| 전송 API 선택 | `dist/order.mjs:310` `submit` | existing이 있으면 같은 ID/revision에 append, 없을 때만 새 orders 요청 | 새 세션에서도 기존 열린 주문이 반환되면 append로 감 |
| 신규 주문 차단 | `server/pos-api.mjs:172` orders POST | 테이블에 열린 주문이 있으면 409 “이미 열린 주문이 있습니다. 추가 주문으로 진행해 주세요.” | 클라이언트에서 새 번호를 강제로 요청해도 거절됨 |
| 추가 주문 권한 | `server/pos-api.mjs:181,184–188` | 손님 테이블 ID 일치+append만 허용. revision과 pending/confirmed 상태 확인. 동일 QR 세션의 주문인지 검사하지 않음 | 단순 클라이언트 변경으로 서버 정책을 바꾸면 안 됨 |
| QR 인증 | `server/pos-service.mjs:7,31–38` `sessionId`/`guestTable` | guest_session은 테이블별 한 레코드. nonce로 현재 QR을 인증하고 guest-{nonce}로 식별. 주문 조회 키는 테이블 | 인증 세션과 주문 묶음 범위는 현재 서로 다름 |
| QR 발급 | `server/pos-service.mjs:56–76` `setGuestSession` | 유효한 세션이면 **같은 QR을 재사용**한다. 만료/종료면 새 nonce. 이전 열린 주문을 종료·분리·변경하지 않음 | “QR 발급”을 매번 새로운 방문으로 볼지부터 결정 필요 |
| 세션 종료 판단 | `server/pos-service.mjs:11–21,41–53` | 만료/종료, openedAt 이후 테이블 serviceClosedAt을 기준으로 현재 세션 판정 | 주문의 생성 날짜와 직접 묶지 않음 |
| 주문 날짜 | `server/pos-api.mjs:173,182–188`; `server/web-commerce.mjs:68,71–81` | 신규 시 date/time/번호 생성. append는 기존 body를 복사하므로 date/time/번호 유지. updated_at·events.at만 갱신 | 마지막 추가일로 date를 덮으면 기존 주문 날짜 의미가 바뀌므로 제안하지 않음 |
| 캐셔 조회 | `dist/pos-admin.mjs:64,76–79` mountOrderBoard/draw; `server/pos-api.mjs:168`; `server/pos-dal.mjs:12` orders | 기본 month·이번 달. body.date의 from/to 범위로 먼저 조회하고 클라이언트에서 상태 필터. 지난달 열린 주문은 빠짐 | 열린 이전 주문을 별도 조회/표시하는 정책을 정한 뒤 기존 API 응답·합계·CSV/새 주문 알림과 중복 여부 확인 필요 |

핵심 SQL:

```sql
-- server/pos-dal.mjs:26
SELECT * FROM pos_records
WHERE company_id=? AND site_id=? AND kind='order'
  AND deleted_at IS NULL
  AND json_extract(body,'$.tableId')=?
  AND json_extract(body,'$.status') IN ('pending','confirmed');

-- migrations/0003_pos_engine.sql:116
CREATE UNIQUE INDEX pos_active_table_order
ON pos_records(company_id,site_id,json_extract(body,'$.tableId'))
WHERE kind='order' AND deleted_at IS NULL
  AND json_extract(body,'$.status') IN ('pending','confirmed');
```

### 의도된 설계 판단 근거

1. DB가 테이블당 열린 주문 한 건을 강제한다. 실수로 화면에서만 합치는 동작이 아니다.
2. 신규 API가 열린 주문을 발견하면 명시적으로 추가 주문을 안내하며 차단한다 (`pos-api.mjs:172`).
3. `test-table-service.mjs:8` **table QR stays scoped, follows cashier approval, and records kitchen receipt and print**: `:57–60`에서 table-order 조회 후 같은 주문 ID에 append한다. `:62–68`은 추가 주방 티켓을 검증한다.
4. `test-workflows.mjs:287–289`도 동일 주문 추가→재확정→종료→정산을 검증하고, 종료 뒤 `tableOrder`가 null임을 확인한다.
5. `docs/TABLE-QR-SLIP-20261212.md:7,12`는 기존 QR의 신규·추가 주문과 테이블 종료 규칙을 유지한다고 기록한다.

다만 이 근거들은 **같은 식사/테이블의 추가 주문**을 뒷받침한다. 이전 영업일·방문까지 합치는 정책을 별도로 승인한 근거는 아니다.

### 현재 로컬 저장 상태 (읽기만)

대상 `MG-20261129-0DA12155`:

- id: `order-0da12155-425b-426d-b55d-df6d4f4a0124`
- tableId: `42fa0794-40d1-4432-87ca-4cb3b54422a8`
- created_at: `2026-11-29T12:52:25.956Z` → 태국 **11월 29일 19:52:25**
- body.date: `2026-11-29`
- updated_at: `2026-12-17T23:33:06.642Z` → 태국 **12월 18일 06:33:06**
- revision: 5, totalMinor: 185000 (1,850 THB)
- **현재는 closed / paymentStatus confirmed**다. 사용자가 재현 후 결제를 마친 상태와 일치한다. 이를 다시 열어 재현하지 않았다.
- 이벤트: append `2026-12-17T23:32:20.964Z`, confirm `23:32:58.975Z`, fiscal_payment `23:33:06.619Z`. 12월 추가 후에도 body.date가 11월인 것을 확인했다.
- 로컬에 실제 `pos_active_table_order` 인덱스가 존재하며 마이그레이션 원문과 같은 조건이다.
- 로컬 세무 문서 2건, 카운터 행 1건. 이전 로컬 점검 시의 0건과 달리 이후 사용자가 시험 발행한 현재 상태다. 이번 작업에서는 어느 기록도 변경하지 않았다.

### 선택지 — 아직 구현하지 않음

| 선택지 | 운영 방식 | 구조·데이터 영향 |
|---|---|---|
| **A. 기존 한 테이블 한 주문 유지 + 이전 주문 발견 시 접수 차단/안내** | 캐셔에 기간 밖 열린 주문을 별도 노출. 새 QR 발급/손님 접수 시 이전 주문 번호·금액을 안내하고 직원이 승인된 기존 절차로 정리한 뒤 새 방문 시작 | 고유 제약 유지 가능. 이전 주문을 자동 종료/취소하지 않음. “이전 방문” 판정과 차단 범위 결정 필요 |
| **B. 이전 주문을 직원 승인으로 ‘미결제 종료’ 후 새 주문** | 옛 주문은 삭제하지 않고 기존 처리 완료·미정산 종료를 사용해 열린 자리만 해제. 미결제 장부는 별도 표시 | 현재 closed 미결제 상태를 재사용할 여지가 있음. **이전 주문 상태가 바뀌므로 ‘그대로 두기’와 다름.** 자동 실행 금지·권한/마감/재고 영향 검토 필요 |
| **C. 세션별 병렬 주문 (요청하신 기본안)** | 이전 열린 주문은 그대로 두고 새 세션은 새 번호. 동일 세션 안에서만 추가 | 주문에 세션 연결, 과거/직원/QR 주문 호환, 열린 주문 고유 인덱스 재설계·마이그레이션, 테이블 점유·닫기·주방·정산 연결 검토 필요. 이번 ‘구조 유지’ 범위 밖 |

구조를 유지하는 임시 운영 안전안은 A다. 다만 **A는 무조건 새 주문을 만드는 완료 기준 1번과 다르므로 임의로 선택·구현하지 않았다.** C가 목표라면 구조 변경을 포함한 별도 범위 결정이 필요하다.

## 2. 결제 직후 재전송 안내 합계

### 원인

- `dist/order.mjs:62` 전역 existing에 결제 전 주문 스냅샷이 남는다.
- `:307` cart 렌더는 existing이 있으면 항상 “기존 주문”을 표시하고, 메뉴 합계에 existing.menuTotalMinor 또는 existing.totalMinor를 더한다.
- `:310` submit의 409 catch는 `step='cart'; draw()`를 즉시 실행한다. 서버에서 최신 주문을 다시 받기 **전**이라 결제 전 1,850바트가 남아 480바트와 합쳐진다.
- 같은 줄의 ‘새로 불러오기’ 버튼은 table-order를 다시 조회한다. 닫힌 주문은 `tableOrder`의 pending/confirmed 조건에서 빠져 null이 되고 합계가 바로잡힌다.
- 추가 주의: `server/pos-api.mjs:49` **guestOrderView는 status/paymentStatus를 반환하지 않는다.** 따라서 `existing.status === 'closed'` 검사만 추가하면 손님 화면에서는 해결되지 않는다. `test-table-service.mjs:41`은 이 제한된 손님 응답 키도 검증한다.

### 가장 작은 수정 제안 (아직 구현하지 않음)

1. 409 후 기존 table-order GET을 재사용해 최신 열린 주문을 확인한 **뒤** 안내 바구니를 렌더한다.
2. null이면 이전 주문 줄과 이전 알레르기 표시를 빼고, 현재 config.financePolicy로 이번 바구니만 계산한다. 열린 주문이 반환되면 그 최신 합계/정책을 유지한다.
3. basket/items/requestId는 지우거나 새로 담지 않는다. API 이름·응답·주문 구조·계산 함수를 바꾸지 않는다.
4. 조회 실패 시 결제 여부를 추정해 과거 금액을 확정 합계로 표시하지 말고, 재확인이 필요하다고 안내한다.
5. 모든 409에서 existing=null로 단정하는 안은 **제외**한다. 다른 기기의 추가/정정으로 revision만 바뀐 경우 아직 열린 주문을 누락해 과소 합계가 될 수 있다.

이는 1번 구조 변경과 독립적으로 처리 가능한 화면 버그다. 다만 이번 지시문의 중단 조건에 따라 코드 변경은 하지 않았다. 후속 지시에서 “2번만 먼저 수정”으로 별도 진행할 수 있다.

## 검증 및 완료 기준 상태

- 이번에 새 코드·테스트·UI 구현은 **없음**. 요청된 4개 수정 상황 테스트도 아직 추가하지 않았다.
- 새 전체 테스트·UI·QR UI 실행 수: **0 / 0 / 0 (미실행)**. 의도된 설계 확인 시 수정 중단하라는 조건에 따른다.
- 참고용 직전 커밋 검증 기록: 전체 300/300, UI 121/121, QR UI 59/59. **이번 두 문제를 해결했거나 새로 통과한 수치가 아니다.**
- 완료 기준 1·2·3: 정책/구조 선택 전 미구현.
- 완료 기준 4: 원인·독립 수정 방법 조사 완료, 미구현.
- 운영 조회/쓰기·로컬 업무 데이터 쓰기·세무 문서 및 카운터 변경·메일·push·배포 모두 하지 않음.

## 실행한 읽기 조사

- git status/log, rg/sed/nl 파일 조회.
- Python sqlite3 `file:<로컬 .wrangler D1 경로>?mode=ro`, uri=True.
- SELECT pos_records의 해당 주문 본문/생성·수정 시각/이력(필요 필드만 출력).
- SELECT sqlite_master의 pos_active_table_order 정의.
- SELECT count(*) FROM pos_fiscal_documents / pos_fiscal_counters.
- 실제 키·비밀번호·QR 토큰·nonce는 출력하거나 보고서에 넣지 않음.

**보고서만 커밋. push·배포하지 않음.**

## 커밋

조사 보고서 커밋: `09a91db`. 해당 번호를 남기는 후속 기록도 이 보고서 파일만 변경한다. 코드 수정·push·배포 없음.
