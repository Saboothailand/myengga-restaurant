# 명가 주방 자동 인쇄 2단계 구현 보고 — 2026-12-06

## 결과와 검증 범위

코드·seed·인쇄 폰트·검토 CSV·설치 안내를 구현했다. 운영은 변경하지 않았다. 기본 흐름은 pending 접수 → cashier confirm → 주방 티켓이며, 관리자에서 submit을 고르면 티켓 생성만 접수/추가 시점으로 앞당긴다.

- 실행: 새 순수 함수 단위 테스트 `node --test test-kitchen-pure.mjs` **23개 통과**, 변경 JS 문법 검사(`node --check`), `git diff --check`(인계 원문의 Markdown 줄끝 공백 2곳은 원문 보존으로 제외).
- 로컬 마이그레이션: `0006_kitchen_accounts.sql`을 **Wrangler --local D1에 적용 완료**. 별도 `.local/kitchen-implementation/schema.sqlite`에도 0001–0006 스키마를 적용해 두 인덱스를 확인했다. 운영 미적용.
- 실행하지 않음: push, deploy, --remote, 운영 API, npm build/build:engines, tsc, 기존 전체 테스트, 새 패키지 실행/설치.
- 미검증: 통합 API/브라우저 회귀, 실제 Windows Chrome kiosk-printing·USB Xprinter·태국어/미얀마어 조합 실물·네트워크 장애 현장 시험. 순수 함수 테스트를 운영 정상 완료 증거로 표현하지 않는다.
- 인계 원문은 `docs/handoff/myeongga-kitchen-print-handoff.md`에 사용자 메시지 본문 그대로 저장했다(원문의 줄바꿈·파일 끝 상태 유지). M31 외부 레포는 열지 않았다. 확정된 4개 Fontsource 패키지의 폰트 파일만 공식 npm tarball에서 가져왔다.

## 1. 변경·신규 파일과 이유

