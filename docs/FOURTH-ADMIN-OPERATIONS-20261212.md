# 명가 관리자 4차 기능 추가 결과 · 2026-12-12

## 범위와 승인

3차 보고서 근거를 다시 확인하고 파일·API·레코드별 계획을 먼저 보고했다. 사장님이 VAT/서비스차지를 주문 금액에 연결하는 기존 주문 합계 연결부 수정을 승인했다. 사이즈 열이 없는 레시피 CSV는 **대표 사이즈(현재 메뉴의 첫 번째 variant)에만 적용하고 나머지는 유지**하도록 사장님이 선택했다.

작업 도중 배포 요청이 있었으나, 뒤이어 받은 배달앱 통합 지시문의 최종 원칙이 **커밋만, push·배포 금지**이므로 두 기능 묶음 모두 로컬 구현·검증·커밋까지만 한다. 운영 설정·계정·직원·급여·주문·백업·메일에 테스트 자료를 넣지 않았다. 실제 결제·송금·급여 지급은 실행하지 않는다.

## 1. 변경 파일·API·저장 구조

SQL 테이블/컬럼 추가·이름 변경·데이터 마이그레이션: **없음**. 기존 회사/사이트 범위의 `pos_records` JSON과 GMP 버전/감사 이력을 사용한다. 운영 마이그레이션을 실행하지 않았다.

| 기능 | 근거 및 변경 파일·함수 | API·추가 데이터 |
|---|---|---|
| 직원 추가 항목 | `dist/hr-admin.mjs employeeEditor/mountEmployees`, `dist/employee-profile.mjs`, `server/employee-profile.mjs`, `server/pos-api.mjs employee`, `server/pos-hr.mjs roster` | 기존 직원 API/`employee.body.profile`: phone, language, bankName, bankAccount, bankHolder, weeklyOff(0=일요일), workPermitExpiry. 기존 급여/비밀번호 컬럼 유지 |
| CSV 가져오기 | `dist/import-schema.mjs parseCSV/importSchemas`, `dist/csv-import.mjs openImport`, `server/imports.mjs previewImport/importsAPI`, `server/worker.mjs` | 새 `/api/admin/import` preview/save. 기존 employee/recipe_ingredient/recipe 저장. 결과는 새 kind `import_run`. 기존 `createSnapshot`으로 암호화 백업 후 하나의 DB batch에 저장/버전/감사 이력 기록 |
| 레시피 4개 언어 | `recipes-admin.mjs wordsEditor/langSwitch/partsEditor/kitchenNotesEditor`, `server/recipes.mjs recipeData/kitchenState`, `recipe-languages.mjs`, `recipes.mjs`, `recipe-reading.mjs`, `recipe-book-layout.mjs` | `parts[].names`, `kitchenNotesI18n` 추가. 기존 name 문자열·kitchenNotes 문자열 배열 보존. content/steps.text/note는 원래 4개 언어 형식. CSV 레시피에는 draftStatus=writing 추가 |
| 인쇄 글꼴 | `recipe-book-assets.mjs`, `client/recipe-pdf-export.mjs`, 재빌드한 `dist/recipe-pdf-export.mjs`, `recipe-print.mjs`, CSS | 4개 인쇄 언어. KO 기본 TTF와 Thai/Myanmar 전체 TTF를 PDF에 포함. 글자군 단위 줄바꿈. 기존 WOFF2 주방 글꼴은 그대로 유지 |
| VAT·서비스차지 | `dist/finance-math.mjs financeAmounts`, `server/finance.mjs financePolicy/validateFinancePolicy`, `pos-api.mjs`, `web-commerce.mjs checkoutCatalog/applyFinancePersist/updateOrder`, `order-statistics.mjs`, `order.mjs`, `pos-admin.mjs` | `/api/pos/finance-settings` 및 관리자 경로. 기존 policy kind의 finance-policy. 신규 주문 `body.finance`에 정책/공급가/서비스/VAT/청구합계 snapshot 저장 |
| 하루 마감 | `server/finance.mjs dailyReport/financeAPI/orderLockSQL`, `pos-dal.mjs`, `web-commerce.mjs`, `dist/finance-admin.mjs financePanel/closePrintHTML`, `sales-admin.mjs` | `/api/pos/daily-close` 및 관리자 경로. 새 kind `cash_day`: 시작/예상/실사/차액/사유/담당/시각/확정 집계 snapshot. 매니저·관리자만 사유와 함께 해제 |
| 원천징수 | `server/pos-hr.mjs validatePayProfile/payrollResult`, `dist/hr-admin.mjs employeeEditor/mountPayroll/printPayroll` | 직원 payroll.withholding={mode:none/fixed/percent,value}. 새 급여 amountsMinor.withholding. 기존 vendor 엔진은 변경하지 않고 프로젝트 adapter에서 가산 공제 |
| 직접 출퇴근 | `server/self-attendance.mjs punchData/selfAttendanceAPI`, `worker.mjs`, `server/attendance.mjs`, `dist/attendance-self.mjs`, `attendance.html`, `attendance-admin.mjs` | `/attendance`, POST `/api/attendance/punch`. 기존 attendance에 source=self, approvalStatus=pending/approved, approvedAt. 새 kind attendance_punch_state로 최근 버튼 시각을 revision 검사와 함께 저장 |

