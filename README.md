# 명가 · 식당 웹사이트

운영 예정 도메인: https://myengga.m31.app

- 공개 페이지: `/ko`, `/th`, `/en`.
- 차림표: `/{언어}/menu`, `/{언어}/menu/beef` 등 영문 slug. 최초 HTML에도 메뉴·가격 표시.
- 매거진: `/{언어}/magazine/{slug}`. 관리자에서 초안·발행·본문·이미지 편집.
- 관리자: `/admin` 또는 `/admin.html`. 사이트 전용 관리자 로그인과 Accounts 회사 관리자 SSO.
- A4 책자/PDF: `/{언어}/menu-book`. 공개 메뉴 데이터와 동일한 데이터로 생성.
- 정책·연락처: `/{언어}/privacy`, `/{언어}/terms`, `/{언어}/contact`.

## 데이터 및 권한 분리

명가 전용 Worker `m31-myengga`, D1 `m31-myengga`, R2 `m31-myengga-media`. Accounts 작업공간은 `6a7b1abe-505f-466f-abd5-a1c5f8b3e8ea`, 앱 `myengga`. 서버가 매 요청마다 해당 회사·관리자 역할을 확인합니다. 사이트 전용 관리자는 이 사이트의 D1/R2만 접근합니다. 로그인 쿠키는 HttpOnly/Secure/SameSite이며 비밀번호는 PBKDF2 해시로만 저장합니다.

`server/dal.mjs`가 모든 사이트 DB 접근을 담당합니다. 콘텐츠는 낙관적 버전 충돌 감지와 이전 버전 보관을 지원합니다. 이미지는 새 UUID 경로에 업로드하며 덮어쓰지 않습니다.

## 관리자 설정

메뉴·가격·이미지, 페이지별 다국어 문구·링크, 히어로 추가·순서·삭제, 매거진, 예약·통계를 편집할 수 있습니다. 사이트 설정에서 매장 수신 이메일, Resend 인증 발신 이메일, Resend 키, 개인정보 문의 이메일, GA4 ID를 입력합니다. Resend 키는 별도 암호문으로 저장하고 읽기 API에 반환하지 않습니다.

메일 연결 전에는 온라인 예약 전송이 비활성입니다. 예약 접수 시 양쪽에 접수 알림을 보내고, 관리자 확정 시 확정 이메일을 양쪽에 발송합니다. 이메일 발송 실패와 예약 상태는 구분하며 재시도를 제공합니다. 실제 이메일 테스트는 아직 하지 않았습니다.

## 개인정보

선택 통계·Google 분석·지도는 각각 동의를 받은 뒤 동작합니다. 필수 동의 쿠키 180일, 자체 국가·기기·페이지 합계 30일, 예약 기본 180일(관리자 설정). IP는 통계에 저장하지 않으며 보안용 단기 해시는 정리합니다. 태국어·한국어·영어 정책을 제공합니다. 법적 적용은 실제 운영 주체·계약·도구 설정과 함께 검토해야 합니다.

## 로컬 검증

기존 Wrangler 실행 파일: `../../m31-line-bot/node_modules/wrangler/bin/wrangler.js`.
별도 gitignored `wrangler.local.json`으로 로컬 D1/R2를 사용합니다. `LOCAL_ADMIN=true`는 루프백에서만 동작하며 운영 설정에는 없습니다. `.dev.vars`·`.local`·`.wrangler`는 커밋하지 않습니다.

- 코드/권한 검증: `node --test test-worker.mjs`
- 로컬 저장·충돌·원복: `node scripts/test-local.mjs`
- SEO: `node scripts/check-seo.mjs` (`SEO_BASE` 지정 가능)

## 재사용

`templates/restaurant-v1/`과 `templates/restaurant-v1.zip`에 기능형 템플릿을 보관합니다. 새 식당에는 새 회사/사이트 ID, Accounts 앱, D1, R2, 도메인, 비밀 설정을 연결하고 새 식당의 자료만 입력해야 합니다. 운영 자격 증명·예약·통계·기존 식당 메뉴/매거진 기록은 템플릿에 포함하지 않습니다.
