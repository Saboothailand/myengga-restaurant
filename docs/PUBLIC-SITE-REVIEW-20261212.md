# 공개 사이트 수정 결과 · 2026-12-12

> 후속 상태: 사장님의 추가 승인으로 2026-12-12 운영 배포를 완료했습니다. 아래 미배포 표기는 배포 전 검토 당시의 기록입니다. [배포·운영 확인 결과](DEPLOYMENT-PUBLIC-ADMIN-20261212.md)를 참조하세요.

상태: 로컬 수정 및 검증. **push·배포하지 않았으며 운영 사이트에는 아직 이번 수정이 반영되지 않았습니다.** 관리자 결과는 [관리자 보고서](ADMIN-REVIEW-20261212.md)를 참조하세요. 구현 커밋: `abe807a9b26648b8b3d889f2aae078611f7b1169`. 보고서는 별도 후속 문서 커밋으로 기록합니다.

## 항목별 결과

각 항목의 관련 파일·함수·데이터를 조사해 채팅에 먼저 보고한 다음 수정했습니다. 기존 검은 바탕, `/ko /th /en`, 예약창, 메뉴북·가격·메뉴 분류를 유지했습니다.

| 항목 | 관련 파일 / 함수 / 데이터 | 결과 | 한국어·태국어·영어 |
|---|---|---|---|
| A1 | `dist/business-hours.mjs`, `business-hours-ui.js`, `business-hours-admin.mjs`, `site.json`, `index.html`, `server/seo.mjs`, `worker.mjs`, `validation.mjs` / `site.settings.businessHours` | 홈 방문 안내·contact·공통 푸터에 영업시간/휴무일. 같은 데이터로 Restaurant JSON-LD 생성. 요일별 영업·휴식·마지막 주문·특정 날짜 휴무 편집과 저장 검증 | 모두 반영 |
| A2 | `dist/booking.js`의 `refreshTimes`, `bookingSlots`, 홈·메뉴·활동·개인정보 예약창 / `GET /api/booking-config` | 00·30분만 선택. 영업·휴식·마지막 주문·요일/날짜 휴무·방콕 기준 과거 시간 제외. **예약 저장·메일 전송 로직은 유지** | 모두 반영 |
| A3 | `server/data/photo-provenance.json`, 인증된 `GET /api/admin/photo-provenance`, `admin.js`, `photo-credits.json`, `app.js`, `public-labels.mjs` | 기존 자료 23건은 관리자 전용으로 보존. 공개에는 외부 사진 출처 11건만 유지. 생성 이미지·작업 메모·제품 참고 링크는 공개에서 제거. 공개 설명과 출처 제목/라이선스 번역 | 모두 반영 |
| A4 | 위 출처 자료, `photo-replacements.js`, `site.settings.photoReplacements`, 관리자 기존 업로드 API, `seo.mjs` | KOGL 4유형 6건의 링크 수정. 파일명별 교체 설정으로 매장·활동·음료 사진 교체 가능. 원본 복원 버튼 제공. 기존 외부 사진을 숨기거나 삭제하지 않음 | 관리 UI·출처 모두 반영 |
| B1 | `dist/menu-photo.mjs`의 `menuPhoto`, `menu.js`, `style.css`, `seo.mjs` | 화요 3종을 검은색 품목명+사진 준비 카드로 표시. 로고를 사진으로 취급하지 않으며 MenuItem의 image 생략. 실제 사진 업로드 시 다시 일반 사진 표시 | 모두 반영 |
| B2 | 같은 `menuPhoto` / 갈비김밥 | 김밥과 같은 `gimbap-v2.jpg`이면 사진 준비 카드. 메뉴 ID·가격·주문 데이터는 유지 | 모두 반영 |
| B3 | `menu.js`의 `renderMenu` | 사진 N 집계 제거, 전체 메뉴 수만 표시. 로컬 최신 메뉴 fixture에서 전체 111개 확인 | 모두 반영 |
| B4 | `menu-photo.mjs`의 `menuOffers`, `seo.mjs` | 갈비찜·삼계탕·맥주의 가격 옵션을 name/price/THB offers 배열로 생성. 화면 가격 그대로. 맥주 명칭은 기존 옵션 1/2 유지 | 모두 반영 |
| B5 | `menu.json`, 메뉴북 데이터 | 오징어숙회 구이 분류와 PREMIUM BEEF/등심 가격 차이 확인. **변경하지 않음** | 보고만 |
| C1 | `public-labels.mjs`, `locales.json`, `i18n.js`, `site.json`, `site-content.js`, `seo.mjs` | 한국어 메뉴/메뉴북 구분, 메뉴 H1과 브랜드 포함 title. 기존 운영 CMS 값도 공통 UI 라벨에서 적용 | 한국어 변경, 태·영 기존 구분 유지 |
| C2 | 같은 라벨/번역, `seo.mjs` | 한국어 활동·소식, 영어 News & Events. H1과 title 반영, `/magazine` 유지 | 한국어·영어 변경, 태국어 유지 |
| C3 | `locales.json`, `i18n.js`, `seo.mjs`의 `translateMarkup` | 메뉴북 보기 설정·맞춤·확대·QR·조작 안내를 **초기 서버 HTML부터** 해당 언어로 출력 | 모두 반영 |
| C4 | `privacy.html`, `privacy.js`, `seo.mjs`, `style.css` | 기본 접속 집계 문단을 방문 통계 항목 안으로 이동. 요청 언어의 article만 서버 출력. 다른 페이지와 같은 헤더·푸터·예약/쿠키 기능 사용 | 모두 반영 |
| C5 | `index.html`의 greeting 사진 figcaption | 음식 상차림에 잘못 붙은 한국문화원 강의 설명/링크 제거. 음식 사진 유지 | 공통 제거 |
| C6 | `site.hero`, `seo.mjs` 홈 첫 슬라이드, `site-content.js`의 `show` | 언어별 첫 이미지 설정은 없음. 공통 `hero[0]` 외관 사진이며 7초 자동 순환. 언어별 음식 사진 차이를 의도한 별도 설정은 확인되지 않음. **수정하지 않음** | 보고만 |
| D1 | `seo.mjs`의 `notFoundPage` | 공통 헤더/푸터, 홈·메뉴 버튼, 각 언어 404 안내. HTTP 404와 noindex 유지 | 모두 반영 |
| D2 | `favicon-default.ico`, `favicon-32.png`, `apple-touch-icon.png`, 각 HTML head, `seo.mjs`, `worker.mjs`, `site-content.js` | 기존 금색 名 아이콘으로 ICO/32px/180px 생성. `/favicon.ico`는 설정 아이콘으로 연결, 기본일 때 ICO 응답 | 공통 아이콘 |
| D3 | `style.css` | story 초기 opacity .78, 보이면 1. reduced-motion에서는 즉시 표시 | 공통 스타일 |
| E | `admin.html`, `admin.js`, 기존 `server/auth.mjs` | 관리자 ID 안내 삭제, 로그인 전 주문받기/캐시어 링크 숨김. 기존 일반화된 로그인 실패 문구 유지. 기존 IP/일자 키 기준 15분당 5회 제한 확인 | 모두 반영 |