### 직원 화면

- 전화/언어/주 휴무/선택 워크퍼밋 만료일 저장. 은행 이체를 선택하면 은행명·계좌번호·예금주 입력란 표시 및 필수 검사.
- 목록은 계좌 끝 4자리만 표시하고 수정창에서 전체를 표시한다. 급여 인쇄에도 전체 계좌를 노출하지 않는다.
- 만료 30일 전부터 만료일 옆에 경고를 표시하며 만료 후에도 경고를 유지한다.
- CSV 신규 직원은 암호를 생성하지 않는다. `비밀번호 설정 필요` 표시. 기존 직원의 암호/사진은 CSV 수정으로 덮어쓰지 않는다. CSV에 없는 직원/재료/메뉴는 지우지 않는다.

### CSV 저장 규칙

- UTF-8 BOM, 고정 열 순서, 따옴표/쉼표/줄바꿈 지원. 각 파일 1MB/데이터 10,000행, 한 작업 최대 20,000행·대상 레코드 250개. 많은 기록은 파일을 나누어 가져온다.
- 미리보기에서 신규/수정/오류와 열별 원인을 표시. 오류가 하나라도 있으면 저장 불가. 저장 직전 재검증/fingerprint 검사.
- 기존 레시피가 있으면 메뉴코드별 덮어쓰기 동의가 필요하다. 대표 사이즈에만 재료를 적용한다. 다른 사이즈 재료는 유지한다. 공통 조리 단계는 해당 메뉴의 새 단계로 교체되므로 경고를 확인해야 한다.
- 재료 이름을 찾지 못하거나 여러 개이면 오류이며 자동 생성하지 않는다. 단위는 등록 기본단위와 일치해야 한다. 신규 단가를 포함한 저장은 날짜와 함께 기존 재료 버전 이력에 남는다. CSV 빈 셀은 빈값으로 반영한다. 기존 단가를 유지하려면 구매가 열에도 기존 가격을 기입한다.
- 백업 실패 시 저장하지 않는다. 백업 이후 동시 변경이 발생해도 데이터와 이력을 하나의 DB batch에서 되돌린다. 백업 자체는 보존한다.
- 가져온 레시피는 작성 중 초안이다. 기존 `recipe_release`를 바꾸지 않으므로 주방 확정본은 기존 버전을 유지한다. 확정은 기존 확인 절차로 한다.

### VAT·마감 계산

- VAT 포함: 공급가=메뉴합계÷(1+세율), 서비스=공급가×서비스율, VAT=메뉴 내 VAT+서비스 VAT. VAT 별도: VAT=(공급가+서비스)×세율. 금액은 satang 정수 반올림 후 합계가 일치하도록 처리한다.
- 기존 `order.totalMinor` 저장 의미(메뉴 품목 합계)는 유지한다. API 화면 합계에는 청구액을 표시하고 menuTotalMinor를 별도로 제공한다.
- 공통 주문 엔진에도 같은 VAT/합계가 저장된다. 서비스차지는 배송비 컬럼을 재사용하지 않고 **회사별 서비스차지 상품/가격 variant와 별도 주문 항목**으로 기록한다. 주방 티켓과 레시피 재료 목록에는 서비스차지를 넣지 않는다.
- 채널 가격은 기존 매장 variant 가격을 덮지 않는 별도 불변 가격 variant를 사용한다. 이는 공통 주문 엔진의 서버 가격 검증을 유지하기 위한 연결부다.
- 과거 주문에 snapshot을 임의 생성하거나 재계산하지 않는다. 세금 내역 없는 과거 매출은 `세금 미분류 이전 주문`으로 구분한다. 새 설정은 신규 주문부터, 추가 주문은 처음 주문의 정책을 사용한다.
- 정산에 공급가/서비스/VAT/합계/할인/취소/결제수단을 표시한다. 정산/결제수단/채널 CSV를 각각 내려받을 수 있다. 기존 시스템에 새 할인 입력 기능을 만든 것은 아니며 할인 없는 주문은 0이다.
- 마감 예상현금=시작현금+현금 결제 매출. 카드·이체·플랫폼은 현금에서 제외한다. 실제금액 차액이 있으면 사유 필수.
- 마감 확정 전 읽은 매출과 DB transaction 안의 매출 revision 목록을 비교한다. 확정 날짜의 결제/금액 변경을 서버와 transaction guard가 차단한다. 주방 티켓 수신·인쇄 상태 변경은 그대로 가능하다.
- 마감 담당자는 로그인한 운영자 ID/이름, 관리자면 관리자 계정을 기록한다. 해제는 매니저/관리자+사유이며 기존 마감 snapshot은 버전 이력에 남는다.
- 80mm 인쇄와 A4 인쇄 미리보기에서 브라우저의 PDF 저장을 지원한다. 실제 용지 출력 성공을 소프트웨어 요청 성공과 동일시하지 않는다.

