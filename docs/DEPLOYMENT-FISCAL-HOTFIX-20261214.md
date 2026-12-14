# POS 영수증 사용 해제 긴급 수정 배포 · 2026-12-14

후속 사용자 지시 “푸쉬 베포해줘”에 따라 커밋 전용 제한을 변경해 기존 서비스에 push·배포했다.

- 배포 소스: `90e3086`.
- GitHub `origin/main` push 성공. 사전 fetch에서 충돌 없음.
- 기존 Worker `m31-myengga`의 새 운영 버전: `f43b8ee5-cca4-486d-bd03-f2e9875813ea`.
- 이전 운영 버전: `a3a09b8a-2f8b-4604-bd00-c4e1b2a49119`.
- 기존 회사·D1/R2·도메인·비밀 설정·cron 유지. 새 migration 없음.
- 전체 테스트 297개 통과 소스이며 이번 배포 사전 dry-run과 실제 배포 성공.

## 운영 확인

[읽기 검증 JSON](previews/fiscal-hotfix/production-check-20261214.json)

- /ko, /th, /en, /admin, /cashier, /order, /attendance, /kitchen 모두 200.
- 변경된 정적 파일 6개 모두 200 및 로컬 SHA-256 일치.
- 비로그인 orders/fiscal/admin fiscal/statistics/admin cashier-account API 모두 401.
- 비로그인 cashier-session은 authenticated=false, who=null.

운영 D1/R2 직접 조회·쓰기, 설정 저장, 문서 발행/취소/환불, 계정 변경, 실제 결제 및 메일 전송은 수행하지 않았다. 운영 관리자 로그인 후 끄기 저장까지 시험한 것은 아니다. 로컬 검증은 [긴급 수정 보고서](tableone-hotfix-fiscal-findings.md).

## 지금 운영에서 할 일

관리자 > 사이트 설정 > POS 영수증·세금 설정에서 **POS 영수증 사용 = 사용 안 함 → 해당 카드 저장 → 저장됨 확인**. T1 접두어는 변경하지 않는다. 새로 열어 사용 안 함 상태가 유지되는지 확인하고 캐셔를 새로 연다. 기존 R/F 문서·번호는 보존한다.

배포는 완료됐지만 운영 POS 설정은 이번에 자동으로 끄지 않았다. 새 세금계산서 발행을 멈추려면 위 저장이 필요하다. 별도로 승인한 시험 주문에만 일반 결제 기록을 확인하고 새 R/F 번호가 생기지 않는지 검증한다.

후속 기록 커밋은 문서·검증 JSON만 포함하며 실행 코드의 배포 기준은 위 `90e3086`이다.
