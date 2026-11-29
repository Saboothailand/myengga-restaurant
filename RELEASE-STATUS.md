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

## 2026-11-29 운영 개정 준비
- 사용자가 새 지시에서 커밋·푸시·배포 승인. 앞서 첨부한 커밋만 지시를 대체.
- 관리자 페이지는 유지하고 공개 관리자 링크·오류나는 M31 SSO 버튼 제거. 기존 SSO URL은 /admin으로 303.
- 지도 보기 동의 화면 제거: 자체 호스팅 위치 이미지 자동 표시, 쿠키 선택은 통계·Google Analytics만.
- 관리자 사이트 설정의 KakaoTalk/LINE ID를 공개 연락처에 표시. 미입력 시 숨김.
- 102개 메뉴 설명 3개 언어 연결, 카드 2줄 제한, 확대창/전체 가격표는 전체 설명. meta description 교체. 원본 menu.json diff 없음.
- 카테고리 전환 시 문서·메뉴 JSON 추가 요청 0회. 최초 HTML 메뉴 데이터를 재사용. 목록 이미지 53,743,429 → 4,240,648 bytes (92.1% 감소); 확대/책자는 원본 사용.
- A4 메뉴북 37쪽, 검정·금색 큰 음식 사진. 홈/메뉴에 진입 링크. 관리자 가격/사진을 공통 menu.json에서 읽고 PDF 생성 직전에 한 번 더 읽음. 로컬 변경 fixture 반영 확인.
- 3개 언어 102카드/101목록, 모바일 확대창, 자동 지도, 쿠키 설정, 6개 매거진 사진 왼쪽 배치, Worker 9개 검증 통과.
- 운영 D1의 site/menu/magazine 저장 문서 없음 확인; 관리자 편집을 덮어쓰지 않고 seed 콘텐츠 업데이트로 반영 가능.
- Git 원격 없음. 새 비공개 GitHub 저장소 생성 시 자동 승인 검토 거절: 목적지 명시 승인 요청 중. 배포는 별도 승인되어 진행 가능.
- PB 사운드 키트 실제 파일 없음. 재구현·임의 음원 교체 안 함. npm run build/tsc/OpenNext build는 실행하지 않음 (현재 정적 Worker 구성).

## 운영 개정 배포 완료
- Worker 버전 `8e57b2ed-a82c-459d-a106-3f42986c33d1`, 소스 커밋 `c731b59`. 이번 묶음 배포 1회.
- 공개 홈 자동 지도/지도 보기 버튼 제거/메뉴북 링크, 3개 언어 SSR 102카드와 설명 스크립트 선행 로드, 메뉴북 200, 매거진 6개, 관리자 SSO 버튼 없음 확인.
- 지도 WebP 및 목록 WebP HTTP 200. 퇴역한 auth/start → /admin 303. 비로그인 관리자 API 401. 공개 설정에 수신/발신 이메일 미노출, KakaoTalk/LINE ID 필드만 제공.
- Googlebot/Bingbot/OAI-SearchBot/Claude-SearchBot 메뉴 HTTP 200, 잘못된 slug HTTP 404 확인.
- IndexNow 69 URL / HTTP 200 접수 (실제 색인 여부 미확인).
- 근거: .local/revision-checks/{final-checks.json,production-checks.json,worker-tests.txt,indexnow-result.txt,menu-book.pdf}. PDF 37쪽 모두 A4 MediaBox 확인, 페이지 2 이미지 렌더 확인.
- Resend/GA4/Google Search Console/Bing 본인 로그인은 이전과 동일하게 미완료. 사운드 키트는 실물 파일 미제공으로 미설치.
