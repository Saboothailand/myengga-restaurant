# 관리자 헤더·사이드바·테이블 QR UI 정리

운영 화면에서 테이블마다 반복되는 직원 선택칸, 넓은 표의 빈 공간, 과도한 상단 경고, 큰 헤더와 영어 보조 메뉴가 작업 동선을 방해해 화면을 다시 구성했다.

## 변경

- `dist/admin-unified.css`: 데스크톱 헤더를 76px 한 줄로 정돈하고 로고·사이트 링크·검색·언어/테마를 같은 행에 배치. 좁은 화면은 단계적으로 줄바꿈한다. 본문 제목·알림·도구·카드의 왼쪽 기준선을 맞췄다. 사이드바는 매 항목의 큰 테두리를 없애고 현재 메뉴를 강조한다.
- `dist/admin.html`, `dist/admin.js`: 재고·체크리스트 상태를 작은 공통 알림 영역에 배치. 체크리스트는 항목별 상태로 구분한다. 이미지·폰트·버튼·알레르기 강조의 업무 의미는 유지한다. 변경된 CSS/JS URL 버전도 갱신했다.
- `dist/admin-translations.mjs`: 한국어 drawer 제목을 ‘관리 메뉴’로 표시. 사이드바의 오른쪽 영어 보조명은 숨기고 주 메뉴 이름을 선택 언어로 표시한다. 언어 선택의 한국어 / ไทย / English 표기는 유지한다.
- `dist/table-service.mjs`: 기존 주방 화면 코드는 유지하고 테이블 QR 화면을 `table-sessions.mjs`로 분리했다.
- `dist/table-sessions.mjs`, `dist/admin-qr-sessions.css`: 테이블별 상태 카드, 층 필터, 테이블 번호 검색, 실제 상태 기준 요약 수치, 하나의 발급 담당 직원 선택, QR 발급·보기·종료 버튼, QR 모달을 구현했다. 기존 `/api/pos/guest-sessions`의 open/show/close 요청과 80mm 인쇄를 그대로 사용한다. 담당 직원은 신규 발급에만 적용하며 기존 세션 담당자를 임의 변경하지 않는다.
- `dist/qr-session-copy.mjs`: 한국어·영어·태국어 문구를 모았다. 언어 선택 변경 시 UI를 즉시 다시 그린다.

직원이 없어도 서버가 로그인 운영자를 담당자로 쓸 수 있는 기존 동작을 유지한다. 직원 등록 안내는 ‘등록하면 담당자를 지정할 수 있다’는 실제 동작에 맞췄다. 세션 상태를 실제 테이블의 착석/공석 상태로 잘못 표시하지 않는다.

서버 API, 예약·주문·결제·세금·재고·프린터 로직, 운영 직원/주문/세션/설정 자료와 마이그레이션은 변경하지 않았다. 예약 이메일 조사 보고서는 별도 문서 커밋 `518a346`이며 메일 설정을 바꾼 배포가 아니다.

## 확인

- UI 브라우저 검사 **59/59 통과**, JavaScript 오류 0: [browser-check.json](previews/qr-session-redesign/browser-check.json).
- 1393px·768px·390px, 화이트/블랙 6조합에서 테이블 24개, 직원 선택칸 1개, 등록 안내, 버튼 높이 44px, 가로 넘침 없음 확인.
- 층 선택·번호 검색·검색 초기화는 GET 외 쓰기를 하지 않음. 신규 발급의 담당 직원 payload, 종료 확인/취소/확정 동작, QR 모달을 가상 API에서 확인.
- KO/EN/TH 전환과 각 언어 모바일 넘침 없음 확인. 실제 언어별 UI 텍스트를 사용했다.
- 기존 대비 검사 함수로 QR 화면·모달의 대비 기준 미달 0: [contrast.json](previews/qr-session-redesign/contrast.json).
- 공통 UI 영향이 있는 관리자 10개 화면을 화이트·블랙 20조합으로 다시 측정, 기준 미달 0·JS 오류 0: [admin-regression-contrast.json](previews/qr-session-redesign/admin-regression-contrast.json). 측정 소스 해시와 기존 관리자 대비 증거도 갱신했다. 공개·직원 페이지의 기존 파일은 변경하지 않았다.
- 이전 가짜 Element 구현 기반 QR 테스트를 실제 브라우저 증거 기반 회귀 검사로 바꿨다. 관련 소스 변경 시 대비 증거의 해시 검사가 오래된 결과를 차단한다.

화면 검사는 운영 API를 전부 가상 응답으로 대체한 브라우저와 메모리 SQLite fixture에서 수행했다. 캡처의 테이블·직원·세션은 교육용 예시다. 운영 QR 발급·종료, 실제 인쇄와 메일 발송은 하지 않았다.

- 전체 회귀 테스트 `npm test`: **297/297 통과**, 실패·취소·건너뜀 0.
- 배포 사전 검사 `npm run deploy:check`: 통과.

## 캡처

| 화면 | 파일 |
|---|---|
| 변경 전 | [데스크톱](previews/qr-session-redesign/before-desktop.png) |
| 변경 후 화이트 | [1393px](previews/qr-session-redesign/after-white-1393.png) · [768px](previews/qr-session-redesign/after-white-768.png) · [390px](previews/qr-session-redesign/after-white-390.png) |
| 변경 후 블랙 | [1393px](previews/qr-session-redesign/after-black-1393.png) · [768px](previews/qr-session-redesign/after-black-768.png) · [390px](previews/qr-session-redesign/after-black-390.png) |
| 활성 세션 | [담당자·만료 시각](previews/qr-session-redesign/active-sessions.png) |
| QR 모달 | [발급·인쇄 화면](previews/qr-session-redesign/qr-dialog.png) |
| 영어 | [PC](previews/qr-session-redesign/language-en.png) · [모바일](previews/qr-session-redesign/language-en-mobile.png) |
| 태국어 | [PC](previews/qr-session-redesign/language-th.png) · [모바일](previews/qr-session-redesign/language-th-mobile.png) |

배포 후 확인 주소: `https://myeong-ga.com/admin?section=service`. 관리자 로그인 후 새로고침한다.

## 운영 배포 확인

- UI 소스 커밋: `86a0fc1`. 조사 문서 커밋 `518a346`과 함께 main에 push했다.
- Worker 버전: `127b215b-8b96-401f-a90e-75ca1f267340`. 기존 m31-myengga와 도메인을 그대로 사용했다.
- 2026-12-17 운영 읽기 조회: 관리자·캐셔·한국어 홈·사업계획 `/plan` 모두 HTTP 200. `/plan`은 외부 주소로 이동하지 않는다.
- 변경 정적 파일 7개가 운영 응답과 로컬 파일의 SHA-256 기준으로 전부 일치한다. 인증 없는 관리자 세션 API는 HTTP 401로 보호된다.
- 예약 이메일 설정은 변경하지 않았고 `/api/booking-config`의 `ready:false`는 유지된다.
- 운영 데이터 쓰기·실제 메일 발송·실제 QR 발급/종료는 수행하지 않았다.
- 세부 증거: [production-verification.json](previews/qr-session-redesign/production-verification.json).
