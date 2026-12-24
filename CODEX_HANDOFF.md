# 다른 컴퓨터의 Codex에서 명가 작업 이어가기

## 먼저 확인

- 저장소: https://github.com/Saboothailand/myengga-restaurant.git · main
- 운영: https://myeong-ga.com (기존 https://myengga.m31.app 유지) · 관리자 `/admin` · 주문 `/order` · 캐시어 `/cashier`
- 기존 회사·Worker·D1·R2·도메인은 `wrangler.json` 기준으로 유지. 신규 리소스를 만들지 않는다.
- 이전 기능 배포: d451c5c, 운영 검증 aed362a, Worker `51e6eaac-c782-4481-a99f-1d62fe672fde`. 이 설치 패키지의 정확한 소스 커밋·마지막 배포 정보는 패키지의 `MANIFEST.json`을 읽는다.

## 현재 동작과 사용자 지시

1. 태국어 중심 명가 식당 사이트, 한국어·영어 공개 페이지와 금색 로고·파비콘·메뉴북·Google Maps·매거진 유지.
2. 관리자: 주문 관리(예약·주문·테이블), 직원 관리(출퇴근·직원·급여), 사이트 관리·백업. 한글 왼쪽·영어 오른쪽, 모바일 햄버거, White/Black.
3. 주문은 모든 기기에서 반응형. 언어 → 주문 전용 개인 계정 로그인 → 층 → 테이블 → 메뉴/수량 → 바구니 → 접수. 직원 사진은 주문 로그인 조건이 아님.
4. 기기 등록은 비활성. `ORDER_LOGIN_MODE=numbered`: `0001`–`0500` 및 `staff`를 HR과 별개의 `order_account`로 저장하며 비밀번호는 PBKDF2 해시. 관리자 계정·암호화 키 유지.
5. 일반 직원은 접수·추가만. 캐시어/매니저는 확정·처리완료·수동 결제 장부 기록. 수정·취소에는 승인 암호와 사유. 실제 결제 청구/송금은 활성화하지 않음.
6. 저장/삭제 전 공통 확인창, 처리 후 성공/실패 알림. 추가·수정·삭제 후 자동 갱신. 상단 '다시 불러오기' 제거 및 빈 공간 축소.
7. 삭제는 복원 가능한 보관함/문서 이전 버전. 감사·백업은 지우지 않음. 진행 중 주문이 있는 테이블은 삭제 차단 및 사유 표시.
8. HR 사진/확대, 월급·일급·근무시각, 퇴사월 분류, 별도Payroll, 관리자OT 및 원본 ERP 인쇄. 인쇄 로고는 설정 가능.

## 엔진과 검증

- Web 공통 엔진 원본 ad9cb94e: `server/vendor/web-commerce`. ERP 원본: `server/vendor/erp-source`. GMP/Accounts 출처: `POS-ENGINE-PROVENANCE.json`.
- 원본 해시 검증/재현 빌드: `npm run build:engines`.
- 자동 테스트48개 통과. `docs/WORKFLOW-QA-20261130.md`에 실제 브라우저/서버 검증 범위와 한계가 있음.
- 최근 브라우저에서 QA직원 등록·수정·삭제·복원, QA테이블 등록·삭제, 최초1500+추가850=2350THB 주문 접수·확정·완료·자동 갱신, 공용 로그인/로그아웃 확인. 로컬 QA직원/테이블은 종료 후 보관함으로 이동. 운영에는 테스트 자료를 넣지 않음.
- 사진 업로드/조회/권한은 실제 JPG바이트로 API 검증. 파일선택 UI는 자동화 연결중단 때문에 미완료. 이후 확인할 때 이 한계를 숨기지 않음.

## 새 컴퓨터 실행

Node.js22.13 이상과 Git 필요. 설치 패키지의 Install.command(macOS) 또는 Install.cmd(Windows)를 실행하거나, 저장소에서:

```sh
npm ci --ignore-scripts
npm run setup:local
npm run db:local
npm test
npm run dev
```

