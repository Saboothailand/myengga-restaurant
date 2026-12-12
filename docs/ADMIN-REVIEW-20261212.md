# 관리자 화면 수정 결과 · 2026-12-12

> 후속 상태: 사장님의 추가 승인으로 2026-12-12 운영 배포를 완료했습니다. 아래 미배포 표기는 배포 전 검토 당시의 기록입니다. [배포·운영 확인 결과](DEPLOYMENT-PUBLIC-ADMIN-20261212.md)를 참조하세요.

상태: **수정·검증 후 커밋까지만 진행. push·배포하지 않았습니다.** 이번 변경이 운영 `myeong-ga.com`에 반영됐다는 의미가 아닙니다. 공개 사이트 결과는 [공개 사이트 보고서](PUBLIC-SITE-REVIEW-20261212.md)에 따로 정리했습니다. 구현 커밋: `abe807a9b26648b8b3d889f2aae078611f7b1169`. 보고서는 별도 후속 문서 커밋으로 기록합니다.

## 항목별 결과

관련 파일·함수·API·테이블을 조사해 먼저 보고한 뒤 수정했습니다. 별도 DB 테이블이나 서비스는 만들지 않았습니다. 주문·주방 인쇄·정산·백업 저장·복원·예약 저장/전송 로직은 변경하지 않았습니다.

| 항목 | 수정/확인 파일 · 함수 · API · 테이블 | 결과 | 3개 언어 |
|---|---|---|---|
| 기본 UI | `admin.html`, `recipes-admin.html`, `admin-readable.css`, 기존 `theme.js` | 첫 기본값 white. 두 화면이 `myengga-admin-color-theme`를 함께 사용하며 사용자가 고른 white/black은 유지. 어두운 글자·연한 버튼·단어 단위 줄바꿈·모바일 정렬 정리. 공개 사이트 테마와 분리 | 공통 스타일, 기존 테마 번역 유지 |
| 1 영업시간 | `business-hours-admin.mjs`의 `hoursEditor`, `business-hours.mjs`, `admin.js`, `validation.mjs`, `seo.mjs`, `worker.mjs`; `PUT /api/admin/document`, `GET /api/public/site`, `GET /api/booking-config`; D1 `documents`의 `site.settings.businessHours` | 요일별 시작/종료·선택 브레이크·마지막 주문·요일 휴무·특정 날짜 휴무. 공개 표시·예약 선택·JSON-LD가 같은 데이터 읽음. 저장 형식 검증. 기존 문서 버전/복원 사용 | 한국어·영어·태국어 모두 |
| 2 빈 항목 | `admin.js`의 `settings`, `admin-translations.mjs`; 같은 `documents.site.settings` | 개인정보 이메일·Search Console 코드가 비면 입력 필요 표시, 입력하면 표시 해제. 임의 값 미입력 | 모두 |
| 3 favicon | `worker.mjs` `/favicon.ico`, `seo.mjs`, `site-content.js`, 생성 ICO/PNG, 각 HTML | 설정 아이콘 연결. 설정이 없거나 기본 SVG면 기본 금색 名 ICO 응답. 32px PNG와 180px Apple 아이콘 연결. 공개 작업 D2와 같은 구현 | 공통 자산 |
| 4 반복 안내 | `admin.js`의 `render`, `admin.html`의 `.admin-help-footer` | orders/kitchen/manuals 화면에만 표시 | 기존 안내 번역 유지 |
| 5 언어 섞임 | `admin-translations.mjs`, `admin-i18n.mjs`, `recipes-admin.html`; 기존 `table-service.mjs` UI | Table QR sessions·Kitchen orders·대기/인쇄 완료/빈 목록·손님 주문·QR 세션 열기 및 관련 버튼 번역. 영어 원문 key도 한국어로 변환. 의도된 Staff 등 보조 이중 표기 유지 | 모두 |
| 6 예약 연도 | `reservation-admin.mjs`, `admin-display.mjs`의 `reservationYears`, `server/reservation-calendar.mjs`; `GET /api/admin/reservation-calendar`; D1 `reservations` | 방콕 기준 올해 ±2년 + 실제 활성 예약 데이터의 모든 연도. 연도 조회는 읽기 전용. 예약 저장/전송 변경 없음 | 숫자 공통, 기존 연도 번역 유지 |
| 7 백업 시각 | `backups-admin.mjs`, `admin-display.mjs`의 `bangkokTimestamp`, `admin-translations.mjs`; 기존 백업 조회 API | 목록·상세·이력·보관 시각을 Bangkok YYYY-MM-DD HH:mm으로 표시. scheduled → 자동 백업/Automatic backup/สำรองข้อมูลอัตโนมัติ. UTC 저장값 유지 | 모두 |
| 8 레시피 통일 | `recipes-admin.html`, `admin-readable.css`, 공통 `admin-i18n.mjs` | 관리자와 동일한 19개 메뉴 연결. 코스/세트·QR·주방·정산·사이트·매뉴얼 포함. 공통 테마 키 및 언어 선택. 레시피/집계/재료/소스·육수/보관함 내부 기능 유지 | 공통 메뉴 모두 |
| 9 주문 첫 오류 | `order.mjs`의 `load`/`report`; 기존 `GET /api/pos/config`, 직원 로그인 API | 첫 설정 조회의 401/403을 로그인 실패 문구로 보여 주지 않음. 실제 로그인 실패 후 오류 표시는 유지. 인증 허용 범위는 그대로 | 기존 주문 화면 언어 유지. 신규 문구 없음 |
| 9 캐시어 | `server/pos-api.mjs`의 `operator`, `server/pos-auth.mjs`의 `staff` | `/cashier`는 직원 cashier/manager 세션, `/admin`은 관리자 세션으로 분리. 관리자 전용 `/api/admin/pos/...` 경로와 다름. 요청대로 **수정하지 않음** | 보고만 |
| 10 로그인 보안 | `admin.html`, `admin.js`, 기존 `server/auth.mjs`, `dal.mjs`; `/api/auth/password`, D1 `rate_limits` | 공개 admin 아이디 안내 삭제. 주문받기/캐시어 링크는 로그인 성공 후 표시. 로그인 실패는 아이디/비밀번호를 구분하지 않는 기존 문구. IP/일자 기반 900초 창당 5회 제한이 이미 있어 유지 | 모두 |

