# 명가 운영 전환

사용자 요청: 2026-11-29. 도메인 `myengga.m31.app` (사용자 표기 유지).

- D1 생성 완료: m31-myengga, 6476b05b-6268-4281-a4e7-ef2243eece6f (APAC).
- R2 생성 완료: m31-myengga-media. 타 회사 저장소를 사용하지 않음.
- Accounts: poweryongin@gmail.com 기존 계정 확인. 명가 전용 작업공간 생성 승인됨. 실제 작업공간/앱 등록 및 로그인 검증 진행 중.
- Google Analytics ID: 관리자에서 나중에 입력하기로 사용자 지정. 미설정 동안 Google Analytics 로드 안 함.
- 예약 이메일: 관리자 설정에서 매장 수신 주소/인증 발신 주소 입력. Resend 비밀 연결이 없으면 접수 비활성. 접수와 확정 상태 분리; 확정 이메일은 관리자 확정 시 손님/매장으로 각각 발송. 실제 테스트 메일 발송은 아직 하지 않음.
- 게시: 로컬 검증 후 요청 도메인에 배포. 아래에 실제 버전/검증 근거 추가 예정.

로컬 관리자 우회는 별도 gitignored wrangler.local.json의 LOCAL_ADMIN=true와 loopback 호스트에서만 허용. 운영 wrangler.json에 넣지 않음.

## 설정/검증 추가
- Accounts 전용 작업공간 생성 완료: 6a7b1abe-505f-466f-abd5-a1c5f8b3e8ea. 기존 poweryongin@gmail.com에 이 작업공간의 관리자 권한 연결. 기존 Accounts DAL의 appAccess로 확인.
- Accounts 앱 myengga / callback https://myengga.m31.app/api/auth/callback 등록. 실제 브라우저 SSO 로그인에는 사용자 본인 인증 필요.
- 사이트 전용 admin 계정 해시 및 세션 암호화 키를 Worker Secret에 설정. 비밀번호 원문은 저장하지 않음.
- 로컬: D1 저장/공개 반영/충돌 차단/원복, R2 이미지 업로드·조회, 초안 비공개, CSRF/회사 불일치 차단 검증.
- A4 PDF 23쪽 다운로드 확인. 각 페이지 MediaBox 595.276×841.89pt 확인.
- 로컬 언어별 slug·SSR 가격·canonical·hreflang·JSON-LD·sitemap·네 검색봇 응답·진짜 404 검증. PC/390px 모바일 확인.
- Cloudflare 기존 도메인 충돌 없음. Zone AI Bot/WAF 상세 조회는 현재 OAuth 권한의 403으로 미확인; 설정 변경하지 않음. 공개 UA 응답은 배포 후 별도 확인.
- Google/Bing 등록은 Google 계정 본인 로그인 후 진행 가능. 비밀번호/인증 코드는 입력하지 않음.

## 공개 배포

2026-11-29 공개 배포 완료: `03387cf7-0206-440c-bd17-1adedc8da1be`.
- https://myengga.m31.app/ko
- https://myengga.m31.app/admin
- https://myengga.m31.app/ko/menu-book
- 코드 커밋 e5d74bb. push 없음. 코드 공개 배포 1회.
- 공개 HTTPS·SSR·관리자 차단·Accounts redirect·민감 설정 비노출 확인. 브라우저 JS 오류 없음.
- IndexNow 63 URL / 202 Accepted. Google/Bing 본인 로그인 단계 남음.
- GA4 ID와 매장 이메일/발신 주소/Resend 연결은 사용자 요청대로 관리자에서 나중에 입력. 실제 예약 메일 수신 확인은 아직 안 함.
- 전용 템플릿: templates/restaurant-v1.zip. 회사 운영 데이터·연결·비밀 제외.