`http://localhost:8147/admin`은 루프백 전용 로컬 관리자. 새 로컬 DB의 직원·테이블은 비어 있음. 기존 컴퓨터의 .wrangler/.dev.vars/실제 데이터를 옮기지 않으므로 정상임.

로컬 주문 테스트용 공용 암호는 설치 과정에서 직접 정한다. 수동 설정은 `node scripts/configure-staff.mjs`에 암호를 표준입력으로 전달한다. 이는 로컬 `.dev.vars`만 설정하며 `--remote`를 붙이지 않는다. 운영 암호를 바꾸거나 다시 만들 필요 없음.

## 운영 수정/배포

`npm run cloudflare:login`에서 기존 Cloudflare 계정으로 로그인(새 컴퓨터의 사용자 직접 인증 필요). 그 뒤 `npm run deploy:check` → 필요한 영향 테스트 → `npm run deploy`. 배포는 설치 과정에서 자동 실행하지 않는다.

운영 비밀 설정은 Cloudflare에 보존되어 새 컴퓨터에서 복사할 필요 없음. `scripts/configure-admin.mjs --remote`는 관리자 암호/세션 키를 바꾸므로 이어가기 목적으로 실행하지 않는다. 실제 직원/예약/주문/급여 DB export나 이관은 별도의 구체적 요청 없이 하지 않는다.

## Codex에 붙여 넣을 문구

> 이 폴더의 AGENTS.md와 CODEX_HANDOFF.md, docs/WORKFLOW-QA-20261130.md를 읽고 명가 작업을 이어가줘. 기존 myengga.m31.app 회사·배포 연결을 유지하고, 새 프로젝트나 새 DB를 만들지 마. 현재 코드와 Git 상태부터 확인하고 내가 추가로 요청한 수정만 진행해줘.

현재 운영 주문 로그인은 `ORDER_LOGIN_MODE=account`입니다. 지정된 주문 전용 계정으로 바로 층/테이블을 선택하며 HR 직원 등록·재직/퇴사 상태를 검사하지 않습니다. 관리자/캐시어 권한과 분리합니다. 개인 직원 로그인 모드는 코드에 보존하되 운영 주문 계정 모드와 혼동하지 않습니다.

## 2026-11-30 주문 계정 개정

사용자가 지정한 500명 개인 계정 및 staff를 주문 전용으로 사용한다. HR 재직 조건이 없으며 관리자/캐시어 권한이 없다. 생성 스크립트는 기존 계정을 덮어쓰지 않는다. `.local/order-accounts-provision.sql`은 해시·개인 계정 자료이므로 커밋하거나 설치 ZIP에 넣지 않는다. 과거 공용 로그인 검증 기록은 당시 상태이며 현 운영 모드와 구분한다.

주문 계정은 인증만 별도로 보유하며, 동일 직원코드 HR 카드의 이름·사진·근무/급여 관리 및 직원별 주문 이력에 연결됩니다. 카드 등록 전 주문도 코드로 조회하며 등록 후 주문/추가 품목에는 HR ID를 스냅샷으로 보존합니다. 직원관리에서 미등록 주문 계정을 선택하여 직원카드를 등록할 수 있습니다. HR 급여/사진은 주문 로그인 응답에 노출하지 않습니다.

관리자 테이블관리에서 층을 추가/삭제하며 주문 화면과 공유합니다. 층의 테이블을 먼저 정리한 후 삭제하고, 삭제 자료는 보관함에서 복원합니다. 층/테이블 추가·삭제 시 확인창과 자동 갱신을 유지합니다.

## 2026-12-12 공식 도메인

`myeong-ga.com`과 `www.myeong-ga.com`을 기존 `m31-myengga` Worker에 연결했다. www는 apex HTTPS로308하며 기존 m31.app주소도 유지한다. `PUBLIC_ORIGIN=https://myeong-ga.com`은 공개 canonical·메뉴북·사이트맵용이다. `APP_ORIGIN=https://myengga.m31.app`은 기존 관리자 세션 암호화 문맥이므로 도메인 변경을 이유로 바꾸지 않는다. 새 주소와 기존 주소는 같은 회사·D1·R2·메뉴 데이터를 사용한다. 상세 운영 검증은 `docs/CUSTOM-DOMAIN-20261212.md`를 참조한다.

