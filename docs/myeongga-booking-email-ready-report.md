# 명가 예약 이메일 ready:false 원인 조사

조사일: 2026-12-16, 태국 시간(Asia/Bangkok). 현재 운영 Worker 버전 `52290158-66d7-4212-baac-cad69f673eaa`, 소스 기준 커밋 `d31e03b`.

**결론: `myengga@m31.app` 발신에 대한 과거 Resend 403 권한 거부 기록 2건이 현재 저장 키 revision 1과 일치하여, `mailReady()`의 실패 이력 차단 조건을 충족하고 있다. 따라서 주소와 저장 키가 있어도 `ready:false`가 유지된다.**

현재 Resend 대시보드의 도메인 인증·키 권한이 이미 복구되었는지는 이번 조사에서 확인하지 않았다. 확인된 것은 당시 제공사의 권한 거부와 현재 시스템의 차단 상태다. API 키 평문·암호문·지문 값은 읽거나 기록하지 않았다. 저장 암호문의 존재·길이·revision만 조회했다.

이번 결과물은 이 보고서 한 파일이며 문서만 커밋한다. 먼저 진행 중이던 관리자 UI 변경은 미커밋 상태로 보존하고 이 커밋에서 제외한다. **코드 추가 수정, 운영 D1/R2 쓰기, 설정/secret 변경, 메일 발송, push·배포는 수행하지 않았다.**

## 1. ready 판단 로직

### 1-1. 처리 위치와 실제 공개 응답

- `server/worker.mjs:79`, `route()`의 `GET /api/booking-config`: `seedSite(env).settings`를 읽고 `mailReady(env, settings)`를 반환한다.
- `server/worker.mjs:37`, `seedSite()` → `server/dal.mjs:5`, `document(env, 'site')`.
- `server/mail.mjs:4–9`, `mailReady()`가 준비 여부를 결정한다.
- `dist/booking.js:17–27`: `ready=false`면 준비 중 문구를 보여 주고 예약 버튼을 비활성화한다. 네트워크 조회 실패 때도 버튼은 닫힌다.

이번 공개 GET 결과는 HTTP 200, `ready:false`, `timezone:Asia/Bangkok`이었다. `/booking.js`의 운영 바이트는 현재 소스와 일치한다. 관리자 저장 코드 `/admin.js`는 커밋 `d31e03b`의 바이트와 일치한다. 작업 중 보존된 미배포 UI 파일과는 구분해 조사했다.

### 1-2. true가 되는 조건

코드의 논리는 다음과 같다. 아래의 `key`는 변수 이름이며 실제 비밀 값이 아니다.

```js
const key = await mailKey(env);
if (!key || !email(settings.restaurantEmail) || !email(settings.fromEmail))
  return false;
// 같은 발신 주소 + 현재 자격 증명에 연결된 failed 기록이 있는지 SELECT
return !blocked;
// 차단 조회 예외가 생겨도 false
```

차단 행은 `mail_jobs.status='failed'`이고 `payload.from`이 현재 `fromEmail`과 같으며, 다음 중 하나가 일치하는 행이다.

1. `last_error`에 현재 키의 일방향 지문 표식이 포함됨.
2. 환경변수 `RESEND_API_KEY`를 쓰지 않을 때, `last_error` 끝의 `stored_key_revision:N`이 `documents/private-resend.revision`과 같음.

근거: `server/mail.mjs:5–9`. SQL은 예약 취소·보관 여부, 실패 발생 시각, 현재 Resend 인증 상태를 조건에 넣지 않는다. 오래된 보관 예약의 실패도 현재 차단에 사용된다. 별도의 예약 접수 사용 스위치나 도메인 실시간 인증 검사는 없다.

### 1-3. 설정을 읽는 곳