개인정보 문의 이메일이 비어 있으면 공개 개인정보 페이지는 기존 대표 전화 `+66 (0)2 229 4658`의 전화 링크를 표시합니다. 빈 이메일 문자열이나 임의 이메일을 공개하지 않습니다. 사장님이 이메일을 입력하면 기존 연락처 적용 기능이 해당 메일 링크로 표시합니다.

## 11번 현황 보고 · 기능 추가하지 않음

운영 집계는 2026-12-12 읽기 전용 조사 결과입니다. 테스트는 운영 자료를 덮어쓰지 않고 로컬 fixture에서 수행했습니다.

| 확인 요청 | 조사 결과 | 다음에 필요한 일 |
|---|---|---|
| 직원 0명 / CSV 일괄 등록 | HR 직원 레코드는 0명. 직원 CSV 다운로드는 있으나 CSV **가져오기** 기능은 확인되지 않음. `hr-admin.mjs`/직원 API 확인. 단, 주문 전용 `order_account`는 501개로 HR과 별개이므로 직원 0명이 주문 로그인 불가를 뜻하지 않음 | 실제 직원코드·이름·역할을 기존 직원 등록/주문 계정 연결에서 등록. 향후 CSV는 미리보기·코드 중복 검증·역할 확인·버전 기록을 포함해 별도 구현 제안. 이번에는 구현 안 함 |
| 레시피 134개 미작성 / CSV·MD | 실제 recipe/prep 저장 레코드가 0개. 화면의 미작성 항목은 메뉴·기본 목록이며 완성된 레시피 134건이 저장된 상태가 아님. `recipes-admin.mjs`/`server/recipes.mjs`에 CSV/MD 일괄 가져오기 기능 없음 | M-코드/메뉴·재료 ID·단위·파트·버전 매칭을 미리 검증하는 가져오기 화면을 향후 추가 제안. 원가/확정 버전을 임의로 생성하지 않음 |
| 코스·세트 11개 검토 시안 | `admin-promotions.mjs`, `server/promotions-preview.mjs`에서 관리자 검토/인쇄용. 실제 주문 카탈로그/공개 메뉴 가격과 별개. 기존 공개 검토 미리보기 설정도 변경하지 않음 | 사장님의 최종 구성·가격·선택 옵션·기간 승인, 공개 메뉴와 주문 카탈로그의 일관된 상품/옵션 연결, 합계·인쇄 검증 필요. 단순 상태 전환 버튼만으로 운영 상품이 되는 구조는 아님 |
| Resend 테스트 발송 기능 | 키/발신·수신 주소 저장 UI, 실제 예약 알림·확정, 실패한 발송의 재시도는 있음. **별도의 테스트 이메일 보내기 기능은 없음** | 이번에는 실제 발송하지 않았음. 설정값 존재는 발신 도메인 권한/전달 성공의 증거가 아님. 이전 권한 오류가 해결됐다고 판단하지 않음 |