| 파일 | 구분·이유 |
| --- | --- |
| `docs/handoff/myeongga-kitchen-print-handoff.md` | 신규. 사용자 인계 원문 보관 |
| `dist/menu.json` | 변경. 98개 dictionary my를 inline으로 이관, category.names·variantLabels 추가. 기존 번호·가격·사진·commerceId 유지 |
| `dist/menu-my.json` | 변경 없음. 운영 D1 legacy 문서의 fallback 사전으로 유지 |
| `dist/menu-i18n.mjs` | 신규 순수 함수. 4개 언어 shape, 옵션 가격/legacy 표시 라벨과 번역 라벨, 1회 변환 |
| `scripts/migrate-menu-translations.mjs` | 신규. seed/검토 CSV/가져오기 JSON만 생성하는 재실행 가능한 변환. DB/API 사용 없음 |
| `dist/menu-requests.mjs` | 변경. 요청사항 12개 프리셋의 영어 추가, 기존 labels 보존, legacy request의 preset fallback |
| `server/validation.mjs` | 변경. category.names·variantLabels 및 4개 언어 request 라벨 형식 검사. 새 번역 칸 빈 문자열 허용 |
| `server/pos-catalog.mjs` | 변경. 표시용 name/variant.label 유지 + nameSnapshot/labelI18n 별도 생성, 주문 name·variantNames·requests에 4개 언어 복사. 메모 trim 제거 |
| `server/web-commerce.mjs` | 변경. 상품/옵션 및 주문 품목에도 4개 언어 이름·옵션을 보존. 기존 commerce 저장 트랜잭션 재사용 |
| `dist/menu-translation-import.mjs` | 신규 순수 함수. 운영 메뉴의 ID·번호·가격·사진을 건드리지 않는 번역 전용 미리보기 merge |
| `dist/menu-translations.json` | 신규. 번역 가져오기용 seed 자료. request 프리셋을 항목별로 펼쳐 포함 |
| `dist/admin.html`, `dist/admin-manuals.mjs`, `dist/admin-manuals.css` | 후속 추가. 관리자 하단·도움말의 주방 PC 매뉴얼, 7단계 목차·명령 복사·오류 대응·직접 확인표·인쇄/텍스트 저장. 새 API/DB 변경 없음 |
| `dist/admin.js` | 변경. 분류·옵션·요청사항 4개 언어 편집, 번역 미리보기/승인 후 기존 인증 PUT document 저장, 주방 설정 mount |
| `dist/order.mjs` | 변경. 선택형 주방 메모 textarea(200자). 기존 note 필드/API shape를 쓰며 입력 글자를 번역·trim하지 않음. 기존 로그인/테이블/바구니 흐름 유지 |
| `dist/kitchen-ticket.mjs` | 신규 순수 렌더러. 브라우저와 Worker가 같은 dist 파일을 직접 import. DB·fetch 없음. 모든 언어 줄 lang/폰트, 80mm 박스·검정·큰 수량·옵션·요청·메모·재인쇄 표시 |
| `dist/print-80mm.mjs` | 신규 전송 함수. BOM/iframe → 8개 폰트 face 로드·fonts.ready/check → print → afterprint/정리 타임아웃. 실패 전달·폰트 미확인 결과 반환. DB/상태 API 호출 없음 |
| `dist/kitchen-autoprint.mjs` | 신규. 독립 HTML의 autoPrint 옵션 전송 진입점. iframe 전송에서는 이 script를 제거해 2회 호출 방지 |
| `dist/table-service.mjs` | 변경. 기존 관리자/캐시어 수동 주문서도 공통 렌더러 사용. QR 인쇄·기존 화면의 숨김 시 폴링 중단·수동 완료 처리는 유지. 재인쇄 시도 회차 기록 |
| `server/kitchen-print.mjs` | 변경. 기존 Device 키·서명 큐·claim·결과 경로 보존. HTML을 공통 렌더러로 교체하고 paper A5→80mm |
| `dist/kitchen-print-state.mjs` | 신규 순수 함수. 수량 차이, 불변 claim/result/release 상태 전이, job/PC/owner 검사, 재인쇄 회차, idempotent ACK |
| `server/pos-service.mjs` | 변경. 기존 kitchenTickets 배열 재사용, variantNames/티켓별 접수 직원·시각 스냅샷 전달, submit 상태의 정정 처리, browser claim/result와 감사 저장, 설정 기본값, 기존 수동 재인쇄 회차, 미확인 재인쇄도 목록 유지 |
| `server/pos-api.mjs` | 변경. submit 생성·추가 시에만 queueKitchen 호출 추가. confirm 중복은 kitchenSent 차이 계산으로 방지. legacy 확정 주문 추가 시 baseline 보존 |
| `server/pos-auth.mjs` | 변경. 기존 seal/hash/key 사용, kitchen 별도 쿠키·30일 세션·일 단위 sliding·매 요청 revocation 검사. 기존 관리자 2h/POS 8h 코드 변경 없음 |
| `server/kitchen-permissions.mjs` | 신규 순수 allowlist. kitchen은 자신의 session/tickets/action만 허용 |
| `server/kitchen-api.mjs` | 신규. 주방 로그인/조회/출력 작업과 관리자 설정/전용 계정 생성·조회·변경·중지·강제 세션 폐기. 변경 POST는 same-origin 검사 |
| `server/worker.mjs` | 변경. locale 분기 전 /kitchen 및 새 API 연결, no-store/noindex. 기존 locale·SEO 분기는 유지 |
| `dist/kitchen.html`, `dist/kitchen.css`, `dist/kitchen.mjs` | 신규. 주방 로그인·큰 버튼·대기/완료·기본 OFF 자동 인쇄·5초 background poll·재인쇄·오류·PC journal·통신 복구 |
| `migrations/0006_kitchen_accounts.sql` | 신규. scoped 주방 계정 코드 unique index, 주방 주문 updated_at index. 데이터 seed 없음 |
| `dist/fonts/print/README.md`, `sources.json` | 신규. 출처·버전·SHA-256·라이선스 안내. npm tarball integrity 검증 |
| `dist/fonts/print/noto-sans-kr-korean-{400,700}-normal.woff2` | 신규. 한국어 2개 |
| `dist/fonts/print/noto-sans-thai-thai-{400,700}-normal.woff2` | 신규. 태국어 2개 |
| `dist/fonts/print/noto-sans-latin-{400,700}-normal.woff2` | 신규. 영어/라틴 fallback 2개 |
| `dist/fonts/print/noto-sans-myanmar-myanmar-{400,700}-normal.woff2` | 신규. 미얀마어 2개 |
| `dist/fonts/print/{noto-sans-kr,noto-sans-thai,noto-sans,noto-sans-myanmar}-OFL.txt` | 신규. 4개 SIL OFL 원문 |
| `docs/translations/menu-translations-review.csv` | 신규. 248행 검토 자료 |
| `docs/translations/menu-translations-summary.json` | 신규. 초기 이관 98개·직전 재실행 0개·빈 칸 0개·언어별 집계 구분 |
| `test-kitchen-pure.mjs` | 신규. 순수 렌더러/변환/권한/claim/정정 차이/재인쇄/HTML 준비 테스트 23개. 기존 test-*.mjs 수집 관례 유지 |
| `docs/kitchen-pc-setup.md` | 신규. 사장님용 Windows 설치·Chrome·전원·인증·실물 테스트·장애 대응 |
| 이 보고서 | 신규. 변경 이유·검증·미완료·운영 반영 전제 구분 |