## 2026-12-12 주소·인쇄물 통일

현재 고객용 주소·메뉴 QR·메뉴 PDF 표지·직원 매뉴얼은 `myeong-ga.com`이다. 기존 m31.app 고객 경로는 301로 새 도메인에 연결하며 직원 운영 경로/API와 세션 암호화용 APP_ORIGIN은 유지한다. 새 테이블 QR은 PUBLIC_ORIGIN을 사용한다. 명함 원본의 URL/QR도 새 주소임을 실제 PDF 렌더 판독으로 확인했으며 인쇄판은 그대로 보존했다. 현재 메뉴 발행 버전 `20261212-official-domain`; 재제작 시 `scripts/lib/menu_cover_domain.py`가 표지의 공식 주소를 유지한다. 자세한 범위는 `docs/OFFICIAL-ADDRESSES-20261212.md`.

표지 후속 개정: 현재 버전 `20261212-cover-address`. 하단 중앙 `myeong-ga.com`은 밝은 금색 16pt이며 온라인 첫 페이지는 release의 `coverPreview`(`page-01-address.jpg`)를 따른다. 본문 페이지는 기존 previewPrefix를 유지한다. 과거 페이지 이름을 표지 경로로 하드코딩하지 않는다.

명함·메뉴 QR 재검수: 현재 버전 `20261212-cover-website-qr`. 메뉴 표지에 주소뿐 아니라 메뉴북 QR도 포함하며 `coverQr`와 `coverPreview`에 기록한다. 뒷면 명함 A/B 실제 인쇄 PDF·검토 PDF·PNG 및 인쇄 ZIP 대조 완료. 재검수에서 발견한 기존 메뉴 PDF의 QR 누락과 보완 근거는 `docs/MENU-CARD-QR-AUDIT-20261212.md`.

테이블 주문 QR 출력: 직원 주문 화면에서 테이블 번호를 찾아 `테이블 QR 발급·인쇄`를 누르면 서버 시각·담당 직원 아이디/이름·테이블·주문 QR을 80mm로 출력 요청한다. 로그인 직원 자동 지정 및 캐시어의 담당 직원 선택을 지원한다. guest 인증 주체와 별도로 order.serviceEmployee를 보존하며 캐시어/주방 표시와 연결한다. 상세 동작·검증·실물 출력 한계는 docs/TABLE-QR-SLIP-20261212.md.

## 관리자 4차·배달 수동 통합 · 로컬 구현

이번 기능은 커밋까지만 하며 배포하지 않는다. 최신 상태/검증은 `docs/FOURTH-ADMIN-OPERATIONS-20261212.md`, `docs/DELIVERY-INTEGRATION-PHASE1-20261212.md`를 참조한다.

