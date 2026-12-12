# 명가 2차 수정 결과 · 2026-12-12

> 후속 상태: 사장님의 추가 승인으로 2차 수정도 push·운영 배포 완료. 아래 커밋 전용 표기는 배포 전 검토 기록입니다.

범위: 1차 배포 후 남은 5개 항목. **커밋까지만 수행하며 push·배포하지 않음.** 관련 파일·데이터 위치를 먼저 채팅에 보고한 다음 수정했다.

| 항목 | 수정 파일 | 결과 |
|---|---|---|
| 1 홈·예약창 한국어 잔여 | `dist/locales.json`, `dist/i18n.js`, `dist/booking.js` | 3층 다목적 룸·룸 사진 1~4·2/3층 사진 alt·사진 4장 보기·시/분·3층 룸 설명을 태국어·영어로 추가. 예약창 임베드 로고 alt도 언어 적용. 언어 선택의 한국어 항목은 Thai/English 화면에서 ภาษาเกาหลี/Korean으로 표기. 한국어 사전 값은 기존 문구 그대로 유지. 서버 초기 HTML과 동적 JS가 같은 번역 사용 |
| 2 푸터 저작권 | `dist/public-labels.mjs` | 기존 공통/개인정보 CMS 저작권 키를 공유 함수에 연결. 방콕 Gregorian 현재 연도를 호출 시마다 계산. 한국어 `© 2026 명가. 모든 권리 보유.`, 태국어 `© 2026 มยองกา สงวนลิขสิทธิ์`, 영어 `© 2026 Myeongga. All rights reserved.`. 기존 CMS 값이 다시 내려와도 공통 라벨 적용 유지 |
| 3 테마 키 분리 | `dist/theme.js`, `index.html`, `menu.html`, `events.html`, `privacy.html`, `terms.html`, `admin.html`, `recipes-admin.html` | 공개는 명시적 `myengga-public-color-theme` 및 기본 black. 기존 공유 키의 white 값 이관 안 함. 관리자·레시피는 동일한 `myengga-admin-color-theme` 및 기본 white 유지. 메뉴북의 독립 키 유지. 주문/캐시어의 기존 설정은 이번 범위에서 변경하지 않음 |
| 4 레시피 원본 사이드바 | `dist/admin.html`, `dist/recipes-admin.html`, `dist/admin-translations.mjs` | 양쪽 원본 HTML을 동일한 한국어 `테이블 QR 세션`, `주방 주문`으로 통일. 공통 번역 사전으로 Thai/English 선택 대응 |
| 5 개인정보 title | `server/seo.mjs` | `/ko/privacy` title을 `개인정보 및 쿠키 정책 · 명가`로 변경. 태국어·영어의 기존 브랜드 포함 title 유지 |

## 확인 결과

- `/th`, `/en` 초기 서버 HTML의 화면 텍스트 및 전체 예약창 텍스트를 검사: **한글 잔여 0건**.
- 같은 HTML의 alt·aria-label·placeholder·title 속성을 검사: **한글 잔여 0건**.
- 실제 로컬 브라우저에서 각 언어 홈 → 예약창 → 3층 룸 선택. 동적 텍스트 및 페이지 전체 alt·aria-label에서 한글 잔여 **각각 0건**.
- Thai: `ห้องอเนกประสงค์ชั้น 3`, `ดูรูปห้องทั้ง 4 รูป`, `ชั่วโมง` / `นาที` 확인.
- English: `Third-floor multipurpose room`, `View 4 room photos`, `Hour` / `Minute` 확인.
- 푸터 Thai/English 실제 표시 확인. 한국어 기존 공간 문구 유지 자동 검사.
- 2031년을 넣는 함수 검사로 연도 하드코딩 아님을 확인. 현재 출력은 2026년.
- 공유 키에 white가 있어도 공개 기본 black. 관리자 storage 변경 이벤트가 공개 테마에 영향 없음. 관리자와 레시피는 같은 선택을 읽음. 메뉴북 독립 설정 회귀 통과.
- `node --test test-round2-localization.mjs test-seo.mjs test-menu-publication.mjs test-public-admin-review.mjs`: **22개 통과, 실패 0개**. 로그는 로컬 `output/round2-tests.log`.
- 실제 예약 접수·메일 발송·운영 콘텐츠 저장 시험은 하지 않음. 기존 구조·디자인·예약 저장/전송·가격 데이터 변경 없음.

이 보고서는 구현과 함께 커밋한다. 최종 커밋 해시는 완료 응답에서 제공한다. 운영은 이전 배포 상태이며 이번 변경의 push·배포는 수행하지 않는다.

## 2차 수정 운영 배포 확인

- 사용자 추가 승인: “모두 푸쉬하고 배포해줘”.
- 소스 커밋 `b60070a`를 기존 GitHub main에 push 완료.
- `npm run deploy:check` 성공 후 `npm run deploy` 성공.
- 기존 Worker `m31-myengga`, 버전 `fe3db785-0521-4f5d-831c-331acadb6eb3`.
- 기존 도메인·D1/R2·암호·세션 설정 유지. 운영 예약·직원·주문 시험 자료 입력 없음.
- 읽기 전용 운영 검사 12건 통과: th/en 홈의 텍스트·예약창 초기 HTML·alt·aria-label·placeholder·title에서 한글 0건, 3개 언어 개인정보 푸터, 한국어 개인정보 title, 관리자/레시피 원본 라벨·테마 키, 공통 번역/테마 파일 해시 확인.
- 배포된 `theme.js`, `booking.js`, `locales.json`, `i18n.js`, `public-labels.mjs`가 로컬 커밋 파일과 SHA-256 일치.
- 로컬 검증 기록: `output/round2-production-verification.json`.
- 이 배포 기록만 추가하는 후속 문서 커밋은 런타임 변경이 아니므로 Worker 재배포가 필요하지 않음.

## 언어 선택 이름 후속 정정 · 커밋 전용

사용자 요청에 따라 language-select의 옵션을 화면 언어와 무관하게 `한국어 / ไทย / English`로 고정했다. 2차 보고서의 ภาษาเกาหลี/Korean 옵션 표기는 이 정정으로 대체한다. 나머지 번역·저작권·테마·사이드바·title은 유지한다. 한글 잔여 검사에서는 이 고정 언어 선택 옵션만 의도된 예외로 구분한다. `dist/`의 일반 화면 파일은 원본이며 일부 엔진 출력만 빌드 생성물임을 README에 기록했다. 이 후속 정정은 커밋만 하며 push·배포하지 않는다.