## 2. 기존 구조를 바꾼 부분과 이유

### 표시용 카탈로그와 저장용 스냅샷 분리

기존 english=false 기본 카탈로그는 en을 제외했다. english=true로 일괄 바꾸면 직원 화면의 이름 구조가 바뀌므로 name(ko/th/my)과 기존 variant.label 문자열을 유지하고, 별도 nameSnapshot(ko/th/en/my), labelI18n을 추가했다. 주문 linesFromCatalog는 새 스냅샷을 복사한다. 이후 카탈로그 편집은 과거 주문을 번역·덮어쓰지 않는다.

분류는 label을 유지하고 names(ko/th/en/my)를 추가했다. 항목 my가 우선이며 없으면 기존 menu-my 사전을 읽는다. 기존 가격 파서와 variant ID(commerceId-index)는 유지했다. 번호/가격/사진을 변경하는 번역 가져오기는 하지 않는다.

### 주방 전용 역할과 계정/쿠키 분리

새 역할은 kitchen이다. HR 직원 레코드에 섞으면 일반 직원 관리·급여·캐시어 로그인 검증을 바꿔야 하므로 같은 pos_records 기반의 **kitchen_account kind**를 쓰고, 기존 암호화/비밀번호 함수를 재사용했다. 전용 `__Host-myengga_kitchen` 쿠키만으로 기존 POS/admin API를 인증할 수 없다.

새 `/api/kitchen/{login,logout,session,tickets,action}`은 기존 listKitchen/advanceKitchen/주문 저장을 재사용하는 작은 인증 facade다. 기존 `/api/pos/kitchen`의 cashier/manager 역할과 화면 동작은 유지한다. 관리자 전용 `/api/admin/kitchen/{settings,accounts,account}`는 기존 사이트 admin 인증을 사용한다.

세션은 30일, 만료가 29일 미만 남았을 때 사용 요청에서 새 쿠키를 발급한다. 모든 요청은 계정 active·비밀번호 digest·sessionVersion을 검사한다. 계정 비밀번호 변경/중지/강제 로그아웃은 즉시 서버 검증에서 기존 세션을 무효화한다. 주방 PC는 5초 갱신과 인쇄 직전 재검증에서 이를 감지한다.

### 티켓 생성과 인쇄 상태

기존 kitchenTickets/kitchenSent를 유지했다. 설정은 pos_records(policy/kitchen-settings)의 kitchen_ticket_trigger이며, 값이 없거나 올바르지 않으면 confirm이다. 변경은 기존 revision·감사 저장을 쓴다.

- confirm 기본: create/append는 pending, confirm 때 미전송 수량을 티켓으로 만든다.
- submit: create/append 때 먼저 미전송 차이를 티켓으로 만든다. pending은 유지하고 나중 confirm에서는 같은 수량을 다시 만들지 않는다.
- 추가: kitchenSent와 현재 lines의 차이만 발행한다. 기존 legacy 확정 주문의 baseline은 추가 전에 보존한다.
- 정정: 기존 코드는 confirmed에서 수량 차이 티켓을 만들었다. submit으로 이미 전송한 pending 주문도 정정 차이를 발행하도록 조건을 보완했다.
- 취소: 기존 음수 수량 Cancellation 티켓 방식을 유지했다. 아직 한 번도 주방으로 전송하지 않은 pending 취소는 출력할 티켓이 없다.

