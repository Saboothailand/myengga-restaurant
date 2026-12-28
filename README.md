> 현재 개정: 사이트 전용 관리자 로그인만 사용합니다. M31 SSO 버튼·Accounts 연결은 제거했습니다. 지도는 Google Maps를 표시합니다. 메뉴북은 공통 메뉴 데이터 기반 A4 37쪽입니다. 아래의 이전 배포 기록은 당시 상태입니다.

# 명가 · 식당 웹사이트

공식 도메인: https://myeong-ga.com · 기존 주소: https://myengga.m31.app

- 공개 페이지: `/ko`, `/th`, `/en`.
- 차림표: `/{언어}/menu`, `/{언어}/menu/beef` 등 영문 slug. 최초 HTML에도 메뉴·가격 표시.
- 매거진: `/{언어}/magazine/{slug}`. 관리자에서 초안·발행·본문·이미지 편집.
- 관리자: `/admin` 또는 `/admin.html`. 사이트 전용 관리자 로그인.
- A4 책자/PDF: `/{언어}/menu-book`. 공개 메뉴 데이터와 동일한 데이터로 생성.
- 정책·연락처: `/{언어}/privacy`, `/{언어}/terms`, `/{언어}/contact`.

## 데이터 및 권한 분리

명가 전용 Worker `m31-myengga`, D1 `m31-myengga`, R2 `m31-myengga-media`. 이전에 만든 Accounts 작업공간/앱 등록은 휴면 상태로 남겨 두었으며 현재 인증에 사용하지 않습니다. 사이트 전용 관리자는 이 사이트의 D1/R2만 접근합니다. 로그인 쿠키는 HttpOnly/Secure/SameSite이며 비밀번호는 PBKDF2 해시로만 저장합니다.

`server/dal.mjs`가 모든 사이트 DB 접근을 담당합니다. 콘텐츠는 낙관적 버전 충돌 감지와 이전 버전 보관을 지원합니다. 이미지는 새 UUID 경로에 업로드하며 덮어쓰지 않습니다.

## 관리자 설정

메뉴·가격·이미지, 페이지별 다국어 문구·링크, 히어로, 매거진, 예약·통계를 관리할 수 있습니다. 온라인 예약은 확정 대기로 저장됩니다. 관리자가 확정한 뒤 고객 이메일이 있으면 관리자 화면에서 이메일 초안을 열어 직접 보낼 수 있습니다.

예약 화면에서 관리자가 새 예약을 등록할 수 있으며 연락처와 이메일은 선택입니다. 예약 날짜와 시간은 Asia/Bangkok 기준입니다.

명가 관리자 → 예약 → Google Drive 자동 저장에서 설치 코드를 발급합니다. Drive 폴더 소유 계정으로 Google Apps Script에 코드를 붙여 넣고 `setupReservationArchive`를 한 번 실행해 승인하면, 현재 확정된 예약의 확인서와 이후 확정되는 확인서를 약 5분마다 방문 예정일의 연도/월 폴더에 저장합니다. 기존에 저장된 예약은 중복 저장하지 않으며, 취소 후에도 보관본은 Drive에 남습니다. 설치 코드를 다시 발급한 경우 기존 스크립트에 새 코드를 적용합니다.

Google 캘린더를 추가할 때는 관리자 예약 화면에서 설치 코드를 다시 발급하고 기존 Google Apps Script 프로젝트의 코드를 교체한 뒤 `setupReservationArchive`를 실행해 새 권한을 승인합니다. 기존 Drive 폴더와 PDF 저장 기록을 재사용합니다. 방콕 기준 오늘 이후 예약을 별도의 **명가 예약** 캘린더에 매핑하며, 명가 관리자에서 입력한 요청 사항과 관리자 링크만 일정 설명에 넣습니다. 관리자가 입력한 내부 특이사항은 전송하지 않습니다.

정식 부가세 영수증은 발행 즉시 잠기며 취소 사유와 승인자를 기록할 수 있습니다. 발행 후 A4 원본과 사본을 함께 인쇄하거나 각각 출력할 수 있습니다. 취소된 문서의 사본은 VOID가 표시됩니다.

## 개인정보

선택 통계·Google 분석은 각각 동의를 받은 뒤 동작합니다. 위치 지도는 Google Maps를 표시합니다. 필수 동의 쿠키 180일, 자체 국가·기기·페이지 합계 30일, 예약 기본 180일(관리자 설정) 후 복원 가능한 보관함으로 이동하며 변경 이력·암호화 백업은 별도로 보존합니다. IP는 통계에 저장하지 않으며 보안용 단기 해시는 정리합니다. 태국어·한국어·영어 정책을 제공합니다. 법적 적용은 실제 운영 주체·계약·도구 설정과 함께 검토해야 합니다.

## 로컬 검증