- 직원 추가 프로필과 원천징수는 기존 employee JSON에 추가. HR 개인 암호와 주문 전용 계정은 합치지 않는다. CSV 신규 암호 자동 생성 금지.
- CSV 가져오기 `/api/admin/import`: 미리보기/열 오류/메뉴별 덮어쓰기 승인→기존 암호화 백업→단일 DB batch+버전 이력. 양식은 docs/csv-templates. 레시피 사이즈 열이 없으므로 사장님 결정대로 첫 variant만 재료 교체, 다른 사이즈 유지, 확정 release는 건드리지 않음.
- recipe steps/content/part names/kitchenNotesI18n에 4개 언어. 기존 문자열도 보존. PDF는 전체 KO/TH/MY TrueType 글꼴을 포함해야 하며 subset으로 바꾸면 빈 글자가 재발할 수 있다. 글꼴 출처 문서/보존 테스트 유지.
- VAT 기본 포함7%, 서비스 기본 꺼짐0%. order.totalMinor 저장은 메뉴 합계 그대로, 새 finance snapshot이 청구액이다. 과거 주문 snapshot 임의 생성/재계산 금지. 공통 엔진 서비스차지는 별도 상품 항목, 배달은 서비스차지 없음. 채널 가격을 위해 매장 variant 가격을 덮지 않는다.
- `/attendance`는 HR 개인 암호+서버 태국 시각, 승인 대기/중복 방지, 다른 직원 기록 비공개. 실제 기기 제한/자동 누진세/AI 번역 미구현.
- `/api/pos/daily-close` 마감 후 결제 수정 잠금은 transaction guard를 제거하지 않는다. 관리자/매니저 사유 해제만 허용. 플랫폼 결제는 현금 시재에서 제외.
- 배달은 기존 주문/주방 큐/결제/정산 사용. 채널은 매장만 기본 활성, GP/VAT 여부 미확인(null). 외부 API·웹훅/실재고 차감은 활성화하지 않는다. 취소는 기존 승인 암호와 사유를 유지한다.

## 2026-12-12 후속 배포 승인·운영 반영

사용자가 이후 “모두 커밋하고 배포해줘”로 push·배포를 승인했다. 기능 ce14101(3차 12e1db6 포함)을 GitHub main에 push하고 기존 Worker에 배포 완료. 운영 Version ID `13bb7abb-8218-4f71-b9f2-210f81bc5ed6`. 앞선 “로컬 구현/미배포” 문단은 당시 상태이며 최신 운영 증거는 `docs/DEPLOYMENT-OPERATIONS-20261212.md`다. 공개/관리자/새 운영 페이지 HTTP와 자산 해시·비로그인 API 차단 확인. 운영 업무 테스트 데이터는 만들지 않았다.

## 2026-12-12 5차 다듬기·아이 동반 요청 배포

사장님의 후속 push·배포 승인에 따라 5c13f85와 07763e2를 기존 Worker에 반영했다. Version ID `2a307265-ad5d-419f-a846-14d334e92570`. 전체 테스트 227개 통과. 운영 읽기·자산 해시 검증과 한계는 `docs/DEPLOYMENT-FIFTH-FAMILY-20261212.md`. 출퇴근 전용 입력 초기화, 배달 설정 압축 표, 관리자 라벨 수정, 아이 동반 요청 6종(주문 시 동적 추가, 음료는 서비스 3종)이 포함된다. 운영 DB/암호/인쇄 시점은 유지했다.

## TableOne POS 1차 · 2026-12-13 · 커밋 전용

`docs/tableone-round1-findings.md`에 조사·구현·검증·현장 확인 범위를 기록했다. 이번에는 운영 쓰기, push·배포를 하지 않는다. `0007_fiscal.sql`은 미적용 상태이며 별도 출시 절차로 적용해야 한다. 설정 기본 비활성, 실제 세무/기기/PromptPay 정보는 입력하지 않았다.

- POS 영수증은 `policy/fiscal-settings`와 새 scoped fiscal tables를 사용한다. 주문번호와 영수증 번호를 혼동하지 않는다. 결제/번호/감사 기록을 같은 D1 batch로 저장하는 CAS와 마감 guard를 유지한다.
- 원 영수증·정식 계산서·감액·Z 문서는 불변이다. 취소/환불/사본은 이력으로 추가한다. 발행한 기기의 접두어를 바꾸거나 counter를 재설정하지 않는다.
- fiscal 결제가 시작된 주문의 가격/수량 변경·이전 버전 복원은 금지한다. 환불 후 새 주문을 사용한다. 할인 또는 세금 정책이 다른 테이블 병합은 거절한다.
- 정산·손익은 원 주문 대신 영수증/감액 projection을 사용해 중복 수납·현금 시재 혼입을 막는다. recipe/GP snapshot의 누적 정수 배분을 유지한다.
- 신규 원장 테이블은 기존 암호화 백업에 포함한다. 손님 영수증 접근값은 해시만 저장하며 소스·문서에 실제 접근값을 남기지 않는다.
- 브라우저/격리 SQLite 검증과 실물 프린터·돈통·국세청 승인 완료를 구분한다. 브라우저에서 raw ESC/POS 돈통 펄스는 지원하지 않는다. e-Tax/오프라인/자동 입금 확인/전체 company_id 전환은 범위 밖이다.

