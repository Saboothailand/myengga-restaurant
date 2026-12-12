# 5차 다듬기·아이 동반 주문 요청 운영 배포

2026-12-12 (Asia/Bangkok). 사장님 후속 지시 ‘푸쉬하고 배포해’에 따라 push·배포 완료.

- 5차 기능: 5c13f85.
- 아이 동반 요청 및 배포 대상 소스: 07763e258ef5ed8694d2c5f13d06427cba4c13e5.
- GitHub main: 550e7ff → 07763e2 push 완료.
- 기존 Worker m31-myengga 운영 Version ID: 2a307265-ad5d-419f-a846-14d334e92570.
- 도메인: https://myeong-ga.com, 기존 myengga.m31.app/www 연결 유지.
- 전체 자동 테스트 227개 통과, 실패 0. npm run deploy:check 통과.
- 마이그레이션/운영 DB 수정/인증 정보 변경 없음. 운영 테스트 주문·출퇴근·직원·결제·이메일·실제 인쇄를 만들지 않았다.

## 반영 내용

- 출퇴근 전용 입력 이름, new-password, 숫자 키패드, 초기/복귀 입력 초기화.
- 배달 채널 메뉴 한 줄 표·분류·검색·선택 일괄 판매 설정.
- 관리자 미확인 표기와 직원 미얀마어 표기.
- 유아 의자, 어린이 식기, 아이 음식 먼저, 안 맵게, 덜 뜨겁게, 잘게 잘라 주세요. KO/TH/EN/MY. 음료·주류에는 서비스 요청 3개만 제공. 기존 주문/배달 요청과 주방 티켓 흐름 사용.

## 운영 읽기 검증

- /ko, /th, /en, /admin, /order, /attendance, /kitchen, /cashier: 모두 HTTP 200.
- /attendance.html, /attendance-self.mjs, /delivery-admin.mjs, /admin.css, /admin-translations.mjs, /hr-admin.mjs, /menu-requests.mjs: HTTP 200, 배포 소스와 SHA-256 일치.
- /api/pos/delivery-config: 비로그인 HTTP 401 유지.

실제 저장된 Chrome 로그인 자동 채움 재현은 네이티브 Chrome 연결 실패로 여전히 미검증이다. 로컬 내장 브라우저의 초기/새로고침 빈 칸과 자동 테스트는 확인했으며 이를 Chrome 비밀번호 관리자 검증으로 간주하지 않는다. 아이 요청의 주문 저장/주방 티켓 4개 언어 전달은 격리 fixture로 검증했으며 운영 실주문/실물 출력 검증은 아니다.

이 문서의 후속 커밋은 배포 증거만 추가한다. 배포 애플리케이션 소스는 07763e2와 동일하다.