### 언어·출퇴근·급여

- 관리자 새 문구 KO/EN/TH, 직원 출퇴근 KO/TH/EN/MY. 조리 과정·파트명·번호 메모·전체 설명 입력에 4개 언어를 제공한다. 입력된 번역은 저장/확정 snapshot에도 보존한다.
- 언어별 미입력 개수는 내용이 하나 이상 있는 번역 대상 필드를 기준으로 계산한다. 완전히 빈 선택 설명은 미입력으로 늘리지 않는다. 카드 KO/TH/EN/MY 상태, 선택 언어가 없을 때 번역 없음 표시.
- 개인 직원번호/HR 개인 암호를 매 요청 검증한다. 주문 전용 0001 등 계정 암호와 합치지 않는다. 시간/근무일은 서버 시각/Asia/Bangkok으로 만든다. 클라이언트 at/date를 쓰지 않는다.
- 같은 버튼 5분 이내 재입력 차단, 같은 직원/근무일 중복 차단, 이전 출근의 퇴근 누락 시 관리자 확인 필요. 다음 날의 미퇴근은 관리자 목록에서 표시한다. 야간 근무는 원래 출근 근무일에 퇴근일/시각을 연결한다.
- 본인 결과만 반환하고 다른 직원 명단/기록을 공개하지 않는다. 성공 후 3초 뒤 입력을 초기화하며 암호는 즉시 지운다. 로컬 저장소에 암호를 보관하지 않는다.
- 승인 대기는 급여 일수/OT 집계에서 제외한다. 관리자가 승인/수정하면 기존 이력과 함께 승인 상태 저장. 기존 수동 등록 유지. 직접 퇴근 기록이 추가되면 재승인 대기로 바뀐다.
- 원천징수는 없음/정액THB/총지급액의 비율 중 선택. 월별 합계 CSV는 직원별 금액과 합계 행을 포함한다. 기존 급여 엔진의 총지급/SSO 계산 후 원천징수를 추가 공제한다. 목록·급여 CSV·기존 인쇄의 세금 칸·월별 합계 CSV에 반영한다. 지난 저장 급여는 직원 설정 변경만으로 다시 계산하지 않는다.

## 2. 실제 CSV 양식

아래는 내려받기 파일과 같은 헤더/예시다. 파일은 `docs/csv-templates/`에 보존했다. **예시 행은 지우고 실제 자료로 바꾼다.** 은행 계좌·직원번호 앞자리 0을 Excel에서 텍스트로 유지해야 한다. enum 값은 양식의 한국어 값/ko·th·en·my 코드를 사용한다. 분류는 야채/고기/허브/소스/기타(또는 기존 enum), 사회보장은 등록 확인 필요/Section 33 등록/면제/해당 없음이다.

### staff.csv

```csv
"직원번호","직원이름","재직상태(재직/퇴사/중지)","역할(일반 직원/캐시어/매니저)","전화번호","사용언어(ko/th/en/my)","급여기준(월급/일급)","월기본급","일급","급여마감일","급여지급일","지급월(급여 마감 월/다음 달)","지급방식(은행 이체/현금)","은행명","계좌번호","예금주","사회보장등록","근무시작","근무종료","주휴무요일(예: 월|화)","입사일","퇴사일","워크퍼밋만료일"
"DEMO001","예시 직원","재직","일반 직원","","th","월급","15000","0","0","0","다음 달","은행 이체","예시 은행","00001234","예시 직원","등록 확인 필요","09:00","18:00","월|화","2026-12-01","",""
```

### ingredients.csv

```csv
"재료명_ko","재료명_th","재료명_en","재료명_my","분류","기본단위(g/ml/개)","구매단위수량","구매가_THB","공급처","메모"
"예시 소금","","Example salt","","소스","g","1000","30","","예시만 삭제 후 사용"
```

### recipe_ingredients.csv

```csv
"메뉴코드","파트명(없으면 공통)","재료명_ko","수량","단위","메모"
"M-0001","A 양념","예시 소금","10","g","예시"
```

### recipe_steps.csv

```csv
"메뉴코드","파트명","순서","내용_ko","내용_th","내용_en","내용_my"
"M-0001","A 양념","1","재료를 섞는다","ผสมส่วนผสม","Mix ingredients","ပါဝင်ပစ္စည်းများ ရောမွှေပါ"
```