프로젝트 내부 Wrangler4.165.0 사용: `npm run setup:local` → `npm run db:local` → `npm run dev`. 별도 형제 프로젝트가 필요하지 않습니다.
별도 gitignored `wrangler.local.json`으로 로컬 D1/R2를 사용합니다. `LOCAL_ADMIN=true`는 루프백에서만 동작하며 운영 설정에는 없습니다. `.dev.vars`·`.local`·`.wrangler`는 커밋하지 않습니다.

- 코드/권한 검증: `node --test test-worker.mjs`
- 로컬 저장·충돌·원복: `node scripts/test-local.mjs`
- SEO: `node scripts/check-seo.mjs` (`SEO_BASE` 지정 가능)

## 재사용

`templates/restaurant-v1/`과 `templates/restaurant-v1.zip`에 기능형 템플릿을 보관합니다. 새 식당에는 새 회사/사이트 ID, D1, R2, 도메인, 비밀 설정을 연결하고 새 식당의 자료만 입력해야 합니다. 운영 자격 증명·예약·통계·기존 식당 메뉴/매거진 기록은 템플릿에 포함하지 않습니다.

## 기본 접속과 상세 방문 통계
전체 접속은 공개 HTML GET의 200 응답만 날짜·경로별로 합산하며 쿠키·IP·개인 식별자를 저장하지 않습니다. 새로고침·봇 포함, 30일 보관. 국가·기기 상세 통계는 기존 동의 방식으로 별도 제공. 기능 적용 전 기록은 소급 생성하지 않습니다. 마이그레이션: migrations/0002_page_requests.sql.

## 테이블 주문 · 직원관리

- 관리자 카테고리는 주문 관리(예약·주문·테이블), 직원 관리(출퇴근·직원·급여), 사이트 관리로 분리합니다. 한글 왼쪽·영어 오른쪽. 기기 관리는 비활성화되어 메뉴에 표시하지 않습니다.
- `/order`: 언어(미얀마어·태국어·한국어) → 직원 공용 계정 로그인 → 직원번호 → 층 → 테이블 → 메뉴/수량 → 바구니 확인 → 접수. 사진 확인 단계 없이 번호로 접수합니다. 모바일 3열, 태블릿 4열, PC 5열이며 최대 1200px입니다. White/Black 설정은 사이트·관리자·주문·캐시어에 공통 적용됩니다.
- 실제 Web 공통 cart service, quote, checkout transaction, scoped order mutation, report 함수를 기존 명가 Worker에서 사용합니다. 원본 `M31_GPT/web-m31` commit `ad9cb94e`, 출처와 해시는 `server/vendor/web-commerce/PROVENANCE.json`. 중앙 Web 사이트 계정/로그인이나 다른 회사 판매·결제 계정 자동 연결을 뜻하지 않습니다. 명가 회사/사이트 범위에 격리합니다.
- 공통 `m31_commerce_carts`, `m31_shop_orders/items`에 저장하고 식당 운영용 상태와 GMP 변경 이력을 연결합니다. 기존 POS 주문은 당시 이름·가격·직원·시각을 보존하여 가져옵니다. 새 바구니 버전은 이전 버전을 보존하며 접수/추가 후 한 번만 소비합니다.
- 일반 직원은 접수·추가만 가능, 캐시어/매니저가 확정합니다. 수량 수정·취소에는 승인 비밀번호와 사유가 필요합니다. 모든 주문 변경에 직원·지속 기기번호·초 단위 시각·테이블·품목 수량 전후·승인자를 기록합니다.
- `ORDER_DEVICE_REQUIRED=false`: 어느 휴대폰·태블릿·PC에서도 직원 공용 계정으로 로그인합니다. 기기 연결번호·기기 등록을 요구하지 않고 기존 기기 이력은 보존합니다. `STAFF_USERNAME`과 비밀 설정 `STAFF_PASSWORD_HASH`로 검증하며 관리자 비밀번호·세션 키는 유지합니다. 로그인 뒤 직원번호로 실제 접수자를 기록합니다. 직원 중지/퇴사 시 해당 직원 세션은 차단합니다. 공용 직원 로그인은 관리자/캐시어 권한을 주지 않습니다. 공용 세션은8시간이며 비밀번호 해시 변경 시 기존 세션은 무효화됩니다.
- `/cashier`는 관리자 이동 및 운영 메뉴, 일/월/연 주문 목록, 수동 현금/카드/이체 결제 완료 기록, 테이블 종료, CSV/인쇄를 제공합니다. 외부 결제 청구·송금 기능을 활성화하지 않습니다.
- 정산·통계는 태국 결제 기록일 기준 일/주/월/연·지정 기간, 메뉴별 수량/금액, 결제 방식별 매출을 보여줍니다. 미정산·취소 금액은 결제 매출과 구분합니다.
- 직원은 사진 업로드/미리보기/확대, 월급/일급과 금액, 근무 시작/종료 시각, 급여 마감·지급일, 입퇴사일, 지급 방식·보류·사회보장 설정을 관리합니다. 퇴사일은 목록 가장 우측입니다. 사진은 관리자만 접근합니다.
- 출퇴근 기록과 승인 OT를 급여 계산에 불러올 수 있습니다. Payroll은 직원 목록과 별도이며 ERP 원본의 월급/일급·은행/현금, 재직/퇴사 분류, 마지막 급여 기간·근무일·OT 계산 및 인쇄 엔진을 사용합니다. 관리자 OT 배율/수동 금액, 미지급/지급 기록/보류, 과거 급여를 보존합니다. 인쇄 로고는 사이트 설정에서 변경합니다. 지급 기록은 장부 기록이며 송금을 실행하지 않습니다.
- `백업 · 복원`: 회사별 비공개 R2에 암호화한 문서·예약·직원·급여·출퇴근·주문·상품·바구니·감사 이력을 저장합니다. 매일 예약 작업과 수동 백업을 지원합니다. 삭제는 보관함 이동이며 이전 버전/백업의 자료 선택 복원은 새 변경 이력으로 남습니다. 일반 관리자로 이력·백업을 영구 삭제할 수 없습니다. 직원 암호는 복원해도 현재 암호를 유지합니다. 과거 기기 기록을 복원해도 접근 권한은 부여하지 않습니다.
- ERP 원본 스냅샷·해시는 `server/vendor/erp-source/PROVENANCE.json`, 기존 GMP/Accounts/payroll 출처는 `POS-ENGINE-PROVENANCE.json`에 있습니다. 다른 회사 직원/급여/고객 데이터는 이관하지 않습니다.

