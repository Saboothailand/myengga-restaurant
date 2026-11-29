# 명가 메뉴·메뉴북 개정 결과

운영 주소: https://myengga.m31.app/ko

코드 커밋: c731b59

Worker 배포 버전: 8e57b2ed-a82c-459d-a106-3f42986c33d1

## 변경 파일과 diff 요약

- `dist/menu-descriptions.js`: 사용자가 제공한 설명 객체 그대로 추가. 102개 표시 음식 × ko/th/en. 설명 키는 실제 menu.json과 일치하며 콜라/사이다는 분리 키 사용.
- `dist/app.js`: menuDescription 우선순위를 새 데이터 → 기존 fallback으로 변경. koDescriptions 유지. 라이트박스가 같은 설명 함수를 사용하며 카테고리 중복 설명은 숨김.
- `dist/menu.js`: 카드/전체 가격표의 언어별 설명 연결. 외국어 목록에는 한국어 이름 유지. 콜라/사이다 설명은 전체 목록에서 연결. 카테고리 즉시 전환·뒤로가기·canonical 갱신, 최초 HTML 메뉴 데이터 재사용. 목록 WebP 사용, 관리자 신규 이미지에는 원본 fallback.
- `dist/menu.html`: 설명 데이터 → app.js → menu.js 순서 보장, 메뉴북/PDF 링크 추가.
- `dist/style.css`: 기존 카드 설명 색상·폰트·간격은 유지하고 2줄 제한만 추가. 확대창 화면 높이 제한/고정 정보 영역. 사진 왼쪽 매거진 배치, 자동 지도 스타일.
- `server/seo.mjs`: 언어/카테고리 HTML과 script 순서 보존, 요청한 3개 언어 meta description, 최초 HTML 설명 102카드, 공통 CMS 로드 병렬화, 매거진 본문/사진/메신저 ID 렌더링.
- `dist/book.js`, `dist/book.css`, `dist/book.html`: 검정·금색 A4 37쪽 책자. 페이지당 큰 사진 1장과 보조 사진 2장. 가격·사진은 공통 menu.json을 사용하며 PDF 생성 직전 최신 스냅샷을 다시 읽음.
- `dist/index.html`, `dist/site.json`: 홈 메뉴북 진입 버튼, 자체 호스팅 자동 위치 지도, 메신저 표시 영역 및 CMS 필드.
- `dist/admin.js`, `server/validation.mjs`, `server/worker.mjs`, `dist/site-content.js`: KakaoTalk/LINE ID 관리자 입력·검증·공개 반영. 미입력 시 숨김.
- `dist/admin.html`, `server/auth.mjs`, `wrangler.json`, `test-worker.mjs`: 사이트 전용 로그인 유지, M31 SSO 버튼·연결 제거, 구 로그인 주소를 /admin으로 안내.
- `dist/events.html`, `dist/menu.html`, `dist/index.html`, `partials/footer.html`: 공개 관리자 링크 및 주소 정보 출처 링크 제거.
- `dist/cookies.js`, `dist/privacy.html`: 지도 동의 화면 제거. 지도는 자체 호스팅 이미지이며 선택 통계와 GA 동의 기능은 유지.
- `dist/news.json`, `dist/news.js`: 원문을 확인한 활동 6개로 보강, 관련 음식 사진 왼쪽, 본문과 출처 링크 추가.
- `dist/assets/*.thumb.webp`: 목록용 사진. 메뉴에서 참조하는 사진 합계 53,743,429 → 4,240,648 bytes, 92.1% 절감. 원본은 확대창/PDF에 사용.
- `dist/assets/location-map.webp`: 확인된 매장 좌표의 OpenStreetMap 지도. 출처 표기 유지.
- `scripts/package-template.py`, `templates/restaurant-v1/**`: 같은 개선을 재사용 템플릿에 반영. 운영 회사 연결·실제 연락처·매거진·메뉴·비밀·검색 등록 키 제외.
- `README.md`, `CONTENT-NOTES.md`, `RELEASE-STATUS.md`, `SEO_SETUP_myengga.m31.app.md`: 현재 동작, 출처 및 배포 근거 기록.

`dist/menu.json`의 이름·가격·이미지·순서 변경 없음 (`git diff` 확인).

## 확인 결과

- /ko/menu, /th/menu, /en/menu 각각 102개 카드 설명이 제공 데이터의 해당 언어와 정확히 일치.
- 전체 목록은 101행. 외국어 설명 뒤 한국어 이름 유지. 콜라/사이다는 카드 2개/가격표 1행.
- 확대창에 같은 설명 전체 표시. 390×844 모바일에서 가격과 이전/다음 버튼이 화면 안에 표시됨.
- 카테고리 클릭 시 새 문서 요청 0, 추가 menu.json 요청 0. URL slug와 브라우저 뒤로가기 동작.
- 공통 menu.json 응답에 관리자 변경을 가정한 가격 987/사이다 사진을 주입해 메뉴북 반영 확인. 운영 데이터는 변경하지 않음.
- PDF 37쪽 생성/다운로드. A4 595.276×841.89pt. 페이지 2를 이미지로 렌더해 글자/가격/사진 배치 확인.
- 자동 지도, 지도 보기 버튼 없음, 공개 관리자·주소 출처 링크 없음, 쿠키 설정 열기 확인.
- 매거진 6개 사진 왼쪽/본문 보강 확인. 실제 행사 사진으로 오인되지 않도록 관련 음식 캡션 사용.
- Worker 검증 9개 통과, 브라우저 JavaScript 오류 없음.
- 운영 URL 200, 관리자 API 비로그인 401, 퇴역 SSO URL 303 /admin, 잘못된 slug 404, 4개 검색봇 메뉴 200.
- IndexNow 69 URL / HTTP 200 접수. 색인 완료를 뜻하지 않음.

근거는 gitignored `.local/revision-checks/`에 보관. 공개 배포와 실제 이메일/GA/Search Console 연결 완료를 구분함.

## Mac 로컬 실행

터미널에서 다음을 실행한 뒤 http://127.0.0.1:8147/ko/menu 또는 /ko/menu-book을 엽니다. 현재 8147 서버가 실행 중이면 다시 실행하지 않아도 됩니다.

```sh
cd /Users/kimhwan/.codex/.chatgpt-projects/g-p-6a69fe8161588191b8211fdc9ddef9ae/outputs/myeongga-design
WRANGLER_LOG_PATH=/private/tmp/myengga-local.log node ../../m31-line-bot/node_modules/wrangler/bin/wrangler.js dev --local --config wrangler.local.json --port 8147 --ip 127.0.0.1 --inspector-port 9237
```

## 남은 항목

- Git 원격 없음. 새 비공개 저장소 Saboothailand/myengga-restaurant 생성 요청은 자동 승인 검토에서 목적지 명시 승인 필요로 거절됨. 사용자 선택 대기. 커밋·Cloudflare 배포는 완료했으며 push는 하지 않음.
- PB 키트 안내문만 있고 실제 docs/codex-kits/pb-flipbook-page-turn-sound/ 폴더와 standalone 파일을 찾지 못함. 설치기/검증기/실제 음원 배포를 실행하지 않음. 재구현 금지 지시 준수. npm run build, tsc, OpenNext build 실행 안 함.
- Resend 인증 발신/매장 수신/키, GA4 측정 ID와 Google/Bing 본인 로그인은 기존 미완료 상태. 예약 메일을 실제 발송하지 않았고 연결됐다고 표시하지 않음.
