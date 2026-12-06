# 명가 주문 저장 · 주방 화면 · 80mm 인쇄 현황 조사

- 조사일: 2026-12-06 (Asia/Bangkok).
- 조사 대상: 명가 레포 `outputs/myeongga-design`, 기준 커밋 `b459d14978c4ada28704c22d7898b9775cbdc5bd`.
- 방법: 추적 파일의 설정·소스·마이그레이션을 읽고 검색했다. 아래 `경로:줄`은 이 레포 기준이다. 실행 결과가 아니라 코드로 확인한 동작은 그렇게 구분했다.
- 범위: 이 보고서만 추가한다. 애플리케이션 코드·DB·설정 변경, push, 배포, build, tsc, 테스트 실행은 하지 않는다. 운영 API도 호출하지 않았다. 카탈로그 GET조차 식별자 보정 저장을 할 수 있어 읽기 요청을 운영 검증으로 사용하지 않았다. 근거: [server/pos-catalog.mjs:6–7](../../server/pos-catalog.mjs#L6).
- 한계: 운영 배포와 로컬 HEAD의 일치 여부, 실제 D1 데이터·적용 마이그레이션·비밀값 설정 여부, DNS, 주방 PC·드라이버·실제 인쇄 성공 여부는 **확인 못 함**. 아래 정적 메뉴 집계는 운영 DB 집계가 아니다.

## 핵심 결과

| 항목 | 현재 코드에서 확인한 상태 | 근거 |
| --- | --- | --- |
| 주문 저장 | D1 기반 직원·손님 테이블 주문이 이미 있다. 명가 Worker 안의 commerce 엔진을 사용한다. | [server/pos-api.mjs:139–147](../../server/pos-api.mjs#L139), [server/pos-dal.mjs:37–39](../../server/pos-dal.mjs#L37), [server/web-commerce.mjs:8–10,40–45](../../server/web-commerce.mjs#L8) |
| 손님 진입 | 테이블별 서명 QR → `/table-order` → 테이블에 묶인 주문이다. 일반 `/ko/menu` 차림표와 별개다. | [server/pos-service.mjs:24–37,55–74](../../server/pos-service.mjs#L24), [dist/order.mjs:30–42](../../dist/order.mjs#L30), [server/seo.mjs:24](../../server/seo.mjs#L24) |
| 주방 화면 | 관리자와 캐시어에 주방 목록·5초 갱신이 있다. 새 주문의 자동 인쇄 버튼 실행은 없다. | [dist/admin.js:328–341](../../dist/admin.js#L328), [dist/cashier.mjs:22–24](../../dist/cashier.mjs#L22), [dist/table-service.mjs:93–146](../../dist/table-service.mjs#L93) |
| 주방 접수 시점 | 새 주문은 pending으로 저장되고, 캐시어 confirm 때 주방 티켓이 만들어진다. 손님 주문 접수 직후 발행과는 다르다. | [server/pos-api.mjs:146–147,162–168](../../server/pos-api.mjs#L146), [server/pos-service.mjs:81–100](../../server/pos-service.mjs#L81) |
| 80mm | 브라우저 수동 인쇄에 80mm CSS가 있다. 장치용 큐는 별도로 있지만 큐 응답 용지는 A5이며 서버 HTML도 80mm 설정이 없다. | [dist/table-service.mjs:4–22](../../dist/table-service.mjs#L4), [server/kitchen-print.mjs:22–31,56–68](../../server/kitchen-print.mjs#L22) |
| 4개 언어 | 메뉴에는 번역 자원이 있으나 주문 저장 시 사용하는 기본 카탈로그에는 영어 이름이 빠진다. 인쇄는 한 언어 우선순위로 출력한다. | [server/pos-catalog.mjs:6,12,16–18,29–32](../../server/pos-catalog.mjs#L6), [server/pos-api.mjs:83,146,157](../../server/pos-api.mjs#L83), [dist/table-service.mjs:64–76](../../dist/table-service.mjs#L64) |

## 1. 레포와 배포

### 프레임워크·버전·패키지 매니저

| 질문 | 확인 내용 | 근거 |
| --- | --- | --- |
| 프레임워크 | Next.js·Astro 기반이 아니라 `dist`의 HTML/CSS/브라우저 JS와 직접 작성한 ES module Worker 라우터다. 자체 코드의 프레임워크 버전은 별도 표기가 없다. | [package.json:4–23](../../package.json#L4), [wrangler.json:4,8–11](../../wrangler.json#L4), [server/worker.mjs:21–63](../../server/worker.mjs#L21) |
| 도구 버전 | 선언 버전: Wrangler 4.165.0, esbuild 0.28.2, @noble/hashes 2.4.0, qrcode-generator 1.4.4. Node 요구 버전 ≥22.13.0. | [package.json:14–23](../../package.json#L14) |
| 패키지 매니저 | npm scripts와 package-lock.json(lockfileVersion 3)을 사용한다. 실제 배포 시 설치된 npm 버전은 **확인 못 함**. | [package.json:4–12](../../package.json#L4), [package-lock.json:3,7–17](../../package-lock.json#L3) |
| 배포 위치 | Cloudflare Workers + 정적 assets + D1 + R2 설정이다. Vercel/Pages 전용 배포 설정은 추적 설정 파일 검색에서 찾지 못했다. 실제 최신 배포 상태는 **확인 못 함**. | [wrangler.json:2–32](../../wrangler.json#L2) |

### 배포 설정 내용 요약

활성 설정 파일은 `wrangler.json`이다. 계정·DB UUID와 환경 변수 값은 이 보고서에 옮기지 않았다.

| 설정 | 내용 | 근거 |
| --- | --- | --- |
| Worker | `m31-myengga`, 진입점 `server/worker.mjs`, compatibility_date 2026-11-01, workers_dev 활성, preview_urls 비활성 | [wrangler.json:2–7](../../wrangler.json#L2) |
| Assets | 디렉터리 `dist`, 바인딩 `ASSETS`, `run_worker_first: true` | [wrangler.json:8–11](../../wrangler.json#L8) |
| 도메인 | `myengga.m31.app` custom_domain, zone `m31.app` | [wrangler.json:13–18](../../wrangler.json#L13) |
| D1 | `DB` → `m31-myengga`, migrations 디렉터리 `migrations` | [wrangler.json:20–25](../../wrangler.json#L20) |
| R2 | `MEDIA` → `m31-myengga-media` | [wrangler.json:28–32](../../wrangler.json#L28) |
| 기타 | vars, cron `15 20 * * *`, observability 활성, nodejs_compat | [wrangler.json:34–52](../../wrangler.json#L34) |

`myeong-ga.com`은 추적 텍스트 파일 전체 검색에서 찾지 못했다. 레포에서 확인한 custom domain은 위 한 개다. Cloudflare 대시보드·DNS·외부 리디렉션 설정에서 두 번째 도메인을 연결했는지는 **확인 못 함**. 근거 및 검색 기준점: [wrangler.json:13–18](../../wrangler.json#L13), [server/worker.mjs:21–36](../../server/worker.mjs#L21).

### 언어 라우팅

- `/ko`, `/th`, `/en`을 Worker가 `localizedPage`로 전달한다. SEO 렌더러가 home/menu/menu category/magazine/article/privacy/contact/terms/menu-book을 구분한다. 지원하지 않는 locale 하위 경로는 404다. 근거: [server/worker.mjs:29–36](../../server/worker.mjs#L29), [server/seo.mjs:5,21–24](../../server/seo.mjs#L5).
- `/menu`, `/index.html` 등 기존 경로는 기본 Thai 경로로 리디렉션한다. 주문·캐시어·관리자는 locale와 별도인 `/order`, `/table-order`, `/cashier`, `/admin`이다. 근거: [server/worker.mjs:36,58–59](../../server/worker.mjs#L36).
- 장치 인쇄와 POS API는 locale 분기보다 먼저 처리한다. Next.js middleware 같은 별도 계층은 활성 파일 검색에서 찾지 못했다. 근거: [server/worker.mjs:27–35](../../server/worker.mjs#L27), [package.json:14–23](../../package.json#L14).

### 환경 변수 이름 목록 — 값 제외

| 구분 | 이름 | 근거 |
| --- | --- | --- |
| Wrangler vars에 선언 | APP_ORIGIN, COMPANY_ID, OWNER_EMAIL, MYEONGGA_COMMERCE_ENGINE, ORDER_DEVICE_REQUIRED, STAFF_USERNAME, ORDER_LOGIN_MODE | [wrangler.json:34–41](../../wrangler.json#L34) |
| 리소스 바인딩 | ASSETS, DB, MEDIA | [wrangler.json:8–11,20–32](../../wrangler.json#L8) |
| 인증·암호화 코드 참조 | ACCOUNTS_SESSION_WRAP_KEY, ADMIN_PASSWORD_HASH, STAFF_PASSWORD_HASH | [server/auth.mjs:5,12,18–23](../../server/auth.mjs#L5), [server/pos-auth.mjs:8,21–28,64](../../server/pos-auth.mjs#L8) |
| 장치 인쇄 코드 참조 | KITCHEN_PRINT_DEVICE_KEY | [server/kitchen-print.mjs:11,19,39](../../server/kitchen-print.mjs#L11), [server/pos-service.mjs:119](../../server/pos-service.mjs#L119) |
| 이메일 코드 참조 | RESEND_API_KEY | [server/mail-secret.mjs:5](../../server/mail-secret.mjs#L5) |
| 로컬 실행 참조 | LOCAL_ADMIN | [server/auth.mjs:10](../../server/auth.mjs#L10), [server/pos-auth.mjs:8](../../server/pos-auth.mjs#L8), [server/pos-dal.mjs:4](../../server/pos-dal.mjs#L4) |
| 도구 실행용 참조 | WRANGLER_LOG_PATH (사이트 런타임 설정과 별개) | [scripts/wrangler.mjs:7](../../scripts/wrangler.mjs#L7) |

위는 선언·사용 이름이지 운영 secrets 설치 완료 목록이 아니다. 실제 설정 여부는 **확인 못 함**. `.dev.vars`, `.local` 등 비밀·로컬 파일은 조사·복사하지 않았다. 근거: [.gitignore:1–7,15–16](../../.gitignore#L1).

## 2. 데이터 저장소와 서버 API

### 저장 구조

| 저장소/계층 | 용도·구조 | 근거 |
| --- | --- | --- |
| D1 문서 | `documents`에서 site/menu/magazine을 읽고, 없으면 ASSETS의 JSON seed로 대체한다. 문서 변경은 revision과 감사 이력을 남긴다. | [server/dal.mjs:4–9](../../server/dal.mjs#L4), [migrations/0001_site.sql:1–2](../../migrations/0001_site.sql#L1) |
| D1 예약·통계 | reservations, mail_jobs, daily_visits, rate_limits 등이 있다. 예약은 주문과 다른 저장 경로다. | [migrations/0001_site.sql:3–6](../../migrations/0001_site.sql#L3), [server/dal.mjs:12–34](../../server/dal.mjs#L12) |
| D1 POS | `pos_records`의 company/site/kind/id + JSON body에 직원·층·테이블·주문 등 저장. revision·감사 계층이 있다. | [server/pos-dal.mjs:4,7–30](../../server/pos-dal.mjs#L4), [migrations/0003_pos_engine.sql:7–20,61–74,112–117](../../migrations/0003_pos_engine.sql#L7) |
| Commerce | 같은 `env.DB` 안에 carts/cart_lines, shop_orders/order_items, products/variants/site_products 등을 사용한다. 주문 저장은 활성 commerce adapter로 분기한다. | [server/pos-dal.mjs:37–39](../../server/pos-dal.mjs#L37), [server/web-commerce.mjs:8–10,29–45](../../server/web-commerce.mjs#L8), [migrations/0004_web_commerce.sql:5–6,25,27,32–33,37](../../migrations/0004_web_commerce.sql#L5) |
| 주방 티켓 | 별도 kitchen_jobs SQL 테이블 대신 주문 body의 `kitchenTickets` 배열과 인쇄 상태를 사용한다. | [server/pos-service.mjs:81–116,121–168](../../server/pos-service.mjs#L81), [server/web-commerce.mjs:40–55](../../server/web-commerce.mjs#L40) |
| R2 | 업로드 이미지·직원 사진 및 백업 경로에서 사용한다. | [server/worker.mjs:50,57](../../server/worker.mjs#L50), [server/pos-api.mjs:74–77](../../server/pos-api.mjs#L74), [server/backups.mjs:18](../../server/backups.mjs#L18) |

기존 DB와 서버 API를 확장할 수 있으므로 “정적 사이트라 서버 저장 불가”인 상황은 아니다. 현재 설정에는 Supabase·KV·Durable Objects·Cloudflare Queues 바인딩이 없다. 근거: [wrangler.json:4–32](../../wrangler.json#L4), [server/worker.mjs:21–63](../../server/worker.mjs#L21).

Commerce 엔진의 출처가 vendor 소스여도 실행은 명가 Worker + 명가 D1이다. 조사한 주문 저장 경로에서 `gmp.m31.app` Order List로 보내는 호출은 없다. 기존 엔진은 company/site 범위를 사용한다. 운영 데이터가 올바르게 격리돼 있는지는 DB 조회를 하지 않아 **확인 못 함**. 근거: [server/web-commerce.mjs:1,8–10,15–26,40–45](../../server/web-commerce.mjs#L1), [server/pos-dal.mjs:4,7–11](../../server/pos-dal.mjs#L4).

### 이미 있는 서버 API 목록

다음은 Worker 라우터에 있는 업무 API다. 정적 파일·SEO 페이지는 제외하며, 비활성 응답 경로도 표시했다. 메서드는 코드 분기에 따른다.

| 경로 | 메서드 / 기능 | 근거 |
| --- | --- | --- |
| `/api/menu-book`, `/api/publishing/view/myeongga/menu-book` | GET / 책자 설정 | [server/worker.mjs:23](../../server/worker.mjs#L23) |
| `/api/auth/password`, `/api/auth/logout` | POST / 관리자 로그인·로그아웃 | [server/worker.mjs:37–39](../../server/worker.mjs#L37) |
| `/api/auth/start`, `/api/auth/callback` | GET / 관리자 페이지 리디렉션 | [server/worker.mjs:38](../../server/worker.mjs#L38) |
| `/api/public/site`, `/api/booking-config` | GET / 공개 사이트·예약 준비 상태 | [server/worker.mjs:40,42](../../server/worker.mjs#L40) |
| `/menu.json`, `/news.json` | GET / D1 문서 기반 데이터 응답 | [server/worker.mjs:41](../../server/worker.mjs#L41) |
| `/api/reservations`, `/api/visit-stats` | POST / 예약·동의 기반 방문 통계 | [server/worker.mjs:43–44](../../server/worker.mjs#L43) |
| `/api/admin/mail-connection` | POST / 메일 연결 저장 | [server/worker.mjs:45–46](../../server/worker.mjs#L45) |
| `/api/admin/state`, `/api/admin/menu-copy` | GET / 관리자 문서 상태·번역 | [server/worker.mjs:47–48](../../server/worker.mjs#L47) |
| `/api/admin/document`, `/api/admin/upload` | PUT / 문서, POST / 이미지 업로드 | [server/worker.mjs:49–50](../../server/worker.mjs#L49) |
| `/api/admin/reservation-calendar`, `/api/admin/reservations` | GET / 예약 조회 | [server/worker.mjs:51–52](../../server/worker.mjs#L51) |
| `/api/admin/reservation` | POST / 예약 확정·취소·메일 재시도 | [server/worker.mjs:53](../../server/worker.mjs#L53) |
| `/api/admin/traffic`, `/api/admin/stats` | GET / 사이트 통계 | [server/worker.mjs:54–55](../../server/worker.mjs#L54) |
| `/api/guest/config`, `/api/guest/table-order` | GET / 테이블 QR 손님 설정·현재 주문 | [server/pos-api.mjs:32–37,51–55,81–98,136–137](../../server/pos-api.mjs#L32) |
| `/api/guest/orders`, `/api/guest/order` | POST / 손님 주문 생성·추가 | [server/pos-api.mjs:32–37,139–168](../../server/pos-api.mjs#L32) |
| `/api/pos/config` | GET / 직원 주문 설정·메뉴·테이블 | [server/pos-api.mjs:81–98](../../server/pos-api.mjs#L81) |
| `/api/pos/login`, `/api/pos/logout` | POST / 직원·캐시어 세션 | [server/pos-api.mjs:104–131](../../server/pos-api.mjs#L104) |
| `/api/pos/access`, `/api/pos/access/logout` | access는 410, logout은 POST / 이전 접근 경로 | [server/pos-api.mjs:79–80](../../server/pos-api.mjs#L79) |
| `/api/pos/pair` | POST / 기기 연결, 비활성 설정이면 거절 | [server/pos-api.mjs:100–102](../../server/pos-api.mjs#L100), [server/pos-auth.mjs:16](../../server/pos-auth.mjs#L16) |
| `/api/pos/cart` | GET·POST / commerce 장바구니 | [server/pos-api.mjs:133](../../server/pos-api.mjs#L133) |
| `/api/pos/table-order` | GET / 열린 테이블 주문 | [server/pos-api.mjs:136–137](../../server/pos-api.mjs#L136) |
| `/api/pos/orders`, `/api/pos/order` | GET·POST / 주문 목록·상세·생성·추가·확정·정정·취소·종료·정산 | [server/pos-api.mjs:139–168](../../server/pos-api.mjs#L139) |
| `/api/pos/statistics` | GET / 주문 통계 | [server/pos-api.mjs:132](../../server/pos-api.mjs#L132) |
| `/api/pos/guest-sessions`, `/api/pos/kitchen` | GET·POST / QR 세션·주방 상태 전이, cashier/manager 필요 | [server/pos-api.mjs:59–71](../../server/pos-api.mjs#L59) |
| `/api/admin/pos/{orders,order,statistics,guest-sessions,kitchen}` | 관리자 인증 별칭 / 각 대응 POS 업무 (orders는 GET 조회 경로) | [server/pos-api.mjs:23,59–71,132–168](../../server/pos-api.mjs#L23) |
| `/api/admin/pos/new-orders`, `/api/admin/pos/employee-orders` | GET / 새 주문 요약·직원별 주문 | [server/pos-api.mjs:172–196](../../server/pos-api.mjs#L172) |
| `/api/admin/pos/state` | GET / POS 관리 상태 | [server/pos-api.mjs:200](../../server/pos-api.mjs#L200) |
| `/api/admin/pos/connect-device`, `/api/admin/pos/pair`, `/api/admin/pos/device` | POST / 기존 기기 관리, 기기 필수 설정에 따라 비활성 | [server/pos-api.mjs:198,201–202](../../server/pos-api.mjs#L198) |
| `/api/admin/pos/{floor,table,photo,employee}` | POST / 층·테이블·직원 사진·직원 관리 | [server/pos-api.mjs:203–212](../../server/pos-api.mjs#L203) |
| `/api/hr/employees/{code}/photo` | GET / 직원 사진 (인증·직원 확인 포함) | [server/pos-api.mjs:74–77](../../server/pos-api.mjs#L74) |
| `/api/admin/pos/payroll-settings` | GET·POST / 급여 계산 정책 | [server/pos-hr.mjs:34–35](../../server/pos-hr.mjs#L34) |
| `/api/admin/pos/order-accounts`, `/api/admin/pos/roster` | GET / 주문 계정·직원 명부 | [server/pos-hr.mjs:37–43](../../server/pos-hr.mjs#L37) |
| `/api/admin/pos/payroll`, `/api/admin/pos/attendance` | GET·POST / 급여·근태 | [server/pos-hr.mjs:45–53](../../server/pos-hr.mjs#L45), [server/attendance.mjs:9–11](../../server/attendance.mjs#L9) |
| 백업 API 계열 | 아래 별도 경로표 참조 | [server/backups.mjs:22–46](../../server/backups.mjs#L22) |
| `/api/device/ping`, `/api/print-queue` | GET / 장치 인증·출력 대기 큐 | [server/kitchen-print.mjs:34–39,51–68](../../server/kitchen-print.mjs#L34) |
| `/api/print-queue/{jobUUID}/done` | POST / 출력 결과 보고 | [server/kitchen-print.mjs:34–38,70–84](../../server/kitchen-print.mjs#L34) |
| `/kitchen-print/{orderId}/{ticketUUID}` | GET / 기한·서명 검사 후 HTML 제공 및 출력 claim | [server/kitchen-print.mjs:34–49](../../server/kitchen-print.mjs#L34) |

백업 API의 정확한 경로는 보고서 끝의 보충 표에 기록했다. 근거: [server/backups.mjs:22–46](../../server/backups.mjs#L22). 장치 출력 HTML GET은 단순 미리보기가 아니라 claim 상태 변경도 하므로 확인용 호출에 주의해야 한다. 근거: [server/kitchen-print.mjs:40–49](../../server/kitchen-print.mjs#L40).

## 3. 메뉴 데이터

### 원본·운영 경로·필드

- 기본 seed는 `dist/menu.json`이다. 운영 요청의 `/menu.json`은 D1 menu 문서를 우선 읽고 seed로 대체한다. 관리자 메뉴 수정도 같은 문서 저장 API를 사용한다. 근거: [dist/menu.json:1–35](../../dist/menu.json#L1), [server/dal.mjs:5–9](../../server/dal.mjs#L5), [server/worker.mjs:41,49](../../server/worker.mjs#L41).
- 정적 seed를 읽어 집계한 결과 11개 분류·111개 항목이다. ko/th/en이 111개 모두 있고 inline my는 13개, inline commerceId는 11개다. 별도 `dist/menu-my.json`의 한국어 이름 키로 111개 모두 대응한다. 운영 D1의 개수·빈 번역·상품 ID 현황은 **확인 못 함**. 근거: [dist/menu.json:1](../../dist/menu.json#L1)(배열 전체 집계), [dist/menu-my.json:1](../../dist/menu-my.json#L1)(객체 전체 대조), [server/menu-copy.mjs:14–21](../../server/menu-copy.mjs#L14).

| 항목 | 저장/변환 방식 | 근거 |
| --- | --- | --- |
| 분류 | label, 선택적 slug/my, items. 주문용 category id는 배열 index 문자열이다. 분류 순서 변경에 안정적인 UUID는 아니다. | [server/validation.mjs:18](../../server/validation.mjs#L18), [server/pos-catalog.mjs:9](../../server/pos-catalog.mjs#L9) |
| 메뉴 번호 | `no` 표시 번호, 메뉴북 번호와의 대응에 사용 | [dist/menu.json:6–11](../../dist/menu.json#L6), [server/pos-catalog.mjs:12](../../server/pos-catalog.mjs#L12) |
| 이름·설명 | ko/en/th, 선택적 my/roman/description. validation에서 en/th는 문자열을 검사하므로 비어 있지 않음을 보장하는 구조는 아니다. | [server/validation.mjs:18](../../server/validation.mjs#L18), [server/menu-copy.mjs:14–21](../../server/menu-copy.mjs#L14) |
| 가격·옵션 | seed price 문자열을 THB minor unit 정수로 변환. S/L·복수 가격을 variants로 만든다. requestOptions는 메뉴 지정값 또는 프리셋을 사용한다. | [server/pos-catalog.mjs:10–12](../../server/pos-catalog.mjs#L10), [dist/menu-requests.mjs:19,49–50](../../dist/menu-requests.mjs#L19) |
| 사진 | image 경로/URL | [dist/menu.json:11,19,27,35](../../dist/menu.json#L11), [server/validation.mjs:18](../../server/validation.mjs#L18) |
| 품절 | 메뉴 JSON·validation·주문 카탈로그에 명시적인 soldOut 필드/주문 차단 분기가 없다. Commerce adapter는 현재 상품을 활성·게시 상태로 동기화하고 재고 추적을 끈다. 운영 품절 운영 여부는 **확인 못 함**. | [server/validation.mjs:18](../../server/validation.mjs#L18), [server/pos-catalog.mjs:9–12](../../server/pos-catalog.mjs#L9), [server/web-commerce.mjs:19–24](../../server/web-commerce.mjs#L19) |
| 고유 ID | commerceId(UUID)를 사용하며 없으면 카탈로그 생성 중 부여·저장한다. 이름만으로 주문을 식별하지는 않는다. seed 자체는 미완비하므로 최초 보정 후 운영 문서의 ID 유지가 필요하다. variant id는 메뉴 UUID + variant index다. | [server/pos-catalog.mjs:7,12](../../server/pos-catalog.mjs#L7), [server/validation.mjs:18](../../server/validation.mjs#L18) |

### 4개 언어 스냅샷에서 실제 빠지는 부분

카탈로그 기본값은 `english=false`이고 name에 ko/th/my를 넣는다. `english:true`일 때만 en을 추가한다. 손님 config는 true지만, 주문 생성·추가 시 서버는 다시 기본 카탈로그를 만든다. `linesFromCatalog`는 그 name을 복사하므로 **현 저장 경로로는 영어 이름까지 보존하는 4개 언어 스냅샷이 완성되지 않는다**. 근거: [server/pos-catalog.mjs:6,12,16–18,29–32](../../server/pos-catalog.mjs#L6), [server/pos-api.mjs:83,146,157](../../server/pos-api.mjs#L83).

또한 미얀마어 보충 번역은 한국어 이름 기반 사전이다. 이름을 수정할 때 연결이 빠질 여지가 있어, 향후 ID별 4개 언어를 주문 시점에 확정 저장하는 방식이 적합하다. 이는 보완 제안이며 운영 누락 발생 사실을 확인한 것은 아니다. 근거: [server/menu-copy.mjs:14–21](../../server/menu-copy.mjs#L14), [server/pos-catalog.mjs:12,29–32](../../server/pos-catalog.mjs#L12).

## 4. 지금의 주문 기능

| 질문 | 현재 코드 동작 | 근거 |
| --- | --- | --- |
| 장바구니·주문 화면 | `/order` 직원 화면과 `/table-order` 손님 화면이 같은 HTML/JS를 사용한다. 일반 locale 메뉴 페이지와 분리돼 있다. | [server/worker.mjs:58](../../server/worker.mjs#L58), [dist/order.html:1](../../dist/order.html#L1), [dist/order.mjs:30–42](../../dist/order.mjs#L30) |
| 담는 정보 | menuId, quantity, unit, note, requestOptionIds, variant 정보. 서버가 메뉴명·요청사항·가격·직원·시각을 복사한다. 수량 UI는 1–99. | [dist/order.mjs:155–208](../../dist/order.mjs#L155), [server/pos-catalog.mjs:29–32](../../server/pos-catalog.mjs#L29) |
| 자유 메모 | 데이터 구조에는 note가 있지만 현재 담기 모달은 옵션·수량·체크형 요청사항 중심이다. 기존 note를 이어 받으며 새 자유 메모 입력은 이 흐름에서 찾지 못했다. | [dist/order.mjs:155–208](../../dist/order.mjs#L155) |
| 임시 저장 | sessionStorage 초안, commerce 모드 직원 화면에서는 서버 cart도 사용한다. guest alias에 cart는 없고 손님 config에는 webCommerce 플래그가 없어 동일한 서버 초안 경로라고 단정할 수 없다. | [dist/order.mjs:76–83,130–131](../../dist/order.mjs#L76), [server/pos-api.mjs:32–37,81–98,133](../../server/pos-api.mjs#L32) |
| 주문 버튼 | POST `/api/pos/orders` 또는 손님 별칭 `/api/guest/orders`; 추가 주문은 `/order`. requestId·catalogVersion·revision을 보내고 D1에 pending 주문을 저장한다. 이메일·LINE 전송은 이 주문 경로에 없다. 예약 이메일 API와 별개다. | [dist/order.mjs:76–83,303–309](../../dist/order.mjs#L76), [server/pos-api.mjs:139–168](../../server/pos-api.mjs#L139), [server/pos-dal.mjs:37–39](../../server/pos-dal.mjs#L37), [server/worker.mjs:43](../../server/worker.mjs#L43) |
| 중복·동시 변경 | UUID requestId/내용 확인, revision, 열린 테이블 주문 제약이 있다. 실제 동시성 부하 검증은 이번에 하지 않았다. | [server/pos-api.mjs:40–41,139–147,157–168](../../server/pos-api.mjs#L40), [migrations/0003_pos_engine.sql:116](../../migrations/0003_pos_engine.sql#L116) |
| 테이블·포장 | 직원은 층·테이블 선택, QR 손님은 서명된 테이블로 고정된다. 포장 선택 UI/이 주문 API의 포장 분기는 찾지 못했다. | [dist/order.mjs:115–131,249–260,309](../../dist/order.mjs#L115), [server/pos-api.mjs:139–147](../../server/pos-api.mjs#L139) |
| 손님 이름·전화 | 이 주문 화면의 손님 이름·전화 입력은 없다. commerce recipient는 식당·테이블 문자열과 매장 전화로 만들어져 실제 손님 연락처가 아니다. 예약 이름·전화와 혼동하면 안 된다. | [dist/order.mjs:249–309](../../dist/order.mjs#L249), [server/web-commerce.mjs:43–45](../../server/web-commerce.mjs#L43), [server/validation.mjs:21](../../server/validation.mjs#L21) |
| 테이블 QR | 운영자가 세션 생성 → `/table-order#tableId.nonce.mac`. HMAC·회사/사이트·테이블 활성·세션 만료를 검사한다. 프런트는 fragment를 세션에 옮기고 주소에서 지운다. | [server/pos-service.mjs:6–37,55–74](../../server/pos-service.mjs#L6), [dist/order.mjs:30–42](../../dist/order.mjs#L30) |
| 회원·로그인 | 관리자 비밀번호, 직원 번호 계정/HR 연결, 캐시어 역할 세션이 있다. 손님 QR은 회원 로그인 대신 테이블 토큰이다. site_members SQL 테이블만으로 공개 회원가입·회원 주문 UI 구현을 의미하지 않는다. | [server/auth.mjs:9–23](../../server/auth.mjs#L9), [server/pos-auth.mjs:30–82](../../server/pos-auth.mjs#L30), [server/pos-service.mjs:30–37](../../server/pos-service.mjs#L30), [migrations/0004_web_commerce.sql:50](../../migrations/0004_web_commerce.sql#L50) |
| 확정·취소·통계 | confirm/correct/cancel/close/settle 및 통계 API가 있다. 정정·취소에 승인 비밀번호/사유 검사가 있다. 운영에서 정상 완료되는지는 **확인 못 함**. | [server/pos-api.mjs:25–27,132,149–168](../../server/pos-api.mjs#L25) |

## 5. 80mm 인쇄 문서·코드·글꼴

### 문서와 인쇄 경로

요청 예시인 `docs/handoff/myeongga-kitchen-print-handoff.md`는 추적 파일 목록에 없다. 활성 kitchen/print 이름 검색에서 확인한 서버 파일은 `server/kitchen-print.mjs`다. 기존 매뉴얼 PDF의 내부까지 이번 조사에서 확인하지 않았으므로 그 안의 80mm 운영 설명 유무는 **확인 못 함**. 실제 활성 구현 근거: [server/kitchen-print.mjs:22–84](../../server/kitchen-print.mjs#L22), [dist/table-service.mjs:4–22](../../dist/table-service.mjs#L4).

| 경로 | 용지·동작 | 자동 인쇄 준비 상태 | 근거 |
| --- | --- | --- | --- |
| 관리자/캐시어 수동 인쇄 | iframe HTML 생성, `@page size:80mm auto; margin:4mm`, 본문 최대 72mm | 사용자 버튼 → iframe.print(). 브라우저 인쇄 요청이며 무인 출력 보장은 없다. | [dist/table-service.mjs:4–22,110–131](../../dist/table-service.mjs#L4) |
| 장치 출력 큐 | Device 인증, 서명 URL, 15분 만료, 최대 15개 큐 응답 | queue→claim→result 및 printed/failed/unknown 처리는 있다. 큐 응답은 **paper:A5**. 별도 PC 에이전트 실행은 확인되지 않았다. | [server/kitchen-print.mjs:10–19,34–84](../../server/kitchen-print.mjs#L10) |
| 장치용 HTML | 별도 ticketHTML, system-ui, margin 12mm | **80mm @page 없음**. 브라우저 수동 HTML과 별도 구현이므로 서로 같지 않다. | [server/kitchen-print.mjs:22–31](../../server/kitchen-print.mjs#L22) |
| vendor 80mm CSS | 80mm receipt CSS 참조 소스 존재 | 활성 주방 모듈에서 해당 파일을 import하지 않는다. 그대로 적용된 기능으로 보면 안 된다. | [server/vendor/erp-source/src/lib/print/thermal-80mm-receipt-css.ts:7–8,21–44](../../server/vendor/erp-source/src/lib/print/thermal-80mm-receipt-css.ts#L7), [server/kitchen-print.mjs:1–7](../../server/kitchen-print.mjs#L1), [dist/table-service.mjs:1–8](../../dist/table-service.mjs#L1) |

현재 print bridge는 길이 조건을 만족하는 KITCHEN_PRINT_DEVICE_KEY가 있어야 켜진다. 운영 secret 설치·실제 Device 인증 성공 여부는 **확인 못 함**. Xprinter 모델/드라이버/OS 기본 용지/무인 인쇄 옵션/USB·LAN 연결/현장 출력도 **확인 못 함**. 근거: [server/pos-service.mjs:119](../../server/pos-service.mjs#L119), [server/kitchen-print.mjs:16–19,39](../../server/kitchen-print.mjs#L16).

### 티켓 언어와 글꼴

- 브라우저와 서버 인쇄 메뉴명은 Thai → Korean → English 우선 선택이다. 한국어·태국어·영어·미얀마어 중 인쇄 언어를 선택하는 공통 렌더러는 없다. 옵션·메모·수량은 있으나 4개 언어 전체 표기는 아니다. 근거: [dist/table-service.mjs:64–76](../../dist/table-service.mjs#L64), [server/kitchen-print.mjs:22–31](../../server/kitchen-print.mjs#L22), [server/pos-service.mjs:77](../../server/pos-service.mjs#L77).
- `dist/order.css`의 `"Noto Sans Myanmar"`는 fallback 이름일 뿐 폰트 다운로드 선언이 아니다. order.html에는 이 글꼴의 웹폰트 링크가 없다. 추적 dist 글꼴 파일 검색에서 확인한 로컬 폰트는 `assets/menu-myeongjo.ttf`다. **미얀마어 웹폰트 로드는 찾지 못함**. 근거: [dist/order.css:1](../../dist/order.css#L1), [dist/order.html:1](../../dist/order.html#L1), [dist/menu-type.css:1–5](../../dist/menu-type.css#L1).
- 공개 사이트 HTML에는 Noto Sans Thai/Noto Serif Thai/Noto Serif KR Google Fonts 링크가 있지만, 별도 인쇄 문서에는 그 링크나 @font-face가 없다. 부모 페이지의 웹폰트를 인쇄 iframe이 로드한다고 볼 수 없다. 근거: [dist/index.html:1](../../dist/index.html#L1), [dist/menu.html:1](../../dist/menu.html#L1), [dist/table-service.mjs:4–22](../../dist/table-service.mjs#L4), [server/kitchen-print.mjs:22–31](../../server/kitchen-print.mjs#L22).
- 주방 PC의 OS 한글·태국어·미얀마어 글리프/조합 품질과 실제 인쇄 결과는 **확인 못 함**. 4개 언어용 폰트 로드 완료 후 출력하도록 구현·현장 검증이 필요하다. 근거: 현재 system-ui 사용 [dist/table-service.mjs:8](../../dist/table-service.mjs#L8), [server/kitchen-print.mjs:31](../../server/kitchen-print.mjs#L31).

저장과 인쇄가 파일 수준으로 이미 분리돼 있는 점은 재사용 가능하다. 다만 브라우저/서버 렌더러가 중복돼 있으므로 하나의 주문 스냅샷 → 언어별 80mm HTML 함수로 모으는 작업이 필요하다. Epson Server Direct Print 프로토콜 구현은 활성 인쇄 경로에서 찾지 못했다. 근거: [server/pos-dal.mjs:37–39](../../server/pos-dal.mjs#L37), [dist/table-service.mjs:4–22,64–76](../../dist/table-service.mjs#L4), [server/kitchen-print.mjs:22–31,56–84](../../server/kitchen-print.mjs#L22).

## 6. 주방 화면을 넣을 자리와 폴링

### 기존 화면·인증·라우팅

| 항목 | 확인 결과 | 근거 |
| --- | --- | --- |
| 관리자 주방 | `/admin?section=kitchen`에서 주방 mount. 사이트 관리자 비밀번호 세션으로 보호하는 API 사용 | [dist/admin.js:1,328–341](../../dist/admin.js#L1), [server/pos-api.mjs:23,59–71](../../server/pos-api.mjs#L23), [server/auth.mjs:9–23](../../server/auth.mjs#L9) |
| 캐시어 주방 | `/cashier` 메뉴에서 kitchen 선택. 초기 view는 orders여서 URL query만으로 주방이 열린다고 단정하지 않는다. | [dist/cashier.mjs:12,20–24](../../dist/cashier.mjs#L12) |
| 보호 범위 | HTML shell 자체는 공개 전달되지만 데이터·변경 API는 인증한다. Kitchen은 cashier/manager이며 전용 kitchen-only 역할/PIN은 현재 경로에서 찾지 못했다. | [server/worker.mjs:58–59](../../server/worker.mjs#L58), [server/pos-api.mjs:59–71](../../server/pos-api.mjs#L59), [server/pos-auth.mjs:54–82](../../server/pos-auth.mjs#L54) |
| 장시간 운영 | 관리자 세션 2시간, 일반 POS 세션 8시간 코드. 전용 PC의 로그인 유지/재인증 설계가 필요하다. | [server/auth.mjs:23](../../server/auth.mjs#L23), [server/pos-auth.mjs:50–53](../../server/pos-auth.mjs#L50) |
| `/kitchen` 추가 | 현 명시 라우트에는 없다. locale 분기 이전에 독립 페이지를 연결할 수 있는 구조다. `/ko/kitchen`은 현 SEO 허용 kind에 없어 그대로는 404다. | [server/worker.mjs:27–36,58–63](../../server/worker.mjs#L27), [server/seo.mjs:21–24](../../server/seo.mjs#L21) |

현재 주방 목록은 5초마다 갱신하되 문서가 보이고 dialog가 없을 때만 조회한다. 폴링이 새 인쇄를 자동 실행하지 않는다. 대기/완료 목록 및 수동 수신·인쇄·출력 완료 기능이 있다. 근거: [dist/table-service.mjs:79–147](../../dist/table-service.mjs#L79).

### 3–5초 폴링의 요청·비용 주의점 — 코드로 확인되는 범위

| 사항 | 관찰/계산과 한계 | 근거 |
| --- | --- | --- |
| 요청 수 | PC 1대가 24시간 계속 조회하면 5초는 17,280회/일, 3초는 28,800회/일이다(86,400/간격). PC 수에 비례하는 계산이며 실제 청구액이 아니다. 현재 화면은 비표시 시 폴링을 멈춘다. | [dist/table-service.mjs:143–146](../../dist/table-service.mjs#L143) |
| D1 읽기 | 주방 조회는 company/site 주문 JSON의 kitchenTickets를 읽어 펼친다. 최근 2일 또는 미완료 티켓 포함 조건이며 페이지네이션/cursor가 없다. 오래 남은 미완료 주문·대량 JSON이 읽기량에 영향을 줄 수 있다. | [server/pos-service.mjs:103–116](../../server/pos-service.mjs#L103), [server/pos-api.mjs:59–71](../../server/pos-api.mjs#L59) |
| 큐 읽기 | 장치 큐도 kitchen 목록을 읽고 최대 15개에 서명 URL을 생성한다. PC 에이전트의 폴링 주기 코드는 찾지 못했다. API에 별도 명시 rate limiter는 없다. | [server/kitchen-print.mjs:51–68](../../server/kitchen-print.mjs#L51) |
| 앱 내 제한 | guest 조회 300회/900초, 쓰기 90회/900초의 IP·회사 범위 limiter가 있다. **주방 API 제한이나 Cloudflare 요금제 한도와 같은 값이 아니다.** | [server/pos-api.mjs:20,43–56](../../server/pos-api.mjs#L20) |
| 데이터 제한 | 주문 본문 최대 65,536 bytes, 카탈로그 행 검증·수량 제한 등이 있다. 폴링 성능 보장치는 아니다. | [server/pos-api.mjs:143,151,157](../../server/pos-api.mjs#L143), [server/pos-catalog.mjs:29–32](../../server/pos-catalog.mjs#L29) |
| 중복 출력 | 수신·큐·claim·완료 상태, revision, claim 해제 조건(120초)이 있다. 브라우저 afterprint/에이전트 결과만으로 실제 종이 출력의 exactly-once를 보장한다고 단정할 수 없다. 현장 장애·재시도 검증은 하지 않았다. | [server/pos-service.mjs:121–168](../../server/pos-service.mjs#L121), [dist/table-service.mjs:4–22](../../dist/table-service.mjs#L4), [server/kitchen-print.mjs:40–49,70–84](../../server/kitchen-print.mjs#L40) |
| 실요금·플랫폼 제한 | 설정에는 Worker/D1/R2 바인딩만 있고 실제 계정 요금제·사용량·요청/CPU/저장 한도·청구액은 **확인 못 함**. 외부 일반 요금 수치를 이 조사에 대입하지 않았다. | [wrangler.json:1–54](../../wrangler.json#L1) |

## 7. 재사용·신규 작업·막히는 점

### 재사용할 것

| 재사용 대상 | 활용 범위 | 근거 |
| --- | --- | --- |
| 명가 Worker + D1 + R2 | 기존 회사/사이트 범위에서 API·주문·이미지 저장. ERP Order List 도입 불필요 | [wrangler.json:4–32](../../wrangler.json#L4), [server/web-commerce.mjs:8–10](../../server/web-commerce.mjs#L8) |
| 메뉴 문서·commerceId·가격 계산 | 기존 메뉴와 옵션·가격을 주문 시 검증 | [server/pos-catalog.mjs:6–32](../../server/pos-catalog.mjs#L6) |
| 손님 QR 세션·장바구니·주문 생성 | 테이블별 손님 주문 및 직원 주문 경로 | [server/pos-service.mjs:24–74](../../server/pos-service.mjs#L24), [dist/order.mjs:115–208,303–309](../../dist/order.mjs#L115) |
| revision·idempotency·감사 기록 | 중복 제출·동시 수정 방지와 추적 기반 | [server/pos-api.mjs:139–168](../../server/pos-api.mjs#L139), [server/pos-dal.mjs:26–30](../../server/pos-dal.mjs#L26), [server/web-commerce.mjs:39–55](../../server/web-commerce.mjs#L39) |
| 주방 목록·티켓 상태·5초 갱신 | 대기/완료 UI, 수신·출력 상태 | [dist/table-service.mjs:79–147](../../dist/table-service.mjs#L79), [server/pos-service.mjs:81–168](../../server/pos-service.mjs#L81) |
| 80mm CSS·장치 큐 인증·결과 보고 | 출력 파이프라인의 출발점. 현재 A5/다국어 문제는 수정 전제 | [dist/table-service.mjs:4–22](../../dist/table-service.mjs#L4), [server/kitchen-print.mjs:10–84](../../server/kitchen-print.mjs#L10) |

### 새로 만들거나 보완해야 하는 것

| 필요한 작업 | 이유·권장 범위 | 근거 |
| --- | --- | --- |
| 4개 언어 주문 스냅샷 완성 | create/append 모두 ko/th/en/my를 동일하게 확정 저장. 옵션·분류·variant 이름 번역도 범위를 정할 것 | [server/pos-catalog.mjs:6,12,16–18,29–32](../../server/pos-catalog.mjs#L6), [server/pos-api.mjs:146,157](../../server/pos-api.mjs#L146) |
| 공통 80mm HTML 렌더러 | 주문 저장과 독립된 함수로 브라우저·PC 에이전트·향후 Epson이 같은 스냅샷 사용. 장치 큐 A5 및 12mm margin 조정 필요 | [server/kitchen-print.mjs:22–31,66](../../server/kitchen-print.mjs#L22), [dist/table-service.mjs:4–22,64–76](../../dist/table-service.mjs#L4) |
| 인쇄용 다국어 폰트 | 한국어·태국어·미얀마어 폰트 제공/로드 완료 및 줄바꿈 검증. OS fallback만으로 확정하지 말 것 | [dist/order.css:1](../../dist/order.css#L1), [dist/menu-type.css:1–5](../../dist/menu-type.css#L1), [server/kitchen-print.mjs:31](../../server/kitchen-print.mjs#L31) |
| 전용 주방 진입·권한 | `/kitchen` 페이지 또는 기존 화면 직접 진입, 상시 운영 로그인/주방 전용 권한 검토 | [server/worker.mjs:27–35,58–63](../../server/worker.mjs#L27), [server/pos-api.mjs:59–71](../../server/pos-api.mjs#L59), [server/pos-auth.mjs:50–82](../../server/pos-auth.mjs#L50) |
| PC 무인 인쇄 연결 | 3–5초 폴링 → 자동 claim → 80mm Xprinter 스풀 → 성공/실패/불명 보고. 브라우저 보안·드라이버 환경에 맞는 kiosk/로컬 에이전트 경로를 현장에서 결정 | [dist/table-service.mjs:110–146](../../dist/table-service.mjs#L110), [server/kitchen-print.mjs:34–84](../../server/kitchen-print.mjs#L34) |
| 장애·재시도·재출력 정책 | PC 재시작/통신 단절/용지 없음/중복 PC를 처리할 durable job 및 출력 확인 정책 보완 | [server/pos-service.mjs:121–168](../../server/pos-service.mjs#L121), [server/kitchen-print.mjs:70–84](../../server/kitchen-print.mjs#L70) |
| 메뉴 ID·품절 운영 보강 | 운영 commerceId 보정 여부 점검, variant 안정 ID와 품절 차단 필요 여부 결정 | [server/pos-catalog.mjs:7,10–12](../../server/pos-catalog.mjs#L7), [server/web-commerce.mjs:19–24](../../server/web-commerce.mjs#L19) |

### 막히는 점과 가능한 경로

1. **DB나 서버 실행 구조가 없는 장애는 아니다.** 기존 D1·Worker가 있으므로 명가 레포 내 확장 경로가 있다. 다만 운영 마이그레이션 적용/데이터 상태는 **확인 못 함**이므로 구현 착수 전 read-only 운영 검증이 필요하다. 근거: [wrangler.json:4–32](../../wrangler.json#L4), [migrations/0003_pos_engine.sql:112–117](../../migrations/0003_pos_engine.sql#L112), [migrations/0004_web_commerce.sql:25,27](../../migrations/0004_web_commerce.sql#L25).
2. **“접수 즉시 인쇄”와 현재 업무 흐름이 다르다.** 현재 confirm 때 티켓을 만든다. pending 접수 때 만들지, 캐시어 확인 후 출력할지 확정하고 추가·취소 티켓 정책을 함께 연결해야 한다. 근거: [server/pos-api.mjs:146–147,162–168](../../server/pos-api.mjs#L146), [server/pos-service.mjs:81–100](../../server/pos-service.mjs#L81).
3. **장치용 큐가 있다고 Xprinter 자동 인쇄 완료는 아니다.** A5 응답·비80mm HTML·외부 PC 에이전트 부재를 해소하고 현장 종이 출력으로 검증해야 한다. 이후 Epson은 동일 주문 스냅샷/렌더러 뒤에 별도 transport adapter를 붙이는 경로가 가능하다(설계 제안). 근거: [server/kitchen-print.mjs:22–31,56–84](../../server/kitchen-print.mjs#L22).
4. **4개 언어 보존과 미얀마어 인쇄가 미완성이다.** 영어를 빼는 기본 카탈로그 경로와 폰트 로드 부재를 먼저 보완해야 메뉴 변경 뒤에도 주문 당시의 이름으로 출력할 수 있다. 근거: [server/pos-catalog.mjs:6,12,16–18,29–32](../../server/pos-catalog.mjs#L6), [server/pos-api.mjs:146,157](../../server/pos-api.mjs#L146), [dist/order.html:1](../../dist/order.html#L1), [server/kitchen-print.mjs:31](../../server/kitchen-print.mjs#L31).

## 조사 보충: 백업 API 정확 경로

| 경로 | 메서드/기능 | 근거 |
| --- | --- | --- |
| `/api/admin/pos/backups` | GET 목록, POST 스냅샷 생성 | [server/backups.mjs:22–25](../../server/backups.mjs#L22) |
| `/api/admin/pos/backups/current` | GET 현재 revision/예약 시각 | [server/backups.mjs:27](../../server/backups.mjs#L27) |
| `/api/admin/pos/backups/history` | GET 문서·POS·예약 이력 | [server/backups.mjs:28–31](../../server/backups.mjs#L28) |
| `/api/admin/pos/backups/restore` | POST 복원, 사유·revision·권한 검사 | [server/backups.mjs:33–43](../../server/backups.mjs#L33) |
| `/api/admin/pos/backups/inspect` | GET 스냅샷 무결성·내용 요약 | [server/backups.mjs:45–46](../../server/backups.mjs#L45) |

이들 백업 경로는 상위 관리자 POS 분기의 GET/POST 및 인증 검사 뒤에 실행된다. 근거: [server/pos-api.mjs:43–59,170–171,199](../../server/pos-api.mjs#L43), [server/backups.mjs:21–22](../../server/backups.mjs#L21).
