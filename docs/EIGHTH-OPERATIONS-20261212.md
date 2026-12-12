# 명가 8차 운영 기능 결과 · 2026-12-12 (Asia/Bangkok)

7차 커밋 `1c64f06` 이후 별도 구현했다. 최종 사용자 지시에 따라 전체 검증 후 6·7·8차의 미배포 커밋을 함께 push·배포한다. 운영 입력·실제 메일/LINE/카카오 시험 발송은 하지 않았다.

## 조사와 변경 계획

- 직원/출퇴근: `server/pos-hr.mjs`, `attendance.mjs`, `self-attendance.mjs`, `pos-auth.mjs`. 기존 `employee.body.payroll` 근무 시작/종료와 `profile.weeklyOff`, 승인 출퇴근의 `attendanceSummary`와 7차 `labourCost`를 재사용한다. 별도 인증 체계를 만들지 않는다.
- 예약: `dal.mjs` reservations, `reservation-calendar.mjs`, `mail.mjs`/`mail_jobs`, `validation.mjs`, `dist/booking.js`. 기존 SQL 상태 pending/confirmed/cancelled 의미는 유지하고 JSON에 방문 결과·배정을 추가한다.
- 배달: `server/delivery.mjs`, `dist/delivery-admin.mjs`. 선택 전화번호·보관 동의를 추가하고 기존 주문 생성과 인쇄 흐름은 유지한다.
- 테이블: `table-layout.mjs`, `pos-api.mjs`, `dist/pos-admin.mjs`. 기존 방·붙임·연결 그래프에 좌석 수만 추가한다.
- 모든 새 운영 자료는 기존 회사·사이트 범위 `pos_records`와 GMP 개정/감사 이력을 사용한다. 기존 SQL 컬럼 이름·의미 변경, 새 테이블, DB migration은 없다.

## D · 근무 스케줄

`server/workforce.mjs`, `dist/eighth-admin.mjs`, `eighth-words.mjs`, `attendance-admin.mjs`, `attendance-self.mjs`.

- 새 kind `shift_week`, ID `shift-week-YYYY-MM-DD`, JSON `{week,entries:[{employeeId,date,start,end,off}]}`. 낙관적 revision 검사.
- `/api/admin/workforce`: 기본 시간·주 휴무로 초안, 전주 복사, 주간 편집·저장, 주간/일별 예상 인건비, 직전 28일의 같은 요일 4회 평균 공급가액.
- `/api/employee/schedule`: 기존 직원번호·개인 비밀번호 검증 후 본인의 저장된 이번 주·다음 주 항목만 반환한다. 다른 직원 정보나 인증 쿠키는 반환하지 않는다.
- 지각/조퇴/결근/근무 없는 날 출근 비교, 월별 CSV. 출퇴근 관리에서 근무 비교로 연결. 주간표 A4 가로 인쇄·브라우저 PDF 저장.
- 예정 근무의 종료가 시작보다 이르면 다음 날 종료로 처리한다. 예정 OT는 기준 8시간 초과분이다. 실제 손익은 승인 출퇴근/승인 OT 기준을 유지한다. 휴게시간은 별도 입력이 없는 기존 데이터 기준으로 차감하지 않는다.

## E · 체크리스트

`dist/checklist-model.mjs`, `checklists.html`, `checklists-self.mjs`, `server/checklists.mjs`, `dist/eighth-admin.mjs`.

- 기본 오픈 7, 마감 7, 위생 3개. 관리자에서 4개 언어 이름·항목, 체크/숫자, 순서, 숨김, 사진 필수, 온도 범위를 관리한다.
- 정책 `checklist-templates`; 새 kind `checklist_run`은 날짜·템플릿 snapshot·직원·입력값·미완료·이상 정보를 저장한다. 제출별 새 ID로 기록을 보존하고 감사 이력을 남긴다.
- 직원 `/checklists`, `/api/employee/checklists`, `/api/employee/checklist-photo`. 큰 입력과 4개 언어. 공유 기기 자동채움 방지, 초기/pageshow/visible 복귀 시 자격정보 비움, 기록 뒤 3초 초기화.
- 온도 범위 이탈은 조치 메모 필수, 필수 사진 누락은 서버에서 차단한다. 업로드 사진은 해당 직원 소유 기록을 검사한다. 사진은 비공개 R2/인증 관리자 URL, 최대 2MB JPG/PNG/WebP.
- 체크하지 않은 일반 항목은 미완료 기록을 허용한다. 오늘 대시보드는 템플릿별 최신 제출을 기준으로 완료/미완료·온도 이상을 표시한다. 월별 상세 CSV·인쇄, 기록별 메모·사진 열람.