사장님 후속 결정: 돈통 자동 열기 연동은 범위에서 제외한다. 수동 돈통과 기존 현금 장부만 사용한다. 계산 기본 화면은 전체 잔액을 자동 확인하고 현금/QR/카드만 먼저 보여 준다. 분할·혼합, 세금계산서·환불·취소, 테이블 이동/병합은 접힌 메뉴로 제공한다. 계산·승인·저장 규칙은 유지한다. 상세 검증은 `docs/tableone-simple-checkout.md`. 커밋만 하며 push·배포하지 않는다.

## TableOne 운영 배포 · 2026-12-14

사장님이 후속 “푸쉬 배포해”로 push·운영 배포를 승인했다. 앞선 커밋 전용·운영 DB 쓰기 금지는 이 배포에 필요한 추가 스키마 적용 범위에서 변경됐다. 소스 `4624658`(POS `137ec52` 포함)을 origin/main에 push하고 기존 Worker에 배포했다. 운영 버전 `48072974-25c4-4e01-8984-1e4043f94d14`. `0007_fiscal.sql`만 원격 적용: 새 영수증 테이블·제약 추가, 기존 업무 자료 수정 없음. 돈통 연동 제외 유지. fiscal 설정은 비활성이고 영수증 기록은 0건이다. 실제 세무·기기 값을 임의로 넣거나 기능을 켜지 않았다. 배포·검증 증거와 확인 범위는 `docs/DEPLOYMENT-TABLEONE-20261214.md`.

## TableOne 2차 · 2026-12-14 · 커밋 전용

현재 요청은 다시 커밋 전용이다. push/배포/운영 D1·R2 쓰기를 하지 않는다. 조사와 구현/브라우저 한계는 `docs/tableone-round2-findings.md`.
- 관리자 세션을 캐셔 운영 API에 한해 인정한다. 처리자 이름은 검증된 admin.name, 승인 암호 검증은 유지한다.
- 직원별 전용 캐셔 자격은 pos_records/cashier_account, HR pin_hash와 분리. 별도 HttpOnly 캐셔 세션은 cashier 역할만 가진다. 사용 중지/재설정/직원 비활성화를 매 요청에 재검증한다. 관리자 API에 캐셔 세션을 인정하지 않는다.
- `0008_cashier_accounts.sql`은 회사·사이트별 아이디 중복 방지 인덱스다. 로컬 fixture에만 적용했고 운영 미적용. 별도 출시 승인 시 적용 필요.
- 캐셔 폼만 new-password/초기화 적용. 관리자 및 주방 저장 로그인 정책은 유지한다. 영수증 설정 저장은 칸별 오류와 저장됨을 로컬 표시한다. 계산·번호·인쇄·재고 규칙 변경 없음.

## TableOne 2차 운영 배포 · 2026-12-14

사용자의 후속 “푸쉬하고 배포해”로 2차 코드 `76c9091`을 origin/main에 push하고 기존 Worker에 배포했다. 운영 버전 `a3a09b8a-2f8b-4604-bd00-c4e1b2a49119`. `0008_cashier_accounts.sql` 유일 인덱스만 운영 적용 완료. 운영 직원/주문/결제/예약/재고 변경 및 캐셔 계정 생성 없음. 실제 /cashier에서 계정 없음·관리자 로그인 안내를 확인했다. 운영 관리자 세션으로 결제/환불을 시험한 것은 아니며, 실제 Chrome 저장 암호 자동 채움 확인도 현장 항목으로 유지한다. 세부 증거는 `docs/DEPLOYMENT-TABLEONE-ROUND2-20261214.md`.