## 3. 사장님 확인·의도적으로 만들지 않은 기능

| 항목 | 현재값·추후 방법 |
|---|---|
| VAT 방식/율 | VAT 포함, 7%. 실제 매장 정책은 사장님 확인 후 설정 |
| 서비스차지 | 사용 안 함, 0%. 서비스차지는 공급가에 적용하며 그 서비스에 VAT를 계산 |
| 원천징수 | 없음, 값 0. 정액/비율로 바꾸기 전 회계 담당자와 값 확인 |
| 누진세 자동 계산 | 미구현. 적용 연도별 과세구간/공제, 연간 소득 추정, 누적 납부액·남은 지급기간, 중도 입퇴사·수정 신고 기준을 버전별 세금 정책과 계산 결과 snapshot으로 설계하고 담당 회계 검증 후 도입할 위치는 pos-hr의 first-party adapter |
| AI 번역 초안 | 버튼/API 미구현. 편집기의 언어 탭 옆에서 미입력 필드만 선택→서버 번역 서비스→초안 비교→직접 채택→저장 순서 제안. 자동 확정/기존 원문 덮어쓰기 금지 |
| 출퇴근 매장 기기 제한 | 미구현. 관리자 승인 기기의 별도 토큰을 서버에 해시 등록·만료/해제하고 출퇴근 전용 scope로 검증하는 방식 제안. 브라우저 지문/IP만으로 신뢰하지 않음 |
| 직원 언어 | 저장만 한다. 주방 인쇄 언어를 직원·담당자·주방 PC 중 무엇으로 결정할지는 별도 결정. 현재 인쇄 기준을 자동 변경하지 않음 |
| CSV 대표 사이즈 | 사장님 선택대로 첫 번째 등록 variant. 다른 사이즈 유지. 사이즈별 파일 형식 확장은 이번에 하지 않음 |

## 4. 검증

검증은 메모리 SQLite fixture와 localhost 8147에서 진행했다. 상세 최종 숫자는 커밋 완료 응답과 본 문서의 최종 검증 기록을 따른다.

- CSV BOM/따옴표/다국어/줄바꿈, 칸 오류, 오류 저장 차단, 신규/수정, 기준 키·암호 보존·비포함 자료 유지, 날짜 단가 이력, 백업 실패 무저장, 백업 도중 동시 변경 시 전체 롤백 확인.
- 레시피 미등록 재료 오류, 메뉴별 덮어쓰기 체크, 대표 사이즈만 적용, 다른 사이즈·확정 release 유지 확인.
- VAT 포함/별도, 서비스차지, 공통 주문 품목·세금·청구액 일치, 추가 주문 후 재계산, 정산 기록액 일치, 서비스차지의 주방 제외 확인.
- 마감 후 결제 변경 차단/원복, 캐시어 해제 거절/관리자 사유 해제, 플랫폼 매출 현금 제외 확인.
- 서버 시각 기록, 개인 암호 오류, 5분 중복, 퇴근 누락, 승인 대기 급여 제외, 원천징수 3방식 확인.
- 실제 로컬 브라우저: 출퇴근 첫 화면/미얀마어, 정산·마감 폼, 배달 모달 KO/TH, 레시피 CSV 양식 버튼과 저장 비활성, 4개 언어 편집 탭/미입력/파트·메모 입력 확인. 폼을 저장하지 않고 닫았고 콘솔 오류 없음.
- PDF는 파일 생성뿐 아니라 `pdftoppm`으로 실제 렌더링하여 태국어·미얀마어 본문 표시 확인. WOFF2 subset에서 발견한 빈 글자 문제를 전체 TTF 포함으로 해결하고 PDF 내 원본 글꼴 프로그램 보존 회귀 테스트 추가.
- 물리 프린터, 운영 대량 CSV, 실제 태블릿 출퇴근, 실제 급여/원천징수 신고·은행 이체의 실무 검수 완료를 주장하지 않는다.

## 최종 검증 기록

- 전체 `npm test`: 222개 통과, 실패 0개.
- `npm run build:engines`: 보존 원본 해시 검증과 엔진 재빌드 통과. vendor 원본 변경 없음.
- `npm run build:recipe-pdf`: 재현 빌드 통과. Thai/Myanmar 전체 TTF 프로그램 보존 및 실제 PDF 렌더링 확인.
- `npm run deploy:check`: dry-run 통과. 실제 배포 아님.
- JS 구문 검사와 `git diff --check` 통과.
- 실제 브라우저에서 직원 추가 항목/은행 이체 선택 시 은행 3항목 표시/KO·EN 문구 확인. 저장 없이 종료.
- 커밋 해시는 완료 응답에 기록. push·배포하지 않음.