## F · 고객과 예약 알림

`server/customers.mjs`, `reminders.mjs`, `dal.mjs`, `reservation-calendar.mjs`, `worker.mjs`, `mail.mjs`, `validation.mjs`, `delivery.mjs`; `dist/customer-copy.mjs`, `booking.js`, `public-labels.mjs`, `delivery-admin.mjs`, `reservation-admin.mjs`, `eighth-admin.mjs`; `server/seo.mjs`.

- 새 kind `customer`: 정규화 전화번호의 회사별 hash ID, 이름·전화·메모·알레르기·동의/만료 시각. `081…`, `+66 81…`, `0066…` 형식을 통합한다. 동의가 있는 새 예약·배달 입력으로만 생성한다. 기존 운영 자료를 일괄 수정/소급 생성하지 않는다.
- 방문 횟수는 관리자가 표시한 `visited` 예약, 노쇼 횟수는 `no_show` 방문 결과를 집계한다. 단순 예약 확정은 실제 방문으로 세지 않는다. 배달 완료 횟수는 별도다.
- 예약 상세에 고객 알레르기·노쇼 2회 이상 표시. 배정된 테이블의 해당 이용 시간 동안 직원 주문 화면에 알레르기 표시. QR 손님 API에는 다른 고객 정보가 나가지 않는다.
- 삭제 요청은 사유를 기록하고 현재 카드의 이름/전화/메모를 비식별화한다. 기존 감사 이력·보호 백업을 몰래 지우지 않는다. 이 한계를 공개 개인정보 안내에도 명시했다. 고객 카드 기간은 기존 `reservationRetentionDays`와 동일, 만료 카드도 정기 처리 시 현재 값을 비식별화한다.
- 예약 동의 및 개인정보 안내 KO/TH/EN, 공통 문구는 MY도 준비. 공개 사이트 URL 언어 구조는 기존 3개를 유지한다.
- `/api/admin/customers`, 예약의 `no_show`/`visited` 작업, `/api/admin/seating`이 기존 관리자 인증을 재사용한다.
- `wrangler.json`에 매일 UTC 08:00(태국 15:00) cron 추가. 기존 백업 cron(UTC20:15)은 그대로다. 다음 날 confirmed 예약 중 이메일이 있고 no_show가 아닌 손님에게만 전날 안내를 보낸다. `mail_jobs`의 예약+종류+수신자 unique와 Resend idempotency 재사용. 해당 reminder kind만 전송한다. 연결 불가 시 발송하지 않는다.
- 실제 제공사 연결·배달 고객 동의 여부·운영 예약 발송 결과는 이번 fixture 테스트로 단정할 수 없다. 실제 시험 발송은 하지 않았다.

## G · 좌석과 예약 배정

`server/table-layout.mjs`, `seating.mjs`, `pos-api.mjs`, `dist/pos-admin.mjs`, `reservation-admin.mjs`, `eighth-admin.mjs`, `order.mjs`.

- 기존 `table.body.seats`: null 또는 정수 1–200. 기존 테이블은 임의 좌석 수를 채우지 않았다.
- `reservation.body.assignment={tableIds,labels,assignedBy,conflicts}`, `durationMinutes` 추가. 기존 예약 상태 SQL은 바꾸지 않았다.
- 같은 층의 붙임 테이블·동일 방·연결된 방을 합산, 알려진 좌석으로 인원에 맞는 작은 조합부터 추천. 좌석 미입력은 추천 제외 및 안내. 그래프 과부하 방지를 위해 최대 8개 테이블, 512개 후보 조합까지 탐색한다.
- 예약 상세에서 추천 확인·직접 선택·배정. 예약 리스트/달력에 배정 번호 표시. 같은 시간 구간의 겹침은 409 경고 후 관리자가 확인 표시해야 저장된다. 경고를 허용하는 기능이며 테이블을 자동 잠그는 기능은 아니다.
- 기존 매장 주문·QR·결제·주방 출력에는 테이블 통합/분리나 상태 변경을 하지 않는다.

