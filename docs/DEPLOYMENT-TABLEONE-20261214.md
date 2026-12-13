# TableOne POS·계산 화면 운영 배포 — 2026-12-14

## 승인·배포 결과

사용자의 후속 “푸쉬 배포해” 지시로 기존 커밋 전용 제한을 변경하고 push·운영 배포를 실행했다.

- 소스: `4624658` 계산 화면 단순화, `137ec52` POS 영수증·환불·마감 구현. 원격 main과 충돌 없음 확인 후 두 커밋 push.
- 기존 Worker: `m31-myengga`, 기존 D1/R2·회사·사이트·도메인·인증 설정 유지. 별도 서비스/DB/결제 계정 생성 없음.
- 새 운영 Version ID: `48072974-25c4-4e01-8984-1e4043f94d14`.
- 이전 운영 Version ID: `8c1156f0-4994-4def-b1ff-e35eb34a2f26`.
- `myeong-ga.com`, `www.myeong-ga.com`, 기존 m31.app 도메인과 기존 cron 유지.
- 돈통 자동 연결은 사장님 결정대로 제외.

## DB

현재 복구 지점을 읽기 조회한 뒤, 미적용 목록이 `0007_fiscal.sql` 하나뿐임을 확인했다. 이 추가 전용 마이그레이션을 원격 명가 DB에 적용했다.

- fiscal counter/document/event/access/guard 테이블 5개, 불변 trigger 및 UNIQUE 제약 추가.
- 기존 주문·직원·재고·예약·정산 데이터 UPDATE/DELETE 없음.
- 적용 후 읽기 조회: 명가 범위 fiscal 문서 **0건**, 활성 fiscal 설정 **0건**, 조회 rows_written **0**.
- 새 POS 영수증은 기본 꺼짐 상태다. 실제 상호·세무·기기·PromptPay 정보를 임의로 채우거나 활성화하지 않았다. 해당 정보를 설정한 뒤 사용할 수 있다.

## 검증

배포 소스는 직전 전체 테스트 **280개 통과** 버전이다. 이번 `npm run deploy:check`와 실제 `npm run deploy`가 성공했다.

운영 HTTPS 확인:

| 구분 | 결과 |
|---|---|
| /ko, /th, /en | 모두 200 |
| /admin, /cashier, /order, /kitchen, /attendance, /checklists | 모두 200 |
| admin.js, fiscal-ui/i18n/math/render, pos-admin, finance-admin, delivery-admin, sales-admin | 9개 모두 200, SHA-256 로컬 일치 |
| /api/pos/fiscal, /api/admin/pos/fiscal, /api/pos/daily-close | 비로그인 모두 401 |

검증 JSON: [운영 반영 확인](previews/tableone-simple/production-check-20261214.json).

HTTP·자산 일치·접근 차단을 확인했다. 운영 로그인 후 실제 주문→결제→영수증 발급을 다시 시험했다는 뜻은 아니다. 운영 TEST 주문 생성/수정/취소, 실제 결제, 재고 이동, 시험 메일 발송, 물리 프린터 출력은 실행하지 않았다. 실제 기기 및 세무 정보 입력·활성화도 하지 않았다.

이 보고서와 이어서 작업 문서의 후속 커밋은 기록 전용이다. 배포된 실행 코드 기준은 위 `4624658`이다.
