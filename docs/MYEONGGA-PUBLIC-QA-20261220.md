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

검증 결과와 항목별 커밋은 작업 완료 후 기록한다.