## 빌드 및 적용

`dist/`의 HTML·일반 JS·번역 JSON은 직접 관리하는 원본 정적 파일이며, 전체 폴더를 지우고 재생성하지 않습니다. `build:engines`가 생성하는 파일은 `dist/vendor/erp-hr.mjs`, `dist/vendor/erp-payroll-print.mjs`, `dist/payroll-list-buckets.mjs` 등 명시된 엔진 출력입니다. 일반 화면 수정은 다음 엔진 빌드에서 덮어쓰지 않습니다.

`npm ci --ignore-scripts` → `npm run build:engines` → `npm test`. esbuild 0.28.2 고정, 저장한 원본 해시를 검증하고 외부 원본 저장소 없이 엔진을 빌드합니다. 테스트는 실제 SQLite 트랜잭션을 사용합니다.

기존 D1에 0004·0005 마이그레이션 적용 후 `MYEONGGA_COMMERCE_ENGINE=web-v1`인 Worker를 배포합니다. 먼저 Cloudflare 내부 복원 지점을 확인하며, 별도 승인된 전체 DB export는 비공개 로컬에 보관합니다. `ACCOUNTS_SESSION_WRAP_KEY`는 기존 비밀 설정을 유지하며 운영에 LOCAL_ADMIN을 넣지 않습니다. 로컬 테스트 직원·급여·테이블·주문은 운영에 복사하지 않습니다.

현재 `templates/restaurant-v1`은 이전 기능 스냅샷입니다. 최신 기능은 이 저장소의 server/dist/migrations 및 출처 문서 기준입니다.

직원 공용 계정 설정은 `scripts/configure-staff.mjs`에 비밀번호를 표준입력으로 전달합니다. `--remote`는 명가 Worker의 STAFF_PASSWORD_HASH만 갱신하며 기존 관리자/암호화 키는 변경하지 않습니다. 운영 비밀번호는 코드·문서에 기록하지 않습니다.

다른 컴퓨터에서 이어가기는 `CODEX_HANDOFF.md`와 `handoff/README-KO.md`를 참조합니다. Mac/Windows 설치기는 Git bundle로 코드를 복원하고 운영 데이터를 제외한 로컬 환경을 준비합니다.

현재 운영 주문 로그인은 `ORDER_LOGIN_MODE=account`입니다. 지정된 주문 전용 계정으로 바로 층/테이블을 선택하며 HR 직원 등록·재직/퇴사 상태를 검사하지 않습니다. 관리자/캐시어 권한과 분리합니다. 개인 직원 로그인 모드는 코드에 보존하되 운영 주문 계정 모드와 혼동하지 않습니다.

## Table QR ordering and kitchen tickets

- Use **Table QR sessions** in the cashier or admin workspace to open and print a code for a table. The code expires after three hours and stops accepting orders when the table closes or the cashier ends the QR session.
- Staff and guest orders both go to the cashier for confirmation. The kitchen screen lists approved tickets, tracks receipt and printing, and shows only changed quantities on additional or correction tickets. Confirm physical printing in the browser workflow.
- For an existing M31 Print iPad station, configure a dedicated `KITCHEN_PRINT_DEVICE_KEY` Worker secret (at least 32 characters) and the same device key in the app. Set the server to `https://myeong-ga.com` and choose Print mode. Selecting **Print ticket** on the kitchen tablet records receipt and queues an A5 job for the station. Use one station per device key.
