# 명가 공식 도메인 연결 — 2026-12-12

사용자 요청: `myeong-ga.com`을 기존 명가 사이트에 연결한다. 기존 Cloudflare 계정·Worker `m31-myengga`·명가 회사·D1·R2를 그대로 사용한다. 신규 사이트·계정·DB·유료 상품은 만들지 않는다.

## 확인한 기존 상태

- 대상 Cloudflare zone `068f802fb51facd1ea578c1b5faccaa1`, 상태active, 기존 명가와 같은 계정.
- 공개NS: `alexa.ns.cloudflare.com`, `fonzie.ns.cloudflare.com`.
- 연결 전 apex A/AAAA/CNAME/MX 없음, www CNAME 없음. Worker 도메인은 기존 `myengga.m31.app`만 연결되어 있었음. 대상 zone의 Worker route는없음.
- 기존 OAuth로 전체 DNS목록·ruleset 조회는403이므로 이를 변경하거나 추가 권한을 요청하지 않았다. 사용자가 지정한 빈 웹호스트는 Workers Custom Domain 연결 방식으로 Cloudflare가 관리하도록 한다. 기존 메일·타회사 레코드는 변경하지 않는다.

## 설정

- 기존custom domain에 apex `myeong-ga.com` 및 `www.myeong-ga.com`을 추가.
- www와 apex HTTP는 경로·검색값·HTTP메서드를 보존하는308로 `https://myeong-ga.com`에 연결.
- 공개 주소는 `PUBLIC_ORIGIN=https://myeong-ga.com`: canonical, hreflang, 공유URL, 사이트맵, robots, llms, 메뉴북 이미지·PDF 링크에 사용.
- 기존 `APP_ORIGIN=https://myengga.m31.app`는 그대로 유지한다. 이 값은 관리자 쿠키의 AES-GCM 추가 인증 데이터이므로 직접 바꾸면 기존 암호화 세션을 읽지 못한다. 새 공개 주소와 암호화 문맥을 분리해 기존 주소의 세션을 보존했다.
- 두 주소에서 같은 회사·메뉴·레시피·주문 데이터를 사용하며 권한 검사를 그대로 적용. 다른 도메인의 Origin을 허용하지 않는다. 각 호스트의 `__Host-` 쿠키는 브라우저 규칙상 서로 공유되지 않으므로 새 주소의 관리자는 최초1회 로그인해야 한다.
- 인쇄된 기존QR·기존주소는 계속 접속 가능. 메뉴 내용·가격·직원·예약·주문 DB 변경 없음.

## 검증

전용6개 테스트: 리소스·암호화 origin 유지, 양쪽 주소의3개 언어 canonical, 메뉴북16쪽·회사 격리, www/HTTP308경로·쿼리·메서드 보존, 공개 검색정보·동일출처 쓰기 제한, 공개도메인 추가 후 기존 관리자 암호화 세션 유효성. 전체 회귀와 Worker dry-run을 거쳐 배포한다. 실제DNS·HTTPS·사이트·메뉴·메뉴북·관리자 비인증 차단·사이트맵·구/신 도메인 접속 결과를 배포 후 별도 기록한다.

공식 연결 방식 참고: [Cloudflare Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

로컬 검증 완료: 전용6개 포함 전체183개 테스트 통과, Worker dry-run·JS 구문·공백 검사 통과. 로컬 설치 생성기는 PUBLIC_ORIGIN도 localhost로 재정의해 운영 도메인으로 로컬 미리보기 링크가 향하지 않게 했다. 운영 데이터·비밀값·인증키 변경 없음.

## 실제 적용·접속 검증

- 기능 소스커밋 `1f76300` 푸시·배포 완료. Worker버전 `2bb19372-ba5b-486e-b86e-0293415b7b14`.
- 기존Worker에3개 도메인 모두 enabled, 인증서 설정 존재: `myengga.m31.app`, `myeong-ga.com`, `www.myeong-ga.com`.
- 2026-12-12 10:55 UTC 공개서버 요청31개 검사 통과. 인증서 검증을 끄지 않고 HTTPS로 확인했다. apex와www 공개A레코드도 정상 조회.
- 새주소 루트301→/th, ko/en/th 홈페이지·메뉴·메뉴북200, 각 canonical이새주소. www308경로·쿼리 보존 및HTTP→HTTPS확인.
- 메뉴북16쪽·마지막예약폼·검은테마, 이미지와다운로드URL의새주소확인. PDFSHA `5ea7aba045c289689726af5f1745e9d1066cb1c3acc34a68d8f8e46c561b2c74` 일치.
- 기존주소200유지, 구/신주소메뉴JSON완전일치. 사이트맵·robots·llms 새공식주소확인.
- 관리자·주방레시피·주문·캐시어HTML200, 비인증관리자API401, 잘못된Origin쓰기는403, 새주소동일Origin로그아웃204. 실제 사용자 세션·주문·예약·이메일을 생성하거나 변경하지 않음.
- 새주소CSS·육회/보쌈원본 이미지의실제바이트가 배포본과같음. 실제휴대폰UI조작·물리인쇄는이접속검증에포함하지않음.