브라우저용 claim/result는 기존 주문 revision CAS·감사 트랜잭션을 사용한다. 같은 ticket에서 printing/device-queued 상태는 새 claim을 거절한다. claim jobId/clientId/owner와 결과를 연결한다. PC localStorage journal은 인쇄 전 intent, 요청 뒤 결과를 먼저 저장하고 서버 ACK가 끝나면 지운다.

연결 복구 시 확인된 ACK는 재전송하되 인쇄는 다시 하지 않는다. 브라우저가 종료돼 출력 여부를 모르면 unknown으로 남기고 자동 재출력하지 않는다. 이미 서버에서 바뀐 job의 오래된 ACK는 새 주문 인쇄를 막지 않으며 확인 경고를 남긴다. 인쇄 중 상태는 최소 2분 후 실물을 확인한 사용자가 수동 해제·재인쇄한다.

실패/unknown은 자동 반복하지 않는다. 이 때문에 미확인 한 장은 사람이 확인해야 할 수 있으나, 출력됐을지 모르는 종이를 자동 중복 발행하는 것보다 우선한다. 재인쇄 회차는 **시도 회차**이며 실물 성공 횟수가 아니다.

### 공통 렌더러·전송

`dist/kitchen-ticket.mjs`를 Worker가 상대 import하고 브라우저도 그대로 import하므로 esbuild 빌드/소스 복사 단계가 필요 없다. 장치 큐는 삭제하지 않고 같은 함수를 사용한다. HTML은 DB-free이며 인쇄 시각은 호출자가 전달해 결정성을 유지한다.

옵션/요청은 80mm 폭에 네 언어를 한 줄로 넣으면 성조·결합 문자와 긴 문구가 뭉치므로 **언어별 줄**로 쌓았다. 수량 26pt, 한국어 메뉴 15pt, 나머지 11pt, line-height 1.45, 검정 글자와 solid/dashed 검정 선을 쓴다. 메모는 원문을 escape한 뒤 공백/줄바꿈까지 보존한다.

printHtml80mm는 오직 전송이다. 인쇄 API를 호출하거나 주문 상태를 쓰지 않는다. 요청 성공을 받은 `/kitchen` 호출자가 서버에 결과를 기록한다. 별도 HTML autoPrint 옵션도 가능하되 iframe 전송은 그 진입점을 제거해 두 번 print하지 않는다.

기존 수동 관리자/캐시어 화면의 인쇄도 새 렌더러를 쓰지만 수동 완료 흐름은 유지했다. 해당 화면 재인쇄 버튼은 회차를 감사 기록으로 남긴다. 자동 인쇄는 전용 `/kitchen`에서만 켠다.

## 3. 마이그레이션과 로컬 적용

`migrations/0006_kitchen_accounts.sql`:

1. company_id/site_id/code 범위 kitchen_account 고유 인덱스.
2. kitchenTickets가 있는 활성 주문의 company/site/updated_at 인덱스.

새 테이블·계정·비밀번호·기존 주문/메뉴 데이터는 만들지 않는다. 기존 pos_records/revision/audit를 재사용한다. Wrangler 4.165.0의 **--local**로 0006만 적용됐고 3 commands success를 확인했다. --remote는 실행하지 않았다. 처음 sandbox가 loopback listen을 막아 실패했으며, 로컬 실행 권한을 확장한 재시도에서 성공했다. 별도 SQLite schema fixture도 0001–0006 적용 성공이다.

## 4. 비밀값·환경 변수

새 비밀값/환경 변수는 **없다**. 기존 ACCOUNTS_SESSION_WRAP_KEY를 그대로 쓴다. 운영 키나 관리자 비밀번호를 생성·변경하지 않았다. 브라우저 USB/kiosk 인쇄에는 KITCHEN_PRINT_DEVICE_KEY가 필요 없다. 그 이름은 기존 장치 큐용으로 유지한다. 주방 비밀번호는 관리자가 직접 입력하며 PBKDF2 해시로만 저장되고 조회 응답·문서에 노출하지 않는다.