## TableOne POS 사용 해제 긴급 수정 · 2026-12-14 · 커밋 전용

후속 긴급 요청은 다시 커밋 전용이며 push/배포/운영 D1·R2 접근을 하지 않는다. `docs/tableone-hotfix-fiscal-findings.md` 참조. 발행 이력으로 enabled=false를 막는 조건을 제거하되 기존 기기 접두어/문서/counter는 보존한다. enabled는 새 receipt/invoice 발행만 제어하며 기존 재출력·승인 환불·원장 projection과 기존 Z 승인 재마감은 꺼도 유지한다. 과거 자료를 삭제하거나 설정을 임의로 끄지 않았다. 사장님 확인·별도 배포 뒤 운영에서 사용 안 함 저장이 필요하다. 새 migration 없음.

## POS 사용 해제 긴급 수정 운영 배포 · 2026-12-14

사용자 후속 “푸쉬 베포해줘”로 `90e3086`을 origin/main에 push하고 기존 Worker에 배포했다. 운영 버전 `f43b8ee5-cca4-486d-bd03-f2e9875813ea`. migration/운영 설정/문서 변경 없음. 운영 페이지 8개·변경 정적 파일 6개 일치 및 비로그인 API 차단 확인. POS 사용 설정은 자동으로 끄지 않았다. 관리자가 사이트 설정에서 사용 안 함을 저장해야 한다. 증거: `docs/DEPLOYMENT-FISCAL-HOTFIX-20261214.md`.

## 2026-12-20 최종 메뉴북 게시

사용자가 PDF 검토 후 “적용 사이트 메뉴”로 게시를 요청했다. 앞선 메뉴 샘플의 “커밋까지만/미배포”는 당시 상태다. 최종 숯불 전면 표지판을 기존 메뉴북에 반영하고 `9d4eda6`까지 push·배포했다. Worker `e87c50e6-cf03-494f-8416-b32ebc1eeb85`. PDF는 검토/Drive와 동일 SHA-256 `fb1004f3825b4f4b86127c58fb378119e1264436b7c8acc94a30fa6df5b660ae`, 26쪽/22,967,867 bytes. 온라인은 예약 양식 포함27쪽. 숯불 표지1/기존 검정 QR표지2, 나머지25쪽 보존. 메뉴 가격 JSON·직원·급여·프린터·운영 업무 DB 설정은 변경하지 않았다. 미확정 점심 시간/구성/세트 가격/운영 여부의 표시를 유지한다. 메인 히어로 `2c83d58`도 유지한다. 상세 검증과 재현은 `docs/MENU-PUBLISHED-20261220.md`.

## 2026-12-20 표지 순서 후속 수정

사용자가 두 페이지 스크린샷을 보내 순서 교환을 요청했다. 검정·금색 QR 표지가 **1쪽**, 숯불 사진 소개가 **2쪽**이다. `b5f1059` push 및 Worker `ae1690a0-2783-4e72-a5ec-f1dc033a388c` 배포. PDF 26쪽/온라인 예약 포함27쪽 유지. 모든26쪽의 내용 스트림·사진 보존, 앞두쪽의 순서만 교환했다. 현재 PDF SHA-256 `548ad2e50b2e17b64f030bda0ba438db4ca45dd8a7cf15cdc1a6250dbb9d7729`, 22,967,847 bytes. `scripts/publish-menu-front-cover.mjs`도 이 순서를 재현하도록 갱신했다. 상세 검증 `docs/MENU-COVER-ORDER-20261220.md`.

## 2026-12-20 17쪽 요리 페이지 형식 통일

