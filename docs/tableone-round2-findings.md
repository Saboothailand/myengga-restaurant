# TableOne 2차 조사·구현 기록

기준: 2026-12-14 (Asia/Bangkok), 시작 HEAD 863cb56. 커밋만 하며 push·배포·운영 D1/R2 쓰기 금지.

## 0단계 조사 (수정 전)

| 항목 | 현재 상태·근거 |
|---|---|
| 캐셔 로그인 | `dist/cashier.html:1` 직원번호/비밀번호, autocomplete=username/current-password. `dist/cashier.mjs:22` desk=true로 `/api/pos/login` 전송. `server/pos-api.mjs:128` 로그인, :137 employee 조회, :141 employeePassword로 HR cashier/manager 역할 검증 |
| 직원 세션 | `server/pos-auth.mjs:7` __Host-myengga_pos 쿠키. :51 issue는 통상 8시간 Secure/HttpOnly/SameSite=Lax. :54 staff는 직원 active·퇴사·현재 자격을 재검증. order_account/numbered 계정은 별도 주문용이며 관리자 권한 없음 |
| 관리자 세션 | `server/auth.mjs:3` __Host-myengga_session, :13 admin이 AES-GCM 관리자 세션·기한·현재 관리자 자격을 검증. :42 renewAdminSession. `server/pos-api.mjs:55` 관리자 별칭 경로만 admin, 일반 POS는 staff 사용. adminOperator 이름이 Site Administrator로 고정되어 있음 |
| 캐셔 API | cashier.mjs 및 pos-admin/sales-admin/finance-admin/table-service/delivery-admin/fiscal-ui에서 `/api/pos/orders`, `/order`, `/statistics`, `/guest-sessions`, `/kitchen`, `/request-buttons`, `/discount`, `/daily-close`, `/finance-settings`, `/fiscal`, `/delivery-config`, `/delivery-orders`, `/delivery-mapping` 사용. pos-api operator + 각 handler의 cashier/manager 검사, 세무/채널 설정은 manager/admin, 일반 HR/사이트/백업 API는 별도 admin 검증 |
| 직원 로그인 정보 | `pos_records` kind=employee의 code/role/active/pin_hash. `server/pos-auth.mjs` hashPassword는 기존 PBKDF2 계열 해시. 직원 비밀번호는 출퇴근과 승인에서도 쓰므로 캐셔 전용 자격과 분리해야 함. `server/pos-hr.mjs:43` roster는 hasPassword만 반환 |
| 출퇴근 자동 채움 차단 | `dist/attendance.html:1` 독립 name/id, 코드 autocomplete=off/inputmode=numeric, 비밀번호 new-password. `attendance-self.mjs:5–9` 진입/pageshow/다시 visible 될 때 비움 |
| 관리자 자동 채움 | `dist/admin.html:17` username/current-password이며 저장 로그인을 허용. 출퇴근 방식과 같지 않음. 관리자 계정 저장은 기존 기능이므로 이번에는 변경하지 않음 |
| 영수증 설정 오류 | `dist/fiscal-ui.mjs:16` mountFiscalSettings는 오류를 상단 status에만 기록. :18은 성공 후 섹션을 다시 생성하지만 현장 성공 표시 없음. `server/fiscal.mjs:15` validateFiscalConfig가 필수 누락을 fiscal_required 하나로 거절. 칸별 표시 없음 |
| 다른 설정 저장 | `dist/admin.js:3` 공통 api는 식별된 작업일 때 MGAdmin notify/status를 표시. `admin-feedback.js:25` 이름 목록에 fiscal/finance/delivery 설정이 없음. `finance-admin.mjs`는 저장 후 창 닫기, delivery-admin은 다시 그리기이므로 별도 버튼의 성공 결과가 명확하지 않음. 사이트 문서 저장은 기존 성공/실패 경로 있음 |

## 변경 계획