## 5. 번역 CSV와 검토할 항목

CSV: `docs/translations/menu-translations-review.csv` (UTF-8 BOM).

컬럼: type, id, ko, th, en, my, filled_by, note. 248행 = 메뉴111 + 분류11 + 옵션114 + 프리셋12. 모든 해당 행의 4개 언어 칸이 차 있다. 음식 번역을 무조건 새로 쓰지 않고 기존 영문·태국어·미얀마어를 우선 보존했다.

| 새로 넣은 칸/이관 칸 | ko | th | en | my |
| --- | ---: | ---: | ---: | ---: |
| 메뉴 inline | 0 | 0 | 0 | 98 |
| category.names | 11 | 11 | 11 | 11 |
| variantLabels | 114 | 114 | 114 | 114 |
| 요청 프리셋 | 0 | 0 | 12 | 0 |
| 합계 | 125 | 125 | 137 | 223 |

이는 구조에 새로 넣은 **칸 수**다. 분류는 기존 locales/분류 사전 이관이며 98개 메뉴 my도 기존 사전 이관이다. 새 음식 98개를 번역·원어민 검수했다는 뜻이 아니다. 기존 inline my 13개는 유지했다. 한국어 키 미일치 0개. 재실행 때 추가 이관 0개인 것도 확인했다.

꼭 검토할 부분:

- **맥주 150/170**: 기존 데이터가 가격만 두 개라서 종류/용량을 추측하지 않고 ‘옵션 1/옵션 2’를 네 언어로 넣었다. 실제 생맥/병맥·용량 구분은 사장님 확인 후 수정해야 한다.
- ‘기본/Standard/ปกติ/ပုံမှန်’, ‘소/Small/เล็ก/အသေး’, ‘대/Large/ใหญ่/အကြီး’라는 옵션명이 주방 관행에 맞는지 확인한다.
- 기존 미얀마어 음식명·요청 표현은 사전 그대로다. 미얀마어 직원에게 음식명/‘고명 빼기’ 등 요청 표현을 대조 받는 것이 필요하다. 원어민의 실제 이해도는 미확인이다.

운영 D1에는 쓰지 않았다. 미래 운영 반영 시 관리자 메뉴의 ‘검토 CSV 번역 가져오기 · 미리보기’를 사용한다. 기존 미저장 메뉴 변경이 있으면 먼저 저장하도록 막는다. ID 일치 또는 같은 분류의 (번호, 한국어 이름)으로 맞추고, 미일치는 목록으로 남긴다. 미리보기 후 사장님이 승인하면 기존 `/api/admin/document` 인증·revision 충돌 검사·문서 이전 버전 기록을 사용해 번역만 반영한다. 가격·사진·번호·ID는 유지한다. CSV는 검토용이며 가져오기 원본은 함께 생성한 menu-translations.json이다.

## 6. 사장님이 직접 실행할 로컬 명령

```sh
cd "/Users/kimhwan/.codex/.chatgpt-projects/g-p-6a69fe8161588191b8211fdc9ddef9ae/outputs/myeongga-design"
npm run setup:local
npm run db:local
node --test test-kitchen-pure.mjs
npm run dev
```

- `http://127.0.0.1:8147/admin?section=kitchen`: 주방 계정 생성·시점·강제 로그아웃.
- `http://127.0.0.1:8147/kitchen`: 주방 로그인·수동 확인 후 이 PC 자동 인쇄 켜기.
- `/order`, `/table-order`(로컬 관리자/캐시어에서 생성한 QR 세션 필요), `/cashier`: 접수/확정과 주방 연결 현장 전 로컬 확인.
- `/admin?section=menu`: 네 언어 편집·번역 가져오기 미리보기.

새 컴퓨터에서 의존성이 없으면 사장님이 `npm ci --ignore-scripts`를 먼저 실행한다. 로컬 전용 설정을 사용하며 운영 데이터/키를 복사하지 않는다. 이 작업에서는 dev 서버나 통합 브라우저 테스트를 실행하지 않았다. Windows/Xprinter 설정은 `docs/kitchen-pc-setup.md`를 따른다.

## 7. 인계 8장 체크리스트 상태