사용자가17쪽 분할 콜라주를 기존 번호형 메뉴 페이지처럼 고치라고 요청했다. 기존 `menu-board-renderer.mjs`/승인 종이 배경을 재사용해 갈비찜(5)/육회(14)/구절판(75)의 큰 개별 사진, 흰색 이름·가격, 번호 원, 갈비찜 추천1개로 교체했다. 코드 `a81344c`, Worker `9f5d2f72-9d3b-48f0-ad5c-20d8602a7d22` 배포 완료. 다른25쪽·메뉴JSON 보존. 표지는검정1/숯불2, PDF26쪽/예약포함온라인27쪽 유지. 현재 PDF SHA-256 `c615f02862459818016532e050ba93d7ebe0a9e74c4eea7a2941f991be9a9e94`. 현재 재생성은 `scripts/build-menu-signature-layout.mjs`를 마지막에 실행한다. 구표지 게시 스크립트만 실행하면17쪽이이전형식으로 돌아가므로 주의. 자세한 근거/실행/검증 `docs/MENU-SIGNATURE-LAYOUT-20261220.md`.


## 2026-12-20 등심·생갈비 실제 사진 운영 반영

사용자가 사진4장과 교체·배포를 요청했고, 2·3·4번은 생갈비이며2번으로 통일한다고 확인했다. 등심1번·생갈비2번 원본 JPEG를 사이트 메뉴와 메뉴북5·6쪽에 반영했다. 소스`bc7ff61`, Worker `6ef78b0e-e74e-4c98-b2f3-d3a587a72160`. 운영 메뉴 revision12→13, 사진 필드2개만 변경하고 기존 감사·이전 버전 보존. 다른 이름·가격·상품ID·운영 업무 자료·드라이버·포트 변경 없음.

PDF26쪽/온라인27쪽, 검정표지1·숯불소개2·요리17·예약27 유지. 현재 PDF SHA-256 `0235ebf41c13c32b624aea256c1c7ff91768a164c08d29c3f0afaa4941e4f571`,25,185,370bytes. 재생성은 `scripts/build-menu-original-photos.mjs`가 마지막 단계이며 기존 단독 표지/요리 빌드로 덮어쓰지 않는다. 기존24쪽 보존, 원본 저작권 표기를 크롭·삭제하지 않음. 실제 사진 파일은 `dist/assets/menu-originals-20261220/`의1·2번만 게시. 3·4번은 design 참고 폴더에 보관.

상세 검증·운영 증거: `docs/MENU-ORIGINAL-PHOTOS-20261220.md`. 원격 인쇄/80mm 빈 주문서 기능은 별도 조사 보고 후 승인 대기다. 이번 사진 배포에 새 인쇄 기능은 포함하지 않았다. 미추적 `docs/REMOTE-PRINT-INVESTIGATION-20261220.md`를 참고하며 승인 없이 구현/배포로 넘어가지 않는다.


## 2026-12-20 생갈비2번 사진 선명도 후속 보정

사용자가 확대하면 흐릿한2번 생갈비 사진 보정을 요청했다. built-in image_gen 편집으로640×512 원본을1402×1122 AI 보정본으로 만들고 원본은 보존했다. 구도·고기 배치·원본 표기를 비교했으며, 미세 질감은 AI 재구성임을 기록한다. 새 사진은 `dist/assets/menu-originals-20261220/beef-02-enhanced-ai.jpg`. 등심은1번 원본 유지. 메뉴북5·6쪽 반영, 다른24쪽/가격·순서 유지.

소스`e072abb`, Worker `a090d2e2-36d8-4111-ac0d-fc8e60b1aa5f`, 운영 메뉴 revision13→14의 사진 한 필드만 변경. 현재 PDF SHA-256 `4e11cf1bd539d643ea9f13e45eab19a2be88e5454b814e420c1342e38084f374`,24,491,863bytes/26쪽, 온라인27쪽 유지. 보존24쪽을 한 번에 복사해 공유 리소스 중복을 막았다. 현재 재생성도 `scripts/build-menu-original-photos.mjs`를 마지막으로 실행한다. 새 미리보기는 `assets/menu-book-20261220-sharpened/`. 상세 근거·프롬프트·검증은 `docs/MENU-SAENGGALBI-SHARPEN-20261220.md`. 원격 인쇄·주문서 구현은 여전히 승인 대기다.


## 2026-12-20 생갈비 사진 하단 문구 삭제