| 조건/값 | 읽는 곳 | 기본값·우선순위 |
|---|---|---|
| 수신 주소 | D1 `documents`, `site_id='myengga'`, `key='site'`, `body.settings.restaurantEmail` | D1 행이 없으면 `dist/site.json`, 기본 빈 문자열 |
| 발신 주소 | 같은 행의 `body.settings.fromEmail` | 같은 기본 문서, 기본 빈 문자열 |
| 발송 키 | Worker `RESEND_API_KEY` → 없으면 D1 `documents/private-resend` | 환경변수/secret이 있으면 D1보다 우선; 둘 다 없으면 빈 문자열 |
| 저장 키 복호화 | `ACCOUNTS_SESSION_WRAP_KEY`, AES-GCM | 64자리 hex 키 필요; 저장 값 복호화 실패 시 빈 문자열 |
| 이전 실패 차단 | D1 `mail_jobs.status/payload.from/last_error`와 `private-resend.revision` | 지문 또는 저장 revision이 일치하는 failed 행이 없을 것 |

근거: `server/mail-secret.mjs:3–5`, `server/dal.mjs:5,31–32`, `dist/site.json:3879–3880`, `server/mail.mjs:8`.

### 1-4. 운영 조건별 확인

| 항목 | 운영 현재 상태 | 판정 |
|---|---|---|
| 수신 주소 존재·형식 | `Donge2255@gmail.com`, site revision 8 | 충족 |
| 발신 주소 존재·형식 | `myengga@m31.app`, site revision 8 | 충족 |
| 저장 키 자료 존재 | private-resend revision 1, cipher 필드 있음 | 충족 |
| 저장 암호화 자료 길이 | cipher 104 hex 문자, IV 24 hex 문자 | 존재·길이 확인 |
| 키 평문 길이 | AES-GCM 형식상 52 ciphertext bytes − 16 tag bytes = 36 bytes로 추정 | 실제 평문 조회·복호화는 하지 않음 |
| `RESEND_API_KEY` 우선 환경값 | 현재 배포 바인딩과 secret 목록에 없음 | D1 저장 키를 읽는 경로 선택; 누락 오류가 아님 |
| `ACCOUNTS_SESSION_WRAP_KEY` | secret_text 등록 있음; 값과 길이는 제공되지 않음 | 등록 존재 확인, 값의 형식·복호화 성공을 이번에 직접 재검증하지 않음 |
| `mailKey(env)`의 현재 반환값 | 인증된 관리자 state API를 직접 호출하거나 키를 복호화하지 않음 | 직접 확인 불가. 사용자가 본 ‘저장됨’과 DB 존재는 확인 근거를 구분함 |
| 같은 발신·현재 저장 revision에 연결된 failed 기록이 없을 것 | **차단 행 2건 있음** | **미충족: 이것만으로 false가 유지되는 충분한 원인** |
| 차단 SQL 실행 | 같은 조건 SELECT 성공, 2건 반환 | 조회 장애는 발견되지 않음 |
| 도메인 Verified·발송 권한 | 실제 Resend 계정에 접속하지 않음 | 현재 상태 확인 불가; ready의 실시간 조회 항목도 아님 |

site 문서 갱신: 2026-12-11 12:23:54.353 태국 시간. private-resend 갱신: 2026-11-30 16:12:41.663 태국 시간. 예전 site revision 7에는 발신 주소가 빈 값이었으나 현재 revision 8에는 정상 형식으로 들어 있다. 현재 원인은 ‘발신 주소가 아직 저장되지 않음’이 아니다.

## 2. 관리자 설정 저장 경로

### 2-1. 저장 API·테이블

| 화면 항목 | 동작/API | 실제 저장 |
|---|---|---|
| 수신·발신 주소 | ‘이메일 주소 저장’ → 상단 공통 저장 버튼 → `PUT /api/admin/document`, `key:'site'` | D1 `documents/site`의 settings, revision 증가. `revisions`와 GMP 문서 변경 이력 보존 |
| Resend API 키 | ‘API 키 저장’ → `POST /api/admin/mail-connection`, `{apiKey:...}` | AES-GCM 암호화 후 D1 `documents/private-resend`의 iv·cipher, revision 증가 |
| 키 저장됨 표시 | 초기 관리자 응답 `mailKeySaved: !!(await mailKey(env))`; 키 저장 성공 후 화면 상태 true | 표시값이며 제공사 발송 성공을 뜻하지 않음 |