| 인계 체크 항목 | 코드/순수 함수 확인 | 현장 확인 필요 |
| --- | --- | --- |
| 4개 언어 각각 자기 폰트·빈 줄 생략 | @font-face/각 lang 줄·생략 테스트 통과 | 네 언어 실제 종이 |
| 태국 성조·미얀마 결합 문자 겹침 없음 | line-height 1.45, 11pt 이상 설정 | 글꼴 shaping·프린터 DPI |
| 80mm 좌우 잘림·긴 이름 줄바꿈 | 80mm border-box/3mm 패딩/word-break 검사 | 드라이버 여백·실제 긴 메뉴 |
| `< > &` 문자 출력 | escape→br 순서 테스트 통과 | 실물 확인 |
| 고정 300/600ms 없이 폰트 대기·오프라인 | fonts.load→fonts.ready→8 face check, 최대5초; 로컬 woff2 | 네트워크 차단·캐시 삭제·재시작 시험 |
| 검정 글자만 | CSS #000·회색 없음 검사 | 감열 농도 |
| 주문서 1장·중복 출력 분기 없음 | submit→confirm 차이 계산, claim/ACK·self-print 제거 테스트 | 두 PC·인쇄 직후 통신 단절 |
| HTML 함수가 DB 조회 안 함 | pure renderer; import에 DB 없음 | 해당 없음 |
| 인쇄 함수가 주문 상태 안 씀 | transport에 API/DB 저장 없음; caller가 결과 저장 | print()와 종이 성공 구분 |
| kiosk-printing + Xprinter 기본 프린터 한 장 | 설치 문서 작성 | **현장 확인 필수, 미검증** |
| 손님 메모 번역 없음 | 입력 원문 저장·escape 출력, 번역 호출 없음 | 태국어/미얀마어 임의 메모 실물 |

## 8. 남은 문제·운영 전 조건

1. 운영 push·배포·D1 migration·메뉴 번역 가져오기·계정 생성은 하지 않았다. 운영에 기능이 생겼다고 볼 수 없다.
2. 기존 주문의 비어 있는 영어/옵션 번역을 현 메뉴로 소급 채우지 않는다. 과거 스냅샷이 없는 언어는 줄을 생략한다.
3. 프린터 상태를 읽는 SDK/USB/ESC-POS를 사용하지 않는다. print() 성공/afterprint는 종이 성공 증거가 아니다. exactly-once 실물 보장은 할 수 없고 미확인 작업은 확인·재인쇄가 필요하다.
4. 5초 background interval을 설정했지만 Chrome timer throttling/탭 폐기/OS sleep을 이길 수 없다. 설치 문서의 전원·전용 브라우저 조건과 현장 시험이 필요하다.
5. 폰트는 같은 사이트 정적 파일로 제공한다. 첫 다운로드 전에 오프라인이면 로드할 수 없다. 완전한 offline-first 사이트/폰트 service worker는 이번에 넣지 않았다. 최대5초 후 미확인 표시로 인쇄할 수 있으므로 글자 확인이 필요하다.
6. 미얀마어 원어민·실물 검수, API/브라우저 통합·기존 전체 회귀는 미실행이다. 허용된 새 순수 함수 테스트만 실행했다.
7. Epson Server Direct Print 전송/ePOS/bitmap은 아직 구현하지 않았다. 새 transport가 공통 렌더러 결과와 같은 claim/result 계약을 사용하도록 확장할 수 있다. 기존 장치 큐는 유지했다.

## 관리자 화면 매뉴얼 후속 추가

2026-12-06 사용자 요청으로 관리자 화면 하단과 왼쪽 도움말에 설치 매뉴얼을 연결했다. `/admin?section=manuals`에서 로그인 후 열리며, 일반 콘텐츠 저장 버튼은 숨긴다. 문서 내용·크롬 실행 명령은 화면 안에서 확인하고 복사할 수 있다. 인쇄는 매뉴얼 본문만 A4로 출력하고 관리자 메뉴·툴바는 제외한다. 확인표는 운영 상태가 아니라 사용자의 직접 체크 기록이며 localStorage에만 저장한다. 새 테스트·빌드·운영 호출 없이 JS 문법·정적 연결만 확인했다. 배포/push 미실행.
