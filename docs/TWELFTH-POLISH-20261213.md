# 명가 12차 작은 수정 · 2026-12-13

## 조사와 변경

| 수정 파일 | 원인 | 변경 |
|---|---|---|
| `dist/theme.css` | 화이트 헤더는 반투명 크림, 자식 nav는 다른 흰색이었다. | 화이트의 `.site-header`와 직접 자식 nav에 같은 `var(--bg)` 불투명 크림 배경을 적용했다. 블랙 선택자는 변경하지 않았다. |
| `dist/today-admin.mjs` | 체크리스트 상태 세 항목을 ` · `로 연결했다. | 체크리스트 카드에 `today-checklist-card`를 지정하고 항목 사이를 줄바꿈으로 연결했다. 기존 세 언어 명칭·완료 상태·링크는 유지했다. |
| `dist/admin-unified.css` | 공통 숫자 카드 설명의 nowrap/ellipsis가 우선 적용됐다. | 해당 체크리스트 카드의 설명만 pre-line/visible/clip으로 표시한다. 다른 카드의 제목·설명 말줄임 규칙은 유지했다. |

브라우저 계산값:

- 화이트 전: header `rgba(250,248,243,.96)`, nav `rgb(255,253,248)`.
- 화이트 후: header/nav 모두 `rgb(250,248,243)`.
- 블랙 전후 동일: header `rgba(8,8,8,.72)`, nav 투명.
- 체크리스트 설명은 KO/TH/EN 모두 세 항목을 개별 줄로 표시한다. 각 언어 clientHeight/scrollHeight **62/62px**, overflow visible, 말줄임 없음.
- 상태·데이터 저장·계산·예약·주문 로직 변경 없음. 로컬 화면은 저장 없이 조회했다.

## 전후 캡처

같은 로컬 브라우저 기본 폭에서 촬영했다. 헤더 캡처는 1200×180px의 동일 영역, 오늘 화면은 전체 페이지다.

| 화면 | 전 | 후 |
|---|---|---|
| 공개 화이트 헤더 | [수정 전](previews/twelfth/before-header-white.jpg) | [수정 후](previews/twelfth/after-header-white.jpg) |
| 관리자 오늘 화이트 | [수정 전](previews/twelfth/before-today-white.jpg) | [수정 후](previews/twelfth/after-today-white.jpg) |

[세 언어 표시·배경 측정값](previews/twelfth/layout-check.json)

## 확인 결과

- 공개 KO/TH/EN 8개 경로 × 화이트/블랙 = 48조합, 오늘 화이트/블랙 2조합: 총 **50조합 대비 기준 미달 0**. 사진·비활성 요소의 기존 검사 예외 범위는 11차와 같다.
- [요약](previews/twelfth/contrast-summary.json). 기존 대비 회귀 검사가 오래된 CSS 결과를 쓰지 않도록 `previews/eleventh/public-contrast.json`, `admin-contrast.json`의 오늘 결과와 `source-manifest.json`의 변경 파일 3개 해시를 이번 재측정으로 갱신했다. 다른 관리자 화면/직원 화면 기록은 변경하지 않았다.
- 기존 `test-eleventh-theme.mjs` **7/7 통과**, `node --check dist/today-admin.mjs`, `git diff --check` 통과. 이번 작은 표시 변경에 전체 주문·급여 회귀를 다시 실행하지 않았다.
- 요청대로 **로컬 커밋만**, push·배포 없음. 운영 사이트는 11차 배포 상태로 유지된다.

## 후속 요청에 따른 push·배포 완료

사장님의 후속 “모두 push하고 배포” 요청으로 12차 커밋 제한을 해제했다.

- 코드 커밋 `428a700` → `origin/main` push 완료.
- 관련 회귀 테스트 7/7 및 Worker 배포 사전 검사 통과.
- 기존 `m31-myengga` Worker 버전 `45483efe-45cb-4619-a726-09fb686c0712` 배포 완료.
- 운영 `theme.css`, `admin-unified.css`, `today-admin.mjs` 3개 모두 200, SHA-256이 로컬 코드와 일치. `/ko /th /en /admin` 모두 200.
- [운영 확인 결과](previews/twelfth/production-check.json). 운영 데이터와 설정값 변경 없음.