운영 커밋 기준 근거: `dist/admin.js:250–282`, `reservationMailSettings()`; `dist/admin.js:378`, 공통 저장; `server/worker.mjs:88,90,93`; `server/dal.mjs:6–9,31–32`.

### 2-2. ready와 같은 곳인가

현재는 **같은 D1 문서**를 읽는다. 관리자 키 저장은 D1인데 ready가 무조건 환경변수만 읽는 구조가 아니다. 현재 `RESEND_API_KEY` 바인딩도 없어 D1 경로가 우선적으로 사용된다.

다만 향후 환경변수 `RESEND_API_KEY`가 추가되면 그것이 D1 키보다 우선한다. 그 상태에서 관리자 D1 키만 교체하면 발송에 사용되는 환경 키가 바뀌지 않는 경우가 생길 수 있다. 현재 원격 바인딩에서는 이 충돌이 확인되지 않았다. 근거: `server/mail-secret.mjs:5`.

### 2-3. 저장 검증과 반영되지 않는 경우

- 주소: 브라우저 `type=email`; 서버는 빈 주소를 허용하고, 값이 있으면 `email()`을 적용한다. `email()`은 문자열·200자 미만·공백 없는 `local@domain.tld` 모양을 검사한다. **m31.app 도메인 일치나 Resend 인증은 저장 검증하지 않는다.** 근거: `server/security.mjs:10`, `server/validation.mjs:18`.
- 키: `/^re_[A-Za-z0-9_-]{16,180}$/` 형식만 검사한다. 저장 전에 Resend 발송 권한이나 키 유효성을 호출해 검사하지 않는다. 근거: `server/mail-secret.mjs:4`.
- 키와 주소는 저장 버튼이 서로 다르다. 키를 저장해도 아직 편집 중인 주소까지 함께 저장되지는 않는다. 주소 저장은 전체 site 문서 저장으로 처리된다.
- 키 저장 성공 표시는 제공사 사용 가능 판정과 다르다. 잘못된 키·다른 도메인에 제한된 키도 형식만 맞으면 저장될 수 있다.
- 현재처럼 과거 failed 기록이 현재 키 버전과 연결되면 주소·키가 저장돼 있어도 ready는 false다.
- Resend에서 같은 키의 권한을 수정해도 D1 revision과 실패 기록이 그대로라면 차단은 자동 해제되지 않는다. 현재 ready는 제공사 권한을 재조회하지 않기 때문이다.
- 현재 두 실패 행에는 키 지문이 없고 revision 표식만 있다. 같은 키라도 다시 저장해 revision을 올리면 이 **기존 두 행의 revision 일치 조건**에서 벗어날 수 있다. 그러나 실제 발송 권한은 검증하지 않으므로 이를 연결 해결로 간주하거나, 확인 없이 접수를 다시 여는 방법으로 사용해서는 안 된다.

## 3. Resend 연동 방식

### 3-1. 발송 코드와 엔드포인트

- `server/mail.mjs:11–12`, `notify()`: 예약용 payload를 만들고 수신자별 queue를 저장한다.
- `server/mail.mjs:15–27`, `deliver()`: 미발송 작업을 순회하며 **`POST https://api.resend.com/emails`**를 호출한다.
- 인증: `Authorization: Bearer <실제 값은 미조회>`. JSON payload와 작업별 `Idempotency-Key`를 사용하고 요청 제한 시간은 12초다.
- 성공 기준: HTTP 성공이고 응답에 `id`가 있어야 `sent`로 기록한다. 공급사 접수 성공이며 받은편지함 도착까지 확인하는 기능은 아니다.

### 3-2. 도메인 인증 조회 여부

`/domains`, `/api-keys` 등 Resend 읽기 API를 조회하는 코드는 예약 메일 경로에 없다. ready는 저장 값과 과거 실패만 확인한다. 따라서 `ready=true`여도 현재 도메인 인증·키 권한·실제 수신을 보증하지 않는다. 실제 Resend 도메인/계정 상태는 이번에 변경하거나 조회하지 않았다.

### 3-3. 발신 주소·철자

