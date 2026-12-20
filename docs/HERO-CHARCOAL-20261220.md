# 사진 1 메인 히어로 적용 · 2026-12-20

요청한 숯불 장면을 홈페이지 첫 번째 히어로 사진으로 적용한다. 원격 main `b0ad020`을 기준으로 별도 작업 폴더에서 제작했으며, 검토 중인 메뉴북 7개 커밋은 이 릴리스에 포함하지 않는다. 기존 제목·설명·차림표 링크·예약 메뉴·후속 슬라이드는 유지한다.

## 변경

- `dist/assets/hero-charcoal-20261220-ai.webp`: 1086×1448, 134,470 bytes. 사진 1과 같은 장면의 글자 없는 원본 `1280b5d:design/menu-front-cover-20261220/hero-front-ai.jpg`를 WebP 품질 82로 변환했다. 새 사진 생성이나 음식·그릴 편집은 없다. AI 연출 사진이라는 파일명 구분을 유지한다.
- `dist/site.json`, `dist/index.html`: 첫 히어로의 기본 사진/레이아웃 변경. 매장 전경 원본과 본문 사진은 보존한다.
- `dist/style.css`, `dist/site-content.js`, `server/seo.mjs`: 숯불 장면의 크롭과 모바일 상단 문구 배치, 서버/클라이언트 렌더 일치.
- `server/public-hero.mjs`, `server/worker.mjs`: 운영 CMS에 저장된 기존 첫 사진이 정확히 `assets/storefront-original.jpg`인 경우 공개 화면에서만 새 사진으로 표시한다. 다른 사용자 지정 사진은 유지한다. 운영 D1 기록·개정 번호·알림 주소는 변경하지 않는다.

## 검증

- 로컬 주소 `http://127.0.0.1:8148/ko` 및 `/th`, `/en`.
- 390/1440px × KO/TH/EN × white/black 12조합: 사진 정상 로드, 1086px 원본 확인, 가로 넘침 없음. [측정](previews/hero-charcoal-20261220/layout-check.json).
- 360/768/1024/1600px 태국어: 이전·다음 슬라이드 이동 후 첫 사진 복귀, 차림표 링크와 가로 폭 확인. [측정](previews/hero-charcoal-20261220/action-check.json).
- 변경된 홈 6개 언어/테마 조합의 대비 측정값을 갱신했다. 측정 가능한 텍스트의 기준 미달 0. 블랙의 사진/그라데이션 영역은 기존 측정 도구가 예외로 분류하므로 실제 캡처도 확인했다. 관리자·직원·다른 공개 페이지의 기존 측정은 재실행하지 않았다.
- `npm test`: 338개 통과. 저장된 CMS의 예전 사진·사용자 지정 대체 사진·세 언어 SSR/공개 API 일치 포함.
- `npm run deploy:check`, `git diff --check` 통과.
- 실제 예약 제출, 운영 주문·급여·직원 데이터 쓰기는 하지 않았다.

로컬 실행: `npm run setup:local` → `npm run db:local` → `node scripts/wrangler.mjs dev --config wrangler.local.json --ip 127.0.0.1 --port 8148`. 로컬 config의 origin도 8148로 맞춘다.

## 운영 반영

- 사진 교체 커밋 `2c83d58`만 `origin/main`에 push하고 기존 `m31-myengga` Worker에 배포했다.
- 운영 Version ID: `d00620f6-2785-4944-b622-da11fa9bbb2c`.
- `/ko`, `/th`, `/en` 초기 HTML 모두 새 첫 히어로와 charcoal 레이아웃 확인. 이미지 200/134,470 bytes, 로컬 SHA-256과 일치. 후속 2개 배너의 저장값은 반영 전과 동일하다.
- [운영 응답·이미지 검증](previews/hero-charcoal-20261220/production-check.json), [운영 PC·모바일 브라우저 검증](previews/hero-charcoal-20261220/production-layout.json).
- 로컬 검토 브랜치에는 배포한 사진 교체를 병합했다. 기존 미공개 메뉴북 커밋과 검토 PDF를 보존했으며 해당 메뉴북 변경은 운영에 올리지 않았다.