## [사장님 확인]

1. 11:00–22:00 / 연중무휴는 지정된 자리표시값입니다. 실제 요일별 시간·브레이크·마지막 주문·휴일을 확인해 입력해야 합니다.
2. 개인정보 문의 이메일과 Google 소유권 인증 코드는 사장님이 입력합니다.
3. 직원 명단과 실제 역할, 일괄 등록 필요 여부.
4. 기존 레시피 CSV/MD 자료의 형식과 재료 매칭 기준.
5. 코스·세트 11개 최종 구성/가격/공개 여부.
6. 예약 이메일 발신 권한을 복구한 뒤 실제 발송 검증할 시점. 이번 작업에서는 발송하지 않았습니다.
7. 외부 사진 교체/분류/사진 필요 품목 등은 공개 사이트 보고서 목록 참조.

## 검증 결과와 한계

- `npm test`: **193개 통과, 실패 0개**. 로그: 로컬 `output/review-final-tests.log`.
- 추가 6개 점검: 요일/휴식/라스트오더/휴무 날짜/방콕 과거 시간, 메뉴 사진·옵션 가격, 3개 언어 SSR, 개인정보 언어 분리/404/출처, 관리자 언어·시각·연도, 모든 예약 진입 페이지의 공통 시·분 컨트롤. `output/review-targeted-tests.log`.
- `npm run build:engines`: 보존 원본 해시 검증 성공.
- `npm run deploy:check`: dry-run 성공. 배포 실행 아님.
- 로컬 `PUT /api/admin/document`로 시간 설정 저장 → 공개 설정/예약 설정의 같은 값 확인 → 원래 로컬 site 설정 복원. 운영 D1 변경 없음.
- 로컬 390px: 흰색 기본/진한 글자/줄바꿈, 입력 필요 표시, 태국어 요일 편집기, 레시피 공통 19개 메뉴·테마·언어, 메뉴 111개와 준비 카드 4개, 예약 분 00·30만 표시, 개인정보 영어 article 1개 확인. 해당 화면 좌우 넘침 없음.
- 보고만 요청된 항목을 새 기능으로 구현하지 않았습니다. 실제 운영 계정 로그인을 시도하거나 예약 메일을 보내거나, 물리 주방 프린터/직원 급여 처리로 검증하지 않았습니다.
- 하지 못해 임의로 미룬 구현 항목은 없습니다. 운영 메일 전달, 직원/레시피 실제 등록, 프로모션 공개, 외부 사진 사용 결정과 배포는 사장님 확인 범위로 남깁니다.

## 확인할 주소

먼저 로컬 `http://127.0.0.1:8147`에 아래 경로를 붙여 확인합니다. 운영 주소는 **향후 배포 후** 확인할 주소입니다.

| 화면 | 주소 |
|---|---|
| 관리자·로그인 | https://myeong-ga.com/admin |
| 예약 | https://myeong-ga.com/admin?section=bookings |
| 주문 | https://myeong-ga.com/admin?section=orders |
| 코스·세트 | https://myeong-ga.com/admin?section=promotions |
| 차림표·가격 | https://myeong-ga.com/admin?section=menu |
| 테이블 / QR / 주방 | https://myeong-ga.com/admin?section=tables · https://myeong-ga.com/admin?section=service · https://myeong-ga.com/admin?section=kitchen |
| 정산 / 출퇴근 / 직원 / 급여 | https://myeong-ga.com/admin?section=sales · https://myeong-ga.com/admin?section=attendance · https://myeong-ga.com/admin?section=employees · https://myeong-ga.com/admin?section=payroll |
| 방문 기록 / 페이지 / 배너 / 활동 | https://myeong-ga.com/admin?section=stats · https://myeong-ga.com/admin?section=pages · https://myeong-ga.com/admin?section=hero · https://myeong-ga.com/admin?section=magazine |
| 설정 / 백업 / 매뉴얼 | https://myeong-ga.com/admin?section=settings · https://myeong-ga.com/admin?section=backups · https://myeong-ga.com/admin?section=manuals |
| 레시피 관리자 | https://myeong-ga.com/admin/recipes |
| 주문받기 / 캐시어 | https://myeong-ga.com/order · https://myeong-ga.com/cashier |
| 공개 홈 | https://myeong-ga.com/ko · https://myeong-ga.com/th · https://myeong-ga.com/en |
| 공개 영업시간 | https://myeong-ga.com/ko/contact · https://myeong-ga.com/th/contact · https://myeong-ga.com/en/contact |