## 외부 사진 사용 위치 및 교체 위치

파일은 모두 `dist/assets/` 아래에 있습니다. 모든 원본을 보존했습니다. 공통 교체 위치는 관리자 → 사이트 설정 → 이미지 출처·관리자 자료이며, 해당 파일을 펼쳐 기존 업로드 기능으로 대체한 뒤 변경 내용 저장을 누릅니다. 기존 매장/히어로/매거진 전용 편집도 유지됩니다.

| 사진 | 현재 사용/참조 위치 | 관련 데이터·파일 |
|---|---|---|
| `storefront-original.jpg` · Wongnai | 홈 첫 히어로·매장 연혁, 공유 이미지/Restaurant 구조화 정보 | `site.hero`, `site.fields`, `index.html`, `seo.mjs` |
| `interior-hall-original.jpg` · Wongnai | 홈 공간 안내·예약 좌석 미리보기, contact의 공통 예약창 | `site.fields`, `index.html`, `booking.js` |
| `interior-table-original.jpg` · TripAdvisor | 출처 목록에 남아 있음. 현재 활성 홈/메뉴/활동 데이터의 직접 사용은 확인되지 않음 | 관리자 원본 기록·공개 출처 목록 |
| `yoon-workshop-original.png` · 한국문화원 | 출처 목록에 남아 있음. 현재 greeting은 음식 사진으로 교체되어 직접 사용되지 않음 | 관리자 원본 기록·공개 출처 목록 |
| `portfolio-songpyeon-2026-original.jpg` · 한국문화원 | 활동·소식 2026 송편 기사 | `news.json`, 운영 `magazine` 문서 |
| `portfolio-korean-food-journey-2025-original.jpg` · 한국문화원 | 활동·소식 2025 한식 여정 기사 | 같은 위치 |
| `portfolio-local-kimchi-2025-original.png` · 한국문화원 | 활동·소식 2025 현지 재료 김치 기사 | 같은 위치 |
| `portfolio-pattaya-2022-original.jpg` · 한국문화원 | 활동·소식 2022 파타야 행사 | 같은 위치 |
| `portfolio-diplomats-kimjang-2021-original.jpg` · 한국문화원 | 활동·소식 2021 외교관 김장 | 같은 위치 |
| `portfolio-kimchi-2024-original.jpg` · PeopleTV | 활동·소식 2024 김치 강좌 | 같은 위치. 한국문화원 KOGL 자료와 구분 |
| `soju-brand-v2.jpg` · Wikimedia 참고 | 메뉴 음료·주류 소주 | `menu.json`, 공개 메뉴 카드 |
| `coca-cola-v2.jpg` / `sprite-v2.jpg` | 콜라/사이다 카드, 메뉴 사진 확대 | `menu.json`, `menu.js`/`app.js` 참고 맵. 제품 참고 링크는 관리자 원본 기록에만 보존 |

