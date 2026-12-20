# 공개 사이트 6개 항목 수정 · 2026-12-20

조사 기준: `8d5627f` 이후. 운영 예약·메일 발송 없이 로컬 fixture로 검증한다. 작업 중인 POS 보고서와 samples는 제외한다.

## 수정 전 원인과 계획

1. `dist/style.css:21,28–30`: 공통 헤더의 좁은 nav 영역과 큰 gap이 태국어 텍스트를 줄바꿈시킴. 메뉴 항목에 nowrap을 적용하고 1101–1599px의 태국어 헤더 간격·문자 크기만 조정한다. 문구 변경 없음.
2. `dist/site.json:449,1098`, `dist/news.json:24,47,90`, `server/seo.mjs:77`, `dist/photo-replacements.js:1`: 원본 대용량 사진 경로를 그대로 출력하고 CMS 로딩 후에도 원본으로 되돌림. 원본을 보존하면서 1200px/640px WebP 파생 이미지를 만들고 서버 출력·동적 이미지의 src/srcset에 함께 적용한다. 관리자 대체 업로드가 있으면 그 사진을 우선한다.
3. `server/validation.mjs:22`, `dist/booking.js:28`, `dist/index.html:19`(menu/privacy에도 공통 예약 폼), `server/mail.mjs:14–15`: 전화는 길이만 검사, 이메일은 필수, 메일 수신 집합에 빈 이메일도 들어갈 수 있음. 전화 문자·숫자 수를 양쪽 검증하고 이메일 선택 입력, 언어별 오류, 개인정보 링크를 적용한다. 비어 있는 손님 이메일은 메일 큐에서 제외한다.
4. `server/seo.mjs:74`: 다른 언어의 terms article에 hidden만 붙여 본문 HTML에 세 언어가 남음. 해당 언어 article만 출력하고 기존 푸터 개인정보 옆에 약관 링크를 추가한다. 약관 본문은 보존한다.
5. `dist/app.js:19`, `dist/style.css:21–24`: 모바일 nav.open과 cookie-banner가 동시에 화면을 차지함. nav.open 동안에만 쿠키 배너를 숨기는 CSS를 적용하고 동의 로직은 유지한다.
6. `dist/theme.js:1`, `server/seo.mjs:73`, `dist/book.html:38`: 테마 버튼 영어 하드코딩, contact main 재작성 시 id 누락, 메뉴북 main의 기존 book id. 공개 페이지는 테마 버튼·aria-label을 언어별로 적용하고 main에 일관된 id를 부여한다. 메뉴북의 기존 #book 동작을 보존할 수 있게 main 안에 book 컨테이너를 유지한다.

## 결과

### 항목별 파일·커밋

| 항목 | 변경 위치(현재 파일 기준) | 커밋 |
|---|---|---|
| 1 | `dist/style.css:273–281` | `d63778a` |
| 2 | `dist/optimized-images.mjs:1`, `dist/photo-replacements.js:1`, `server/seo.mjs:1,81`, `dist/assets/*-640.webp`, `*-1200.webp` | `fbdd35c`, `d278b3b` |
| 3 | `server/validation.mjs:1,23`, `server/mail.mjs:15`, `dist/booking.js:3,13–16,33`, `dist/booking-validation.mjs:1`, index/menu/privacy의 예약 폼 | `91cdccd` |
| 4 | `server/seo.mjs:75,82` | `381c492` |
| 5 | `dist/style.css:284` | `a40abaf` |
| 6 | `dist/theme.js:1`, `server/seo.mjs:74`, `dist/privacy.html:1`, `dist/terms.html:1`, `dist/book.html:38` | `dba3c28` |

### 태국어 헤더

| 화면 폭 | 메뉴 항목 높이(7개 모두 동일) | 결과 |
|---|---|---|
| 1280px | 50.39px | 한 줄, 헤더 전체 100px, 가로 넘침 없음 |
| 1440px | 50.39px | 한 줄, 헤더 전체 100px, 가로 넘침 없음 |
| 1600px | 53.80px | 한 줄, 헤더 전체 100px, 가로 넘침 없음 |

예약 버튼·언어 선택·테마 버튼도 같은 줄이다. 실제 로딩한 웹 폰트 기준 Chromium 측정이며 iPhone 실기기 검사는 별도다.

### 이미지 용량(바이트/1024, KiB)

