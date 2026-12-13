# TableOne 2차 운영 배포 · 2026-12-14 (태국)

사용자의 후속 “푸쉬하고 배포해”에 따라 2차 커밋 전용 제한을 변경해 기존 서비스에 배포했다. 필요한 인덱스 추가 외 업무 데이터 쓰기는 하지 않았다.

- 실행 소스: `76c9091` (관리자 캐셔 접근·직원별 전용 계정·영수증 설정 피드백).
- GitHub 기존 `origin/main` push 완료, 사전 fetch 결과 충돌 없음.
- Worker: 기존 `m31-myengga`, 기존 회사·D1/R2·인증·도메인·cron 유지.
- 새 운영 버전: `a3a09b8a-2f8b-4604-bd00-c4e1b2a49119`.
- 이전 운영 버전: `48072974-25c4-4e01-8984-1e4043f94d14`.
- 기존 전체 테스트 289개 통과 소스. 배포 전 dry-run 및 실제 배포 성공.

## DB 변경

미적용 목록이 `0008_cashier_accounts.sql` 하나뿐임을 확인하고 D1 복구 지점을 확인한 뒤 적용했다. 추가된 것은 `pos_cashier_username` 유일 인덱스와 마이그레이션 적용 이력이다. 기존 직원·주문·결제·예약·재고 레코드 UPDATE/DELETE 및 신규 운영 계정 생성 없음.

적용 전 명가 범위 전용 cashier_account는 0개였다. 적용 후 인덱스 존재와 미적용 마이그레이션 0개를 읽기 검증했다. 운영 암호·해시·세션 키를 교체하거나 복사하지 않았다. R2 쓰기 없음.

## 운영 검증

[검증 JSON](previews/tableone-round2/production-check-20261214.json)

- /ko, /th, /en, /admin, /cashier, /order, /attendance, /kitchen: 모두 HTTP 200.
- 변경 정적 파일 10개: 모두 HTTP 200, 로컬 소스와 SHA-256 일치.
- orders/fiscal/admin fiscal/statistics/admin cashier-account API: 미로그인 401.
- cashier-session: 미로그인 authenticated=false, who=null, hasAccounts=false.
- 실제 브라우저 /cashier: “관리자로 로그인하세요. 등록된 캐셔 계정이 없습니다.”와 관리자 로그인 링크 확인. 캐셔 입력 폼은 숨겨짐.

[운영 캐셔 화면](previews/tableone-round2/production-cashier-20261214.png)

운영 관리자 로그인 후 결제·환불·계정 생성은 실행하지 않았다. 해당 흐름의 자동 테스트·격리 브라우저 결과는 [2차 보고서](tableone-round2-findings.md)에 있다. 저장된 관리자 암호가 있는 실제 Chrome에서 자동 채움 차단 여부는 여전히 현장 확인 항목이다. 실제 결제·시험 주문·메일·물리 프린터 출력 없음.

관리자는 기존 관리자 로그인 후 같은 도메인의 /cashier로 이동한다. 전용 캐셔 계정을 나중에 쓸 때는 관리자 > 직원 > 캐셔 계정 관리에서 지정한다. 할인·취소·환불 승인 암호 검증은 유지된다.

이 배포 기록의 후속 커밋은 문서·검증 자료만 포함하며, 실행 코드 배포 기준은 위 `76c9091`이다.
