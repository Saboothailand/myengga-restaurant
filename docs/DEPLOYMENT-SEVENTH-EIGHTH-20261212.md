# 명가 7·8차 배포 검증 · 2026-12-12 (Asia/Bangkok)

최종 사용자 지시: 두 단계를 모두 마친 뒤 push·배포.

- 기존 origin/main에 push: `0fe4c62..1567a28`.
- 함께 반영한 기능 커밋: `e51f761`(6차 요청·알레르기), `1c64f06`(7차), `1567a28fd757939235497b4cf04ab13ef3d737b5`(8차).
- Worker: 기존 `m31-myengga`.
- Cloudflare 운영 Version: `f23f8b85-6666-45b3-8bd4-fb841359ba1a`.
- 도메인: `myeong-ga.com`, `www.myeong-ga.com`, 기존 `myengga.m31.app`.
- 기존 백업 cron UTC20:15 유지, 예약 전날 알림 cron UTC08:00(태국15:00) 추가.
- SQL migration 없음. 운영 fixture 자료 입력 없음. 실제 시험 메일/외부 메시지 발송 없음.

검증:

- `npm test`: 240/240 통과, 실패 0 (`.local/eighth-full-final.log`). 이후 작은 UI 연결 수정의 관련 검사 8/8 통과 (`.local/eighth-last-core.log`).
- 구문 검사, git diff --check, 최종 `npm run deploy:check` 통과.
- 실제 HTTP GET: `/ko`, `/th`, `/en`, `/admin`, `/attendance`, `/checklists`, 세 언어 privacy 모두 200.
- 비로그인 `/api/admin/workforce`, `/api/admin/checklists`, `/api/admin/customers`, `/api/admin/stock` 모두 401.
- 운영 `eighth-admin.mjs`, `checklists-self.mjs`, `operations-admin.mjs`, `attendance-self.mjs`, `admin.js` 바이트가 검증한 로컬 파일과 일치.
- 실제 브라우저: 로컬 관리자 근무표/체크리스트 편집창/고객 목록/좌석 입력, 운영 `/checklists`와 `/attendance` 정상 렌더 확인. 저장하거나 로그인 시험하지 않았다. 운영 출퇴근은 빈 자격정보와 내 근무표 버튼, 체크리스트 링크 표시 확인.

실제 80mm 프린터·운영 직원 인증·실제 메일 전달은 시험하지 않았다. 직원·좌석·공급처·단가·확정 레시피 등 운영 자료를 넣어야 관련 집계가 채워진다. 기본값/한계/LINE·카카오 근거는 각 단계 보고서 참조.

이 문서의 후속 커밋은 보고서만 추가한다. 운영 코드 버전의 기준 커밋은 `1567a28`이다.