1. 캐셔 화면에서 사용하는 경로만 관리자 세션을 추가 인정. 주문용 cart/config 인증과 관리자 전용 API는 확대하지 않는다. 처리자 이름은 검증된 admin.name을 사용한다. 기존 승인 암호 경로는 그대로 둔다.
2. `pos_records`에 새 kind=cashier_account를 추가하고 employeeId로 직원카드에 연결한다. HR pin_hash·주문 계정·출퇴근은 변경하지 않는다. 별도 HttpOnly 캐셔 쿠키를 사용하고 캐셔 역할만 부여한다. 비밀번호 재설정/사용 중지/직원 비활성화를 매 요청에서 재검증한다. 기존 HR POS 캐셔 세션을 새 전용 자격으로 간주하지 않는다.
3. 직원 화면에 캐셔 계정 관리 창. 계정 ID는 회사·사이트 내 중복 금지하는 추가 index만 `0008_cashier_accounts.sql`로 준비한다. 운영에는 적용하지 않는다.
4. 캐셔 로그인은 독립 name/id/new-password + 진입/pageshow/visible 때 초기화. 계정이 없으면 관리자 안내/링크. 관리자 인증이 유효하면 로그인 없이 진입.
5. 영수증 설정은 섹션 내부 성공/실패, 칸별 누락, 필수 표시를 제공하고 서버 검증을 유지한다. 다른 별도 설정은 기존 확인·알림 경로에 연결한다. KO/EN/TH, 직원용 신규 문구는 MY도 제공한다.

## 구현·검증 결과

### 변경 파일과 동작

| 구분 | 파일·함수·라인 | 구현 |
|---|---|---|
| 관리자 캐셔 접근 | `server/pos-api.mjs:32–34,57` adminOperator/cashierRoutes/operator, `server/cashier-auth.mjs:11,14–16` | 캐셔 API에 한해 유효한 관리자 세션을 manager operator로 연결. 처리자 이름은 admin()의 이름(현재 명가 관리자). 일반 주문 cart/config와 관리자 전용 API는 인증 범위를 확대하지 않음 |
| 전용 캐셔 인증 | `server/cashier-auth.mjs:7–18` | 회사·사이트·origin에 묶인 8시간 HttpOnly/Secure/SameSite=Lax 전용 쿠키. 로그인 실패는 통일된 문구, 사용자/IP별 15분 5회 제한. 매 요청에서 활성 직원·계정 사용 여부·계정 버전/자격 재검증. 재설정·중지·퇴사 시 기존 세션 즉시 무효 |
| 계정 관리 | `server/pos-api.mjs:202–204`, `server/cashier-auth.mjs:18`, `dist/cashier-account-ui.mjs:4–11`, `dist/hr-admin.mjs:66,148` | 직원 행과 기존 직원 수정 창에 캐셔 계정 관리. 허용 체크/아이디/새 비밀번호, 저장 결과. HR 개인 비밀번호는 수정하지 않음. 클라이언트에는 hasPassword만 반환 |
| 추가 데이터 | `migrations/0008_cashier_accounts.sql` | 기존 pos_records에 kind=cashier_account 추가. body: employeeId, username, enabled, pin_hash. 이름·의미 변경 및 기존 컬럼 변경 없음. 회사/사이트 내 대소문자 무시 아이디 유일 인덱스 추가. 기존 버전/감사 이력과 암호화 백업 재사용. 운영 미적용 |
| 캐셔 화면 | `dist/cashier.html`, `dist/cashier.mjs:4–9,19–31`, `dist/cashier-copy.mjs` | 관리자 인증이면 바로 업무 화면. 계정이 없으면 로그인 폼을 숨기고 관리자 안내/링크. 계정이 있으면 전용 폼. 캐셔 로그인 시 관리자·주문받기 바로가기 숨김. 관리자 복귀는 관리자 로그인을 해제하지 않으며, 캐셔 로그아웃은 전용 쿠키만 만료 |
| 자동 채움 | 위 cashier HTML/JS | 일반 username 이름과 다른 name/id, 아이디 autocomplete=off, 비밀번호 new-password. 진입/pageshow/다시 visible/로그인 성공·실패/로그아웃 때 초기화. 관리자 HTML은 username/current-password 그대로이며 저장 로그인 허용. /kitchen·/attendance 변경 없음 |
| 영수증 필수값 | `dist/fiscal-validation.mjs`, `dist/fiscal-ui.mjs:18–35` mountFiscalSettings | 필수 별표·aria-required, 칸별 필수/형식 오류·aria-invalid·설명 연결. RD 기기 코드와 승인번호 등 누락 시 요청 전 차단. 서버 검증도 유지. 성공 시 섹션 내부 저장됨, 실패 시 해당 칸과 로컬 상태 표시. 새 revision을 받아 연속 수정 가능 |
| 공통 설정 알림 | `dist/admin-feedback.js:25`, `dist/admin.js:3`, `dist/settings-copy.mjs` | fiscal/finance/delivery-config/delivery-mapping/cashier-account 저장에도 기존 알림 경로 연결. 내부 오류 코드를 보존해 새 설정의 KO/EN/TH 오류 번역. 저장 구조/계산/기존 승인 확인은 유지 |