| 원본 | 원본 → 큰 화면 WebP | 모바일 WebP |
|---|---|---|
| portfolio-local-kimchi-2025-original.png | 1637.2 → 82.0 | 34.1 |
| portfolio-songpyeon-2026-original.jpg | 1367.6 → 61.7 | 25.3 |
| beef-grill-v2.jpg | 721.8 → 174.4 | 62.5 |
| portfolio-korean-food-journey-2025-original.jpg | 647.4 → 67.3 | 31.4 |
| table-v2.jpg | 634.7 → 127.0 | 41.7 |

모두 300KB 이하. 원본 파일과 원본 링크는 보존. 작은 화면 640w, 큰 화면은 원본 크기에 따라 1037/1080/1200w srcset이며 관리자 업로드 교체 사진은 최적화 원본으로 되돌리지 않는다.

### 예약·모바일·언어 확인

- KO/TH/EN 모두 전화 `abc` 거부, 숫자 8자리 거부, 허용하지 않는 괄호·문자 거부.
- 이메일 빈 값으로 클라이언트 폼 통과·가상 제출 완료. 잘못된 이메일 형식은 거부.
- 서버 fixture에서도 이메일 빈 값 저장 가능, 손님 이메일 없이 가게 알림 1건만 큐 생성. Resend 호출은 메모리 대역으로만 처리했으며 실제 메일·예약 전송 없음.
- 개인정보 링크는 해당 언어의 privacy이며 `_blank`로 열림.
- 약관은 각 언어 H1/본문 하나만 출력. 개인정보 옆 약관 링크 존재.
- 390px 메뉴 열기 동안 쿠키 배너 숨김, 메뉴 닫기 후 재표시.
- 공개 테마 버튼의 보이는 문구와 aria-label이 언어별로 일치.
- contact의 `main#main` 확인. 메뉴북 기존 #book 렌더링 컨테이너는 main#main 안에 유지했다.
- 브라우저 증거: `docs/previews/public-qa-20261220/`. 스크립트 `test-support/public-qa-browser.mjs`는 모든 예약 API를 가상 응답으로 차단한다.
- 지문 파일은 위 DOM/브라우저 검증 후 변경 파일만 갱신했다. 이전 모든 화면의 대비 검사를 다시 수행했다는 의미는 아니다.

### 로컬 실행

저장소 루트에서 `npm run dev` → `http://127.0.0.1:8147/th`, `/ko`, `/en`, 각 `/contact`, `/terms`.

메일을 실제로 보내지 않는 자동 검사: `node --test test-public-qa-20261220.mjs`.

브라우저 검사는 Playwright가 있는 환경에서 `PLAYWRIGHT_MODULE=<playwright 모듈 경로> CHROME_PATH=<Chrome 실행 파일> node test-support/public-qa-browser.mjs`. 127.0.0.1:8147 요청을 전부 격리 fixture/가상 API로 처리하므로 운영 DB·메일에 닿지 않는다.

전체 `npm test` 318개 통과, 실패·누락 0. 최종 이미지 메타데이터 보완 뒤 관련 fixture 4개와 브라우저 검사를 다시 통과했다. `npm run deploy:check` 통과.

번역 부분은 `3305c3b`를 먼저 별도 배포했다(운영 버전 `72a4fdad-9b64-423c-825b-29ee9dd604f4`). 공개 사이트 6개 항목은 이 검증 완료 커밋을 기준으로 뒤이어 별도 배포한다. 실제 운영 예약·메일 발송은 시험하지 않는다.

## 운영 배포 완료

- 번역 선행 배포: 코드 `3305c3b`, 버전 `72a4fdad-9b64-423c-825b-29ee9dd604f4`.
- 공개 사이트 후속 배포: 코드 `89f3c42`, 버전 `e1d8c1dc-5d4f-4e21-8776-c7c712b9aaa3`.
- 운영 읽기 전용 확인: 수정 JS/CSS·큰 WebP 5개 파일 해시 일치. KO/TH/EN 약관 article/H1 각 1개, contact main 앵커, 약관·개인정보 링크, 이메일 필수 해제 확인.
- 운영 예약 POST·실제 메일 발송·운영 설정 변경은 하지 않았다. 운영 소스는 위 코드 커밋이며 이후 이 배포 결과 기록 커밋은 문서 전용이다.
