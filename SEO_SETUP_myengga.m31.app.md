# SEO_SETUP_myengga.m31.app

작성: 2026-11-29 (Asia/Bangkok)
종류: 식당 웹사이트 + 매거진. 쇼핑몰/뉴스 발행 사업자 등록 대상이 아님.
국가: 태국. 언어: 한국어·태국어·영어.
공개 매장: 명가 · Myeongga. 212/16–17 Sukhumvit Plaza, Soi Sukhumvit 12, Bangkok 10110, Thailand. +66 (0)2 229 4658. 이메일은 미설정이며 관리자에서 입력 예정.

## 1. 공개 전 검증

| 항목 | 결과 | 근거 / 제한 |
| --- | --- | --- |
| robots.txt | 코드/로컬 통과 | 공개 허용, /admin·/api·검색 차단, 사이트맵 명시 |
| sitemap.xml | 코드/로컬 통과 | ko/th/en + x-default. 비공개 매거진 제외 |
| 홈·차림표·매거진·연락처 | 코드/로컬 통과 | HTTP 200, 자기 canonical·다국어 hreflang |
| title / description | 통과 | 언어·페이지·음식 분류·매거진 글별 값 |
| OG / 대표 이미지 | 통과 | 제목·설명·URL·이미지·large preview |
| JSON-LD | 파싱 통과 | Restaurant / Organization / WebSite / BreadcrumbList / Article |
| 최초 HTML 메뉴·가격 | 통과 | JavaScript 없이 메뉴 이름·가격·이미지·기사 요약 제공 |
| 없는 주소 | 통과 | 진짜 404 |
| 검색봇 UA | 로컬 통과 | Googlebot/Bingbot/OAI-SearchBot/Claude-SearchBot |
| Cloudflare AI 차단/WAF | 상세 미확인 | 기존 OAuth로 설정 조회 403. 기존 설정 변경 안 함. 공개 응답 별도 기록 예정 |
| 신뢰 페이지 | 통과 | 매장 연락처·개인정보/쿠키·예약 이용 안내, 푸터 링크 |
| llms.txt | 통과 | 소개·주요 URL·사이트맵 |

## 2. 내용 기준

- 원본 차림표 101개 항목 유지, 가격·한국어/태국어/영어·사진 제공. 콜라/사이다는 웹 사진 카드에서 구분.
- 문화원 등 원문을 연결한 실제 활동 기록 4건. 관리자 초안은 공개 피드·사이트맵에서 제외.
- 식당 웹사이트이므로 재고·배송·반품·FDA·GTIN 및 Merchant Center 항목은 해당 없음.
- 미설정 값: 공개 이메일, GA4 측정 ID. 사용자 지시에 따라 나중에 관리자에서 입력.
- 대표 인사말은 편집 초안 표시 유지. 실제 법인명·개인정보 연락처·서비스 계약의 최종 운영 확인 필요.

## 3. GA4 / 검색 등록

- GA4: 관리자 입력란과 동의 후 로드 구현. 측정 ID 없음. 속성 새로 생성하지 않음. 실시간 page_view 확인 미실시.
- 자체 통계: 선택 동의 후 국가·기기·페이지별 일일 합계, 30일 보관. IP를 통계 표에 저장하지 않음.
- Google Search Console: 공개 배포 후 본인 로그인 필요. 속성 소유권 인증·사이트맵 제출·색인 요청·수동 조치/보안 화면 확인은 아직 완료로 간주하지 않음.
- Bing Webmaster: Google 인증 후 해당 사이트만 가져오기 필요. 로그인/가져오기 미실시.
- IndexNow: 공개 도메인의 소유권 파일과 공개 URL 제출 결과를 배포 후 추가.
- Merchant Center / Publisher Center / Google News: 식당 안내 웹사이트이므로 적용하지 않음. 제출·광고·결제 작업 없음.

## 4. 사장님이 직접 해야 할 일

1. 관리자 사이트 설정에 명가 수신 이메일, Resend 인증 발신 이메일/키, 개인정보 문의 이메일을 입력. 설정 전 예약 전송 비활성. 실제 수신/발신 시험은 아직 안 함.
2. GA4 ID를 나중에 입력하고 동의 후 실시간 조회 확인.
3. Google 계정 본인 로그인 후 Search Console 소유권 인증과 Bing 가져오기 진행. 비밀번호·인증 코드는 Codex가 입력하지 않음.
4. Cloudflare 관리 화면에서 해당 zone의 AI 차단/WAF 상세 확인. 기존 공통 zone 설정은 임의 변경하지 않음.

## 5. 후속 검토

- 1주 후 2026-12-06: 색인 수·미색인 사유 상위 5개 확인.
- 4주 후 2026-12-27: 최근 28일 클릭·노출 상위 10개와 색인 상태 확인.
- 예약된 자동 실행 작업은 생성하지 않음.

## 6. 버전

코드 커밋: e5d74bb (push 없음).
공개 배포 버전·검증 결과는 배포 후 아래에 추가.

## 7. 공개 배포 확인

- 공개 배포 1회 완료. Cloudflare Worker 버전: `03387cf7-0206-440c-bd17-1adedc8da1be`.
- https://myengga.m31.app/ko · /th/menu/beef · /en/magazine/songpyeon-2026 · /ko/contact: HTTPS 및 HTTP 200 확인.
- 공개 도메인에서 canonical·hreflang·OG·JSON-LD·SSR 가격·사이트맵·진짜 404·4개 검색봇 UA 확인 통과.
- 관리자 화면 HTTP 200 / 비로그인 관리자 API HTTP 401 / Accounts 로그인 시작 HTTP 303 및 안전한 흐름 쿠키 확인.
- Resend·매장 이메일 미입력 상태라 예약 전송 비활성 확인. 이메일 실제 전달 시험은 하지 않음.
- 공개 JSON에는 매장 수신/발신 이메일과 메일 키가 반환되지 않음.
- 비상업 제한 문화원 사진의 공개 URL은 404 확인.
- IndexNow: 2026-11-29 11:13 Bangkok, 공개 URL 63개 제출, HTTP 202 접수. **실제 수집·색인·검색 순위 확인과는 다름.**
- Google Search Console 속성 인증·사이트맵 제출·색인 요청·수동 조치/보안 확인과 Bing 가져오기는 본인 로그인 전이므로 미완료.

근거 파일(로컬): `.local/public-checks.json`, `.local/seo-public-results.txt`, `.local/indexnow-result.json`, `.local/cloudflare-release-check.json`.
참고 문서: [Google localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions), [Google canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [Consent mode](https://developers.google.com/tag-platform/security/guides/consent), [Cloudflare Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [Thailand PDPC](https://www.pdpc.or.th/).
