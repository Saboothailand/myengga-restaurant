# 명가 Codex 이어서 작업

먼저 `CODEX_HANDOFF.md`, `docs/WORKFLOW-QA-20261130.md`, `README.md`를 읽는다.

- 이 저장소는 기존 명가 사이트다. 다른 식당/회사로 복제하거나 새 Worker/D1/R2/결제 계정을 만들지 않는다.
- 운영 연결은 `wrangler.json`에 있다. 운영 비밀 값은 Cloudflare에 남아 있으며 설치 패키지에는 없다. 관리자 암호/세션 키를 재생성하거나 바꾸지 않는다.
- 운영 직원·예약·급여·주문을 테스트 자료로 덮어쓰지 않는다. 기능 검증은 SQLite fixture 또는 `wrangler.local.json`의 로컬 D1/R2에서 수행한다.
- 현재 주문 인증은 주문 전용 개인 계정 로그인 → 층 → 테이블 → 메뉴 → 바구니 접수다. 기기 등록은 비활성(`ORDER_DEVICE_REQUIRED=false`), 기존 이력만 보존한다. 일반 직원에게 관리자/캐시어 권한을 주지 않는다.
- 자료 삭제는 소프트 삭제/이전 버전 보존. 주문 수정·취소는 승인과 감사 이력을 유지한다. 저장/삭제 확인창과 성공·실패 알림을 유지한다.
- `server/vendor/` 원본 스냅샷을 임의로 편집하지 않는다. `npm run build:engines`가 원본 해시를 검증한다. 새로운 원본을 채택할 때는 출처와 검증 근거를 함께 갱신한다.
- 프로젝트 내부 도구만 사용: `npm ci`, `npm run setup:local`, `npm run dev`, `npm test`, `npm run deploy:check`, `npm run deploy`.
- `.dev.vars*`, `.local/`, `.wrangler/`, 로컬 DB/백업/직원 사진, 토큰은 커밋·패키징하지 않는다.
- 현재 테스트 한계와 실제 완료 증거를 구분해서 기록한다. 테스트 개수만으로 모든 UI 검증을 완료했다고 말하지 않는다.

같은 작업공간의 상위 AGENTS.md/설치 지침이 있으면 함께 적용한다. 이 파일은 새 컴퓨터에서도 이 저장소의 작업 맥락을 제공한다.

현재 운영 주문 로그인은 `ORDER_LOGIN_MODE=numbered`입니다. `0001`–`0500` 및 공용 `staff` 총 501개 주문 전용 계정은 `pos_records`의 `order_account`에 PBKDF2 해시로 저장합니다. HR 직원 등록·재직/퇴사 상태와 별개이며 관리자/캐시어 권한을 부여하지 않습니다. 기존 공용 계정 모드는 코드에만 보존합니다. 계정 일괄 생성은 `scripts/prepare-order-accounts.mjs`로 해시 SQL을 준비하고 명가 회사/사이트의 중복 여부 확인 후 1회 반영합니다. 기존 계정·비밀번호를 덮어쓰거나 이 SQL을 커밋/배포 패키지에 포함하지 않습니다.