payload의 `from`은 **`settings.fromEmail`을 그대로** 쓴다. 현재 값은 `myengga@m31.app`이며 표시 이름을 자동으로 붙이지 않는다. `reply_to`는 `settings.restaurantEmail`이다. 메일 모듈이 m31.app이나 gmail을 발신 도메인으로 고정하지 않는다. `dist/site.json`의 기본 발신 값도 비어 있다.

`server/worker.mjs:80`에 보이는 `@myengga.m31.app`은 캘린더 이벤트 UID 식별자이며 Resend의 From을 만드는 코드가 아니다.

`myengga`와 `myeongga`는 서로 다른 발신 표시 철자지만, 두 주소의 도메인은 m31.app으로 같다. 현재 코드 형식 검사에서 `myengga@m31.app`은 통과한다. 실패 응답도 local-part 오타가 아니라 **키의 m31.app 발송 권한**을 지목한다. 철자만 바꾸면 해결된다는 근거는 없다. 원하는 표기는 사장님이 결정하고, 발신은 m31.app을 유지한다.

Resend 공식 문서는 인증한 도메인의 주소로 발송할 수 있다고 설명한다. 키는 발송 권한과 도메인 제한을 따로 가질 수 있다. [도메인 안내](https://resend.com/docs/dashboard/domains/introduction), [API 키 관리](https://resend.com/docs/dashboard/api-keys/introduction).

### 3-4. 실제 실패 기록

D1 전체 관련 mail_jobs는 failed 2건, sent 0건이다. 두 행 모두 같은 보관된 시험 예약 `c0cb404d-fde5-4aca-b039-a83a8c54eccf`에 연결된다. 수신자 개인정보와 키 값은 추가 조회하지 않았다.

| 작업 ID | 종류 | 상태 | 마지막 갱신(태국) | 현재 발신·저장 키 revision 일치 |
|---|---|---|---|---|
| `e2968b39-37a2-4fb9-b181-cfd7bd9bad1c` | received | failed | 2026-12-11 12:30:58.169 | 둘 다 일치 |
| `724bba17-7bf5-42e5-9519-db34000bc8a4` | received | failed | 2026-12-11 12:30:58.498 | 둘 다 일치 |

공통 진단 원문(비밀 값 없음):

> 메일 제공사 응답 403 · This API key is not authorized to send emails from m31.app · stored_key_revision:1

- `mail_jobs.last_error/status/updated_at/provider_id`가 발송 기록이다. 키 지문 표식은 두 행 모두 없음으로 확인했다. 지문 값 자체는 조회하지 않았다.
- 실패 저장: `server/mail.mjs:23–25`, `server/dal.mjs:24–26`.
- `safeMailError()`는 키 형태와 Bearer 값을 가리고 오류 길이를 제한한다(`server/mail.mjs:14`). ready 차단 조회 자체의 예외는 `mail_readiness_failed`로 console에 남긴다(`server/mail.mjs:9`). 이번에는 실시간 로그 tail을 실행하지 않았다.
- 실패 기록은 12월 11일의 과거 사실이다. Resend의 **현재** 권한 상태까지 증명하지 않는다.
- 예약은 이미 보관됐지만 mailReady SQL은 예약 보관·취소 여부를 보지 않아 이 기록 두 건이 계속 준비 상태를 차단한다.

## 4. 시험 발송 기능

### 4-1. 기존 기능

예약과 독립된 ‘테스트 메일 보내기’ 버튼/관리자 엔드포인트는 확인되지 않았다. 설정에는 키 저장과 이메일 주소 저장만 있다(`dist/admin.js:250–282`). 예약 상세에는 **‘미발송 이메일 재시도’**가 있지만, 이는 기존 예약의 실제 미발송 작업을 다시 발송하는 기능이다. 단순 연결 조회가 아니다(`dist/reservation-admin.mjs:103–105`, `server/worker.mjs:97`).

### 4-2. 예약을 만들지 않고 확인하는 방법 — 제안만

1. 현재 가능한 읽기 확인: `/api/booking-config`로 사이트 판정을 확인하고, 관리자가 Resend Dashboard의 Domains·API Keys·기존 Logs를 확인한다. 이 방법은 새 예약·메일을 만들지 않는다.
2. 관리자 인증 후 `/api/admin/state`에는 `mailReady`, `mailKeySaved`가 있다. 전자는 내부 판정, 후자는 키 확보 여부이며 공급사 접속 성공 검사는 아니다. 이번에는 이 인증 API를 직접 호출하거나 운영 로그인하지 않았다.
3. 향후 ‘연결 상태 조회’ 진단을 추가한다면 주소 형식·키 저장 소스·복호화 성공·차단 원인·확인 시각을 구분해 보여 주는 방식이 적합하다. 제공사 읽기 API는 해당 키 권한에 따라 제한될 수 있으므로, 조회 거부와 이메일 발송 권한 거부를 혼동하지 않아야 한다.
4. 실제 시험 메일은 예약을 만들지 않는 전용 기능으로 분리할 수 있으나 별도 구현·발송 승인 대상이다. 이번에는 만들거나 호출하지 않았다. `deliver()` 또는 예약 상세 재시도를 읽기 확인 대신 실행하지 않는다.

## 5. 예약 흐름 전체

### 5-1. 접수부터 메일까지

1. 프런트 `dist/booking.js:27–28`: ready 확인, 폼 검증 후 `POST /api/reservations`.
2. `server/worker.mjs:80`: Origin·횟수 제한, `booking()` 입력 검증(`server/validation.mjs:22`), ready 재검사. 준비되지 않으면 저장 전에 503.
3. `db.insertBooking()` → `reservations`, `site_id='myengga'`, `status='pending'`, JSON body 저장. `requestId`로 중복 요청을 제한한다(`server/dal.mjs:15`).
4. 연락처 보관 동의가 있으면 `rememberCustomer()`가 고객 카드를 연결한다(`server/customers.mjs:8`).
5. `notify(..., 'received')`가 **손님 주소와 매장 수신 주소 각각** mail_jobs를 만든다. 두 주소가 같으면 Set으로 중복을 없앤다. 코드 나열 순서는 손님 → 매장이지, 매장 성공 뒤에만 손님에게 보내는 종속 순서가 아니다(`server/mail.mjs:11–12`).
6. `deliver()`가 각 작업을 Resend에 전달하고 성공/실패를 저장한다. SQL에 ORDER BY는 없어 실제 처리 순서를 보장하지 않는다(`server/dal.mjs:25`).
7. 응답은 예약 pending과 이메일 결과·캘린더 자료다. 최초 손님 메일은 **접수 알림**이다. 관리자가 ‘예약 확정 · 이메일 발송’을 눌러야 status confirmed로 바꾸고 `notify(..., 'confirmed')`로 양쪽에 확정 메일을 별도로 보낸다(`server/worker.mjs:97`).
8. 전날 알림은 별도 scheduled 처리이며 confirmed·손님 이메일·다음 날 방문 조건을 쓴다. ready false면 큐를 만들지 않는다(`server/reminders.mjs:3`, `server/worker.mjs:110`).

### 5-2. 실패 시 예약 저장 여부

- 처음 ready=false: 저장 이전에 차단되므로 새 예약은 생성되지 않는다.
- 예약 저장 뒤 Resend가 거부/타임아웃: 보통 예약은 pending으로 남고 메일만 failed로 저장된다. 반환은 `mail:{sent:false,pending:N}`이다. 발송 실패로 이미 저장한 예약을 롤백하지 않는다.
- 저장 → 고객 카드 → 재검사 → queue → 발송이 하나의 트랜잭션은 아니다. 중간 DB 장애나 `notify()`의 재검사 예외가 나면 HTTP 오류가 나더라도 앞서 저장된 예약이 남을 수 있다. 모든 메일 실패가 동일한 화면 결과를 보장하는 구조는 아니다.
- 프런트는 HTTP 성공 응답에서 `result.mail`을 따로 분기하지 않고 ‘요청이 전달됐다’고 표시한다(`dist/booking.js:28`). 실제 메일 수신 성공으로 해석하면 안 된다. 관리자 상세도 별도 발송 로그 전체를 보여 주는 것은 아니다.

2026년 활성 예약은 0건으로 확인됐다. DB에는 2026년 12월 시험 예약 **보관 1건(pending)**만 남아 있다. 1~12월 달력 0건과 모순되지 않는다. 달력은 `deleted_at IS NULL` 조건으로 보관 예약을 제외한다(`server/reservation-calendar.mjs:8`).

### 5-3. 관리자 취소 처리 방법·메일 여부

활성 시험 예약이 생긴 경우 `/admin?section=bookings` → 해당 날짜/예약 목록 → **상세보기 → 예약 취소 → 확인**을 사용한다. 프런트는 `POST /api/admin/reservation`, `{id,action:'cancel'}`을 전송한다(`dist/reservation-admin.mjs:97–107`).

서버는 `statusBooking(..., 'cancelled')`만 수행하고 `notify()`를 호출하지 않는다. **현재 취소 동작 자체로 손님에게 취소 메일이 가지 않는다.** 예약과 상태 이력은 보존한다(`server/worker.mjs:97`, `server/dal.mjs:16–20`).

현재 남은 시험 예약은 보관 상태여서 정상 목록과 `getBooking()` 조회에서 제외된다. 이번 조사에서는 복원·취소·메일 재시도를 하지 않았다. 취소나 보관만으로 mail_jobs의 실패 기록이 제거되거나 ready가 복구되는 구조도 아니다. 미발송 메일은 계속 남을 수 있으므로, 취소된 예약의 과거 접수/확정 메일 재발송을 막는 검증은 별도 보완 대상으로 볼 수 있다.

## 6. 결론과 수정 제안

### 6-1. 한 줄 결론

**m31.app 발송 권한 403을 기록한 현재 저장 키 revision 1의 실패 2건 때문에 ready가 차단되며, 수신·발신 주소의 미저장이나 별도 사용 스위치가 원인은 아니다.** 현재 Resend 계정의 인증·권한 복구 여부는 대시보드 확인이 필요하다.

### 6-2. 사장님 Resend 대시보드 확인 목록

- [ ] 사용하는 팀/계정에 **m31.app** 도메인이 등록되어 있고 발송 가능한 Verified 상태인지 확인.
- [ ] 등록 대상이 m31.app 자체인지, 별도의 하위 도메인만 인증한 상태인지 확인.
- [ ] 현재 사이트용 키에 Sending access가 있으며 Domain 제한이 **m31.app 또는 이를 허용하는 설정**인지 확인. 다른 사이트/다른 도메인 전용 키를 잘못 저장한 것은 아닌지 확인.
- [ ] 해당 키가 삭제·취소되지 않았는지, 올바른 Resend 팀의 키인지 확인.
- [ ] API 키 Logs에서 기존 403 진단을 확인. 키 값은 전달하지 말고 이름·권한·허용 도메인·확인 결과만 공유.
- [ ] 발신 표기를 `myengga@m31.app`로 유지할지 `myeongga@m31.app`로 할지 결정. 철자 수정만으로 권한 문제가 해결된다고 보지 않음.
- [ ] 매장 수신은 `Donge2255@gmail.com`이 맞는지 확인. gmail은 현재 수신 주소이고, 사장님 방침대로 발신은 m31.app 유지.

도메인은 인증 후 해당 도메인의 주소를 사용할 수 있고, 키의 Permission/Domain은 대시보드에서 관리한다. [Resend 도메인 문서](https://resend.com/docs/dashboard/domains/introduction), [키 권한·도메인 관리 문서](https://resend.com/docs/dashboard/api-keys/introduction).

### 6-3. 우선순위별 제안 — 이번에는 미수행

| 우선순위 | 제안 | 이유·조건 |
|---|---|---|
| 1 · 접수 재개에 필수 | Resend에서 m31.app 인증과 실제 키의 발송 권한을 확인·복구 | 당시 403은 제공사 권한 거부. UI나 주소 표기만 수정해서는 발송 가능을 입증하지 못함 |
| 1 · 접수 재개에 필수 | 권한이 확인된 m31.app 발송용 자격 증명을 관리자 키 저장 경로에 반영하고 ready를 재확인 | 현재 저장 revision에 연결된 실패 차단을 고려해야 함. 검증되지 않은 키 재저장으로 차단만 우회하면 안 됨 |
| 1 · 같은 키 권한만 복구하는 경우 | 과거 실패의 무기한 차단을 재검증 후 해제할 수 있는 관리자 절차 설계 | 현재 provider 상태 변경을 감지하지 못함. 실패 이력 삭제 대신 확인된 자격 버전·검증 시각·감사 이력을 별도로 남기는 방안 제안 |
| 2 | 관리자에 ‘저장됨’과 ‘사용 가능/차단 원인’을 별도로 표시 | 저장 성공이 발송 권한 확인처럼 보이는 혼동 방지. 손님에게는 키/상세 진단 비공개 유지 |
| 2 | `mailReady()`의 실패 조회를 사이트/설정 범위와 유효 기간·재검증 상태로 명확히 한정 | 현재 SQL은 발신 주소와 표식으로 차단하며 예약 보관 상태를 보지 않음. 다른 설정/오래된 실패가 남는 문제를 줄임 |
| 2 | 주소 저장 때 m31.app 정책과 공백 처리를 명확히 하고 저장 후 내부 상태를 새로 조회 | 현재는 이메일 모양만 검사, 별도 키·주소 저장과 상태 표시 갱신이 분리됨 |
| 2 | 접수는 저장됐으나 이메일은 대기/실패인 경우 프런트·관리자 안내 개선 | HTTP 성공과 실제 발송 성공을 구분. 기존 예약 저장 의미는 유지 |
| 2 | 취소 예약의 미발송 재시도 상태 검증 | 취소 처리 자체는 메일 큐를 정리하지 않으며, 서버 retry 경로에 취소 상태를 거르는 조건이 없음 |
| 3 | 예약을 만들지 않는 독립 연결 진단·시험 발송 기능 | 전용 진단과 실제 발송을 구분하고 실제 발송은 별도 승인 뒤 실행 |

현재 증거만으로 즉시 서버 코드 수정이 반드시 필요한 것으로 결론 내리지는 않는다. **m31.app 권한이 확인된 올바른 키로 교체하는 경로는 이미 있다.** 같은 키의 제공사 권한만 변경해 운영하려면, 기존 차단을 안전하게 재검증하는 방식의 보완이 필요할 수 있다. 어느 경로든 실제 수신 성공은 이번 읽기 조사로 확인하지 않았다.

## 부록. 읽기 전용 실행 내역과 조사 한계

- 운영 D1: SELECT 7문장만 실행했고 성공 응답의 **rows_written은 모두 0**이었다.
- Worker: `secret list`, `deployments list`, 현재 버전 `versions view`로 메타데이터를 읽었다. secret은 이름만 보며 값은 노출되지 않았다. 현재 버전의 `RESEND_API_KEY` 바인딩 부재를 확인했다.
- 공개 HTTP: `/api/booking-config`, `/booking.js`, `/admin.js`의 GET만 사용했다. 예약 폼 POST와 관리자 설정 POST/PUT는 호출하지 않았다.
- 공개 HTML 홈을 새로 열어 접속 집계를 발생시키는 방식은 사용하지 않았다. `server/traffic.mjs:4`에서 JSON·JS GET은 HTML 접속 집계 대상이 아니다.
- 운영 R2 조회·쓰기, Resend 계정/API 호출, 메일 발송, 실시간 로그 tail, build/tsc 및 테스트 발송은 하지 않았다.
- 인증된 운영 관리자 state API의 복호화 성공 여부는 직접 조회하지 않았다. 키 길이는 암호화 자료 길이에서 추정했으며 실제 키 문자·접두어·지문·암호문 값은 보고서에 없다.
- UI 변경은 본 조사 시작 전에 이미 미커밋 상태였고 그대로 보존했다. 보고서 커밋에 포함하지 않는다.

메타데이터 조회 명령:

```sh
node scripts/wrangler.mjs secret list --config wrangler.json
node scripts/wrangler.mjs deployments list --config wrangler.json
node scripts/wrangler.mjs versions view 52290158-66d7-4212-baac-cad69f673eaa --config wrangler.json --json
```

마지막 명령은 출력을 메모리에서 필터링해 관련 binding 이름·type·값 노출 여부·길이만 확인했다. 원문 바인딩 값은 출력하거나 보고서로 저장하지 않았다.

D1 명령(다음 SQL 7개를 하나의 `--command` 인수에 세미콜론으로 연결):

```sh
node scripts/wrangler.mjs d1 execute m31-myengga --remote --config wrangler.json --json --command '<아래 SELECT 문장>'
```

```sql
SELECT revision,updated_at,updated_by,json_extract(body,'$.settings.restaurantEmail') AS restaurantEmail,json_extract(body,'$.settings.fromEmail') AS fromEmail,json_extract(body,'$.settings.reservationRetentionDays') AS retentionDays FROM documents WHERE site_id='myengga' AND key='site';

SELECT revision,updated_at,updated_by,CASE WHEN json_type(body,'$.cipher')='text' AND length(json_extract(body,'$.cipher'))>0 THEN 1 ELSE 0 END AS cipher_present,length(json_extract(body,'$.cipher')) AS cipher_hex_length,length(json_extract(body,'$.iv')) AS iv_hex_length,length(json_extract(body,'$.cipher'))/2-16 AS inferred_plaintext_bytes FROM documents WHERE site_id='myengga' AND key='private-resend';

SELECT m.id,m.reservation_id,m.kind,m.status,m.updated_at,json_extract(m.payload,'$.from') AS fromEmail,CASE WHEN instr(lower(m.last_error),'re_')>0 OR instr(lower(m.last_error),'bearer ')>0 THEN '[potential credential redacted]' ELSE substr(m.last_error,1,CASE WHEN instr(m.last_error,' · credential:')>0 THEN instr(m.last_error,' · credential:')-1 ELSE length(m.last_error) END) END AS safe_error,CASE WHEN instr(m.last_error,' · credential:')>0 THEN 1 ELSE 0 END AS fingerprint_recorded,CASE WHEN substr(m.last_error,-length(' · stored_key_revision:'||k.revision))=' · stored_key_revision:'||k.revision THEN 1 ELSE 0 END AS blocks_current_stored_revision,CASE WHEN json_extract(m.payload,'$.from')=json_extract(s.body,'$.settings.fromEmail') THEN 1 ELSE 0 END AS same_current_sender FROM mail_jobs m LEFT JOIN reservations r ON r.id=m.reservation_id LEFT JOIN documents k ON k.site_id='myengga' AND k.key='private-resend' LEFT JOIN documents s ON s.site_id='myengga' AND s.key='site' WHERE r.site_id='myengga' ORDER BY m.updated_at DESC LIMIT 20;

SELECT m.status,COUNT(*) AS count FROM mail_jobs m JOIN reservations r ON r.id=m.reservation_id WHERE r.site_id='myengga' GROUP BY m.status;

SELECT substr(json_extract(body,'$.date'),1,7) AS month,status,CASE WHEN deleted_at IS NULL THEN 'active' ELSE 'archived' END AS visibility,COUNT(*) AS count FROM reservations WHERE site_id='myengga' AND substr(json_extract(body,'$.date'),1,4)='2026' GROUP BY month,status,visibility;

SELECT revision,created_at,actor,json_extract(body,'$.settings.restaurantEmail') AS restaurantEmail,json_extract(body,'$.settings.fromEmail') AS fromEmail FROM revisions WHERE site_id='myengga' AND key='site' ORDER BY revision DESC LIMIT 8;

SELECT COUNT(*) AS blocking_failed_jobs FROM mail_jobs m LEFT JOIN documents k ON k.site_id='myengga' AND k.key='private-resend' JOIN documents s ON s.site_id='myengga' AND s.key='site' WHERE m.status='failed' AND json_extract(m.payload,'$.from')=json_extract(s.body,'$.settings.fromEmail') AND substr(m.last_error,-length(' · stored_key_revision:'||k.revision))=' · stored_key_revision:'||k.revision;
```
