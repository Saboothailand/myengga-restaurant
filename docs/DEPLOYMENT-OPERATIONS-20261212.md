# 관리자 운영·배달 1단계 배포 확인 · 2026-12-12

사용자의 후속 지시 “모두 커밋하고 배포해줘”에 따라 기존 커밋 제한을 해제하고 push·배포했다. 앞선 4차/배달 보고서의 미배포 표기는 최초 완료 시점의 기록이며 이 배포 기록이 최신 상태다.

- 기능 소스: ce14101 (3차 UI 수정 12e1db6 포함).
- GitHub main: 7032a2b → ce14101 push 완료.
- 기존 Worker: m31-myengga. 신규 인프라/암호/세션 키/회사 연결 변경 없음.
- 운영 Version ID: 13bb7abb-8218-4f71-b9f2-210f81bc5ed6.
- 공식 도메인: https://myeong-ga.com. 기존 myengga.m31.app/www 연결 유지.
- 전체 테스트 222개 통과, 엔진 원본 검증 및 배포 직전 dry-run 통과.
- 새 SQL 마이그레이션 없음. 운영 데이터·직원·계정·주문·메일·실제 출력 테스트를 만들지 않음.

## 운영 읽기 검증

| 경로 | HTTP | 결과 |
|---|---:|---|
| `/ko` | 200 | 정상 응답 |
| `/th` | 200 | 정상 응답 |
| `/en` | 200 | 정상 응답 |
| `/admin` | 200 | 정상 응답 |
| `/admin/recipes` | 200 | 정상 응답 |
| `/attendance` | 200 | 정상 응답 |
| `/kitchen` | 200 | 정상 응답 |
| `/cashier` | 200 | 정상 응답 |
| `/order` | 200 | 정상 응답 |
| `/api/admin/import` | 401 | 비로그인 차단 |
| `/api/pos/delivery-config` | 401 | 비로그인 차단 |
| `/api/pos/daily-close` | 401 | 비로그인 차단 |
| `/api/attendance/punch` | 405 | GET 거절, POST 전용 |
| `/delivery-admin.mjs` | 200 | 로컬 SHA-256 일치 |
| `/import-schema.mjs` | 200 | 로컬 SHA-256 일치 |
| `/attendance-self.mjs` | 200 | 로컬 SHA-256 일치 |
| `/finance-admin.mjs` | 200 | 로컬 SHA-256 일치 |
| `/recipe-pdf-export.mjs` | 200 | 로컬 SHA-256 일치 |
| `/fonts/print/noto-sans-myanmar-regular.ttf` | 200 | 로컬 SHA-256 일치 |

인증 전 화면/공개 파일/접근 차단을 읽기로 검증했다. 인증 후 업무 저장은 격리 SQLite·로컬 UI 검증이며 실운영 직원 생성·배달 주문·결제·출퇴근·마감 확정이나 실물 프린터 검수로 간주하지 않는다. 배달 채널/수수료/수수료 VAT와 영업 정책 기본값의 사장님 확인 사항은 기존 기능 보고서 그대로다.

이 문서와 handoff 후속 커밋은 배포 증거만 추가하며 배포된 애플리케이션 소스/자산은 ce14101과 동일하다.