사용자가 캡처로 지정한 생갈비2번 사진의 오른쪽 아래 문구를 built-in image_gen 편집으로 제거했다. 새 활성 사진은 `dist/assets/menu-originals-20261220/beef-02-enhanced-clean-ai.jpg`(1402×1122). 원본/이전 보정본과 출처 메타데이터는 보존하며, 사용자 요청은 사진 안의 표시 삭제다. 등심1번 사진은 유지한다. 메뉴북5·6쪽과 사이트 생갈비 사진 반영, 다른24쪽/가격/순서/예약 페이지 유지.

소스`c3826f6`, Worker `0ae1dce6-4e28-4f82-b6c1-f9b8b43e71f4`, 운영 메뉴 revision14→15의 사진 한 필드만 변경. 현재 PDF SHA-256 `2877d4ec06e3125180f4e1fc9f00372f47bddc3d896ce944841a34eef7116078`,24,279,438bytes/26쪽, 온라인27쪽. 새 미리보기는 `assets/menu-book-20261220-clean-photo/`. 기존 재생성 `scripts/build-menu-original-photos.mjs`가 마지막 단계다. 상세 근거·프롬프트·검증은 `docs/MENU-CLEAN-PHOTO-20261220.md`. 원격 인쇄/주문서 구현은 승인 대기 상태 유지.


## 생갈비 불판 바닥 사진 후속 게시

사장님의 “사이트 메뉴에 적용해주고 메뉴판에 적용 / pdf” 요청으로 운영기준8752bd0에서 사진·PDF만 별도 반영한다. 기존의 인쇄 작업은 이번 릴리스에 포함하지 않는다. 생갈비 사진1필드와 메뉴북5/6쪽, 다른24쪽·가격·번호·순서 보존. `docs/GRILL-BASE-APPLIED.md` 참고. 마지막 빌드는 `scripts/build-menu-original-photos.mjs`, 기준8752bd0. 검토 PNG·프롬프트는 `design/grill-base-correction/`. PDF26쪽/온라인27쪽, SHA bdd111814cb1750d3fadf7d97ada9bc77f04218d4a88d9415ae4ac5e56c163a3. 운영 배포·메뉴 revision·검증 결과는 완료 후 덧붙인다.

## 2026-12-23 인보이스·부가세 영수증 문서 목록 · 로컬 구현/미배포

관리자 `/admin?section=documents`, 캐셔 `/cashier#documents`에서 기존 발행 스냅샷을 목록으로 조회한다. M31 Invoice 보존 소스의 DocumentTable/ListView를 참고하고 명가 테넌트·기존 fiscal 권한/발행·사본 출력 기능을 재사용했다. 조회·미리보기 GET은 번호/문서/출력 이력/접근값을 쓰지 않는다. 새 DB migration·환경변수 없음. 사용자 요청의 커밋 전용 범위를 유지해 push·배포·운영 데이터 변경은 하지 않았다. 검증/수정 파일은 `docs/FISCAL-DOCUMENT-BOARD-20261223.md`와 전용 preview 폴더를 참조한다.


## 2026-12-24 첨부 PDF 기준 A4 인보이스 양식 · 로컬/미배포

사용자 PDF의 회사/고객 데이터는 가져오지 않고 원본·사본, 회사/PO/고객정보, 6열 품목표, VAT 합계, 서명 3칸 구조를 반영했다. 새 원본 출력은 원본+사본, 재출력은 사본 유지. 80mm/X·Z 기존 경로 보존. 새 인보이스에만 선택 PO를 저장하며 과거 스냅샷/금액은 변경하지 않는다. DB migration·추가 환경변수 없음. 57개 테스트, 3개 언어×2개 화면, A4/80mm 전환·모바일 맞춤, PDF 2쪽과 긴 품목 18쪽, deploy:check dry-run 통과. 실물 인쇄/운영 쓰기/push/배포 없음. 상세 `docs/FISCAL-A4-REFERENCE-20261224.md`.