한국문화원 6건은 모두 [공공누리 제4유형 안내](https://www.kogl.or.kr/info/licenseType4.do)로 연결됩니다. 사진의 공개 유지/교체 결정은 이번 작업에서 내리지 않았습니다.

## [사장님 확인]

- 영업시간: **11:00–22:00 / 연중무휴는 자리표시값**입니다. 실제 요일별 시간·휴일을 확인해야 합니다.
- 브레이크타임·마지막 주문 시간은 임의로 정하지 않고 비워 두었습니다. 마지막 주문 미입력 시 마감 이전 30분 간격까지만 예약 시간에 나옵니다(기본값 마지막 선택 21:30).
- 위 외부 사진 가운데 내릴 사진/대체 사진 결정. 특히 한국문화원 6건은 출처 표기만으로 상업적 사용이 허용되는 것으로 처리하지 않았습니다.
- 29번 오징어숙회: 구이 → 회·별미 이동 여부.
- PREMIUM BEEF 200g 980 THB(정가 1,350)와 1번 등심 750 THB가 같은 품목인지.
- 별도 사진 필요: 화요 17·25·41도, 갈비김밥.
- 홈 첫 화면: 별도 언어별 이미지 설정 없음. 관찰 차이는 자동 순환 시점일 가능성이 있으나 실제 의도는 확인 필요.

## 검증과 남은 범위

- `npm test` 최종 전체 193개 통과(실패 0). 마지막 공개 SSR/공통 컨트롤 점검 15개도 통과.
- 로컬 API로 영업시간 저장 → 공개 설정·예약 설정 동일 값 확인 → 원래 로컬 설정 복원.
- 390px 브라우저: 메뉴 111개/사진 준비 카드 4개, 예약 분 00·30만 표시, 좌우 넘침 없음. 영어 개인정보 article 1개와 공통 헤더/푸터 확인.
- 3개 언어의 SSR·offers·hours·404·메뉴북 기본 UI·출처 비공개 분리를 자동 검사.
- 원본 엔진 해시 검증 및 배포 dry-run 성공. **dry-run은 배포가 아닙니다.**
- 미구현으로 넘긴 항목은 없습니다. 사장님 확인 항목·실제 사진 교체·운영 메일 실발송·배포는 의도적으로 수행하지 않았습니다. 물리 프린터 출력과 운영 예약 수신 성공을 이번 검증 결과로 주장하지 않습니다.

## 확인 주소

이번 변경은 로컬 `http://127.0.0.1:8147`에서 먼저 확인합니다. 아래 운영 주소는 향후 배포 후 확인용입니다.

| 화면 | 한국어 | 태국어 | 영어 |
|---|---|---|---|
| 홈 | https://myeong-ga.com/ko | https://myeong-ga.com/th | https://myeong-ga.com/en |
| 메뉴 | https://myeong-ga.com/ko/menu | https://myeong-ga.com/th/menu | https://myeong-ga.com/en/menu |
| 메뉴북 | https://myeong-ga.com/ko/menu-book | https://myeong-ga.com/th/menu-book | https://myeong-ga.com/en/menu-book |
| 활동·소식 | https://myeong-ga.com/ko/magazine | https://myeong-ga.com/th/magazine | https://myeong-ga.com/en/magazine |
| 위치·영업시간 | https://myeong-ga.com/ko/contact | https://myeong-ga.com/th/contact | https://myeong-ga.com/en/contact |
| 개인정보 | https://myeong-ga.com/ko/privacy | https://myeong-ga.com/th/privacy | https://myeong-ga.com/en/privacy |
| 404 | https://myeong-ga.com/ko/zzz | https://myeong-ga.com/th/zzz | https://myeong-ga.com/en/zzz |

관리자 로그인: https://myeong-ga.com/admin / 기본 아이콘: https://myeong-ga.com/favicon.ico