새 관리자 문구는 KO/EN/TH, 새 캐셔 문구는 KO/TH/EN/MY 제공. 관리자의 언어 선택을 바꾸면 새 계정·영수증 설정 제목/라벨/상태도 즉시 바뀐다. 기존 화면 전체를 재번역한 작업은 아니다.

### API·권한 범위

| API | 관리자 세션 | 전용 캐셔 계정 | 미인증 |
|---|---|---|---|
| GET /api/pos/cashier-session | 관리자 operator | cashier operator | authenticated=false + 계정 사용 가능 여부만 |
| POST /api/pos/login desk=true | 전용 아이디/암호 검증 경로 | 동일 | 활성 전용 계정 검증 후 세션 발급 |
| POST /api/pos/cashier-logout | 관리자 세션 유지 | 전용 캐셔 쿠키 만료 | 전용 쿠키 만료 |
| /api/pos/orders GET, /order, /statistics | 허용 | 기존 cashier 역할 검사 | 거절 |
| /api/pos/kitchen, /guest-sessions, /request-buttons | 허용 | 각 기존 역할·작업 검사 | 거절 |
| /api/pos/fiscal | 허용, 환불·void 승인 유지 | 기존 cashier 권한, 승인 유지 | 거절 |
| /api/pos/discount, /daily-close | 기존 역할/승인 유지 | 기존 역할/승인 유지 | 거절 |
| /api/pos/finance-settings, /delivery-config, /delivery-mapping | 기존 manager 설정 허용 | 설정 변경은 기존 manager 검사로 거절 | 거절 |
| /api/pos/delivery-orders | 기존 흐름 | 기존 cashier 범위 | 거절 |
| /api/admin/pos/cashier-account 및 기타 /api/admin/* | 관리자 인증 필수 | 거절 | 거절 |
| /api/pos/cart, 일반 주문 전용 인증 | 관리자 인증을 새로 인정하지 않음 | 캐셔 인증을 새로 인정하지 않음 | 기존 주문 인증 사용 |

관리자 캐셔 접근이 할인·취소·환불 승인 생략을 의미하지 않는다. `server/pos-api.mjs:36–39` supervisor와 기존 할인/세무 승인 함수는 그대로 사용한다. 관리자 승인 시에도 비밀번호 검증이 필요하다. 기존 직원번호/개인 암호 방식의 HR 캐셔 세션을 신규 전용 캐셔 계정으로 자동 전환하지 않는다.

### 다른 설정 저장 확인

사이트 문서 저장과 메일 연결 저장은 이미 공통 확인·성공·실패 알림이 있었다. 별도 정산·배달 설정 저장은 공통 알림 식별 목록에 빠져 있어 이번에 연결했다. 영수증 필수값은 섹션 안 칸별 오류를 추가했다. 메일 실제 발송이나 운영 설정 저장 시험은 하지 않았다.

### 검증

- 신규 보안/회귀 테스트 9개: 관리자 접근과 무인증 차단, 계정 생성·대문자 로그인·재설정·중지·아이디 중복·직원 비활성화, 관리자/주문 API 차단, HR 암호 불변/평문 미저장, 취소 승인 유지와 처리자, 필수 필드/서버 미저장·정상 저장, 로그인 제한/독립 로그아웃, 관리자 결제→암호 없는 환불 거절→암호 승인 환불과 처리자 기록.
- 전체 테스트: `npm test` 289개 모두 통과, 실패/건너뜀 0개. 신규 9개 포함. 최종 실행 약 84초.
- `npm run deploy:check`: dry-run 성공. 실제 deploy 명령/원격 migration 실행 없음.
- `test-fiscal.mjs`의 fixture 날짜를 UTC 날짜 대신 실제 운영과 동일한 Bangkok 날짜로 고침. 자정 이후 테스트에서만 나던 날짜 불일치 수정이며 운영 계산은 변경하지 않음.
- fixture에 전용 캐셔 계정 1건을 추가해 기존 테스트도 새 인증을 사용. 암호화 백업의 예상 fixture 레코드 수만 4→5로 조정. 기존 관리자 접근 거절 테스트는 새 요구대로 관리자 접근 허용/관리자 API는 캐셔 거절을 검증하도록 변경.

### 실제 브라우저 (격리 교육 화면)

`test-support/cashier-round2-preview.mjs`는 메모리 SQLite와 현재 Worker/화면 코드를 사용한다. 실제 서명 세션을 로컬 서버에서 주입하며, 운영 계정/DB/R2/메일/결제에는 연결하지 않는다.

1. 계정 0개·세션 없음: 관리자 안내와 링크만 보임.
2. 관리자 세션: 캐셔 로그인 없이 업무 화면·빈 주문 목록이 열림.
3. 직원 > 캐셔 계정 창: 별도 자격 안내, 허용/아이디/새 비밀번호가 기존 모달 스타일로 표시됨.
4. 전용 캐셔: 업무 화면 열림, 관리자 바로가기 숨김. 로그아웃하면 전용 폼으로 돌아오고 두 칸 모두 빈 값, autocomplete=off/new-password 확인.
5. 영수증 설정: 필수 누락 7칸에 오류와 필수 표시. 격리 시험값 입력 후 저장됨 확인. 한국어·태국어·영어 실시간 전환 확인.
6. 새 영수증 설정 카드 3언어×화이트/블랙 6조합 및 계정 관리 창 2테마 대비 검사: 기준 미달 0개. 증거 `docs/previews/tableone-round2/contrast.json`. 이전 76개 화면 증거는 보존하고, CSS를 바꾸지 않은 새/변경 화면만 재측정해 소스 검증표를 갱신했다.

제한: Chrome에 실제 저장된 관리자 암호가 있는 환경에서의 자동 채움 재현 시험은 하지 못했다. 격리 브라우저에서 초기화와 autocomplete 속성은 확인했으며, 실제 저장 자격 증명이 있는 Chrome의 최종 확인이 필요하다. 로컬 서버의 세션 주입 방식은 브라우저의 Secure 쿠키 보존 동작 시험을 대신하지 않는다. 계정 생성·재설정은 격리 API 테스트로 검증했고 브라우저에서는 비밀번호를 새로 입력하지 않았다.

추가 관찰: 설정 화면 전체를 블랙으로 측정하면 기존 개인정보 이메일/Search Console의 ‘입력 필요’ 2곳은 2.555:1이었다. 새 영수증 카드/계정 창과 무관한 기존 스타일이라 이번에는 바꾸지 않았다. 전체 설정 화면 대비가 모두 통과했다고 주장하지 않는다.

### 캡처

- [관리자 캐셔 바로 접근](previews/tableone-round2/admin-cashier.jpg)
- [전용 캐셔 로그인·빈 칸](previews/tableone-round2/cashier-login.jpg)
- [직원별 캐셔 계정 관리](previews/tableone-round2/cashier-account.jpg)
- [영수증 필수값 오류](previews/tableone-round2/fiscal-required.jpg)
- [영수증 저장 성공](previews/tableone-round2/fiscal-saved.jpg)

### 사장님 운영 확인 순서 (별도 배포 승인 후)

1. 출시 시 추가 인덱스 migration 0008을 기존 DB에 적용해야 한다. 이번에는 운영 적용하지 않았다.
2. 관리자로 로그인한 같은 브라우저에서 /cashier 열기 → 별도 로그인 없이 주문 목록이 열리는지 확인.
3. 별도 비공개 창에서 /cashier → 전용 계정이 없으면 관리자 로그인 안내가 보이는지 확인.
4. 관리자 > 직원 > 캐셔 계정 관리 → 실제 사용할 직원에만 허용 체크, 아이디·새 암호 지정. 출퇴근/승인 암호와 다르다는 점 확인.
5. 비공개 창에서 전용 계정 로그인 → 캐셔 업무 가능, /admin 데이터/API 접근은 거절되는지 확인. 관리자가 중지/재설정하면 기존 세션도 막혀야 함.
6. 저장된 관리자 로그인이 있는 Chrome에서 캐셔 폼을 열고, 뒤로 가기/복귀 후에도 두 칸이 비어 있는지 확인. 관리자/주방 로그인 저장 동작은 유지되어야 함.
7. 영수증 설정을 켜려면 실제 세무·기기 승인 정보를 먼저 확인. 필수칸 하나를 비우면 칸별 오류와 미저장 표시, 유효한 값이면 저장됨을 확인. 임의 승인번호를 운영에 넣지 않는다.
8. 취소·할인·환불은 관리자 캐셔여도 승인 암호를 요구하는지 확인. 실제 금전 처리 시험은 사장님이 진행.

운영 TEST 자료·직원 자격·예약·R2 파일에 변경 없음. push/배포 금지 유지.