## 관리자/직원 연결과 언어

`admin.html/js`, `admin-translations.mjs`, `recipes-admin.html`, `eighth-words.mjs`: 기존 화이트/블랙 관리자 테마·3개 언어를 사용한다. `/attendance`, `/checklists`는 KO/TH/EN/MY, 로컬 Myanmar 글꼴을 사용한다. 직원 이름/자유 메모를 자동 번역하지 않는다.

## [사장님 확인] 기본값

| 항목 | 현재값 |
|---|---|
| 지각 | 시작 후 10분 초과 |
| 냉장 | 0–5℃ |
| 냉동 | −18℃ 이하 |
| 예약 전날 알림 | 태국 15:00, 이메일 있는 확정 예약만 |
| 예약 기본 이용 | 120분 |
| 기존 테이블 좌석 | 미입력, 관리자 입력 필요 |
| 고객 보관 | 기존 예약 보관기간 설정과 동일 |

7차 기본값: 티켓 생성 시 차감, 소스 구성 재료 펼침, 무승인 할인 0฿, 목표 원가율·인건비율 미설정.

## LINE·카카오 조사 (연결 구현 안 함)

- LINE: 매장 LINE Official Account와 Messaging API 채널, channel access token/secret, 고객이 동의해 연결한 LINE user ID 및 서명 검증 webhook이 필요하다. 전화번호만으로 LINE user ID를 만들 수 없다. 요금은 국가별 OA 월 요금제/포함 메시지 수/추가 발송량 구조다. 태국 계정 요금제를 확인한 뒤 선택해야 한다. 이번 작업에서는 가입·플랜 변경·과금하지 않았다. 근거: [LINE 공식 가격 안내](https://developers.line.biz/en/docs/messaging-api/pricing/), [Messaging API 공식 문서](https://developers.line.biz/en/docs/messaging-api/overview/).
- 카카오: 비즈니스 채널/발신 프로필과 공식 딜러 계약, 승인된 정보성 알림톡 템플릿 및 딜러 API가 필요하다. 해외 매장 인증 가능 여부와 발신자 등록은 딜러가 확인해야 한다. 비용은 딜러별 견적·발송량·대체 문자 사용 여부에 따라 달라 고정 단가를 정하지 않았다. 근거: [카카오 공식 알림톡](https://business.kakao.com/info/infotalk), [카카오 비즈니스 가이드](https://kakaobusiness.gitbook.io/main/ad/infotalk).
- 연결 위치: 현재 `server/reminders.mjs`의 예약 대상 조회 다음에 채널별 outbox/adapter를 추가하고 provider별 idempotency를 둔다. 현재 이메일과 별도 전송 동의·수신자 매핑·실패 재시도 기록이 필요하다. 실연결 코드는 없다.

## 검증

- 격리 SQLite fixture `test-eighth-operations.mjs`: 초안/휴무, 지각·조퇴·결근·근무 없는 날, 본인 근무만 조회/오인증 차단, 온도 메모 필수/필수 사진 차단, 전화번호 병합/방문·노쇼/삭제 비식별화, 좌석 합산/시간 경계·중복경고/미저장/직원 알레르기, 알림 대상·중복 queue를 확인했다. 실제 fetch는 막고 queue만 시험했다.
- 브라우저 localhost:8147: 7차 재고/손익 폼, 8차 주간표/체크리스트 편집창/직원 4개 언어/빈 고객 목록/테이블 추가 및 배치 좌석 입력을 열어 보았다. **저장하지 않고 닫았다.** 체크리스트 최초 asset 경로의 빈 화면을 수정한 뒤 정상 렌더를 재확인했다.
- 실물 프린터, 실제 직원 로그인/실제 운영 예약, 제공사 이메일 전달은 시험하지 않았다. A4/80mm는 HTML 인쇄·PDF 저장 경로이며 실물 출력 품질은 매장 프린터에서 확인해야 한다.
- 전체 회귀 검사와 최종 배포 결과는 배포 기록 문서에 별도 기재한다.

## 확인 주소

`/admin?section=inventory`, `profit`, `control`, `workforce`, `checklists`, `customers`, `attendance`, `tables`, `bookings`; `/admin/recipes`; `/attendance`; `/checklists`; `/order`; `/cashier`; `/ko/privacy`, `/th/privacy`, `/en/privacy`.
