# 명가 6차 · 공통 주문 요청 버튼

2026-12-12 · Asia/Bangkok. **커밋만 진행하며 push·운영 배포하지 않는다.**

## 1. 사전 조사 및 저장 구조

변경 전에 관련 파일·함수·API·데이터와 변경 계획을 채팅으로 보고했다.

- `dist/menu-requests.mjs`: 기존 4개 언어 요청 preset. 기존 메뉴별 `requestOptions` 저장 자료는 보존했다. 안 맵게·덜 맵게·파 빼기·소스·육수 따로는 기존 preset 번역을 재사용한다.
- `server/pos-catalog.mjs`: catalog(), orderLineRequests(), linesFromCatalog(). 주문용 카탈로그와 메뉴 요청 ID 검증, 선택한 요청 이름 snapshot 생성.
- `dist/order.mjs`: 주문받기와 QR 손님 주문은 같은 quantity()/draw()/submit() 코드. 각각 `/api/pos/*`, `/api/guest/*` 사용.
- `dist/cashier.mjs` → `dist/pos-admin.mjs`: 공통 주문 목록·상세. 배달 입력은 `dist/delivery-admin.mjs`.
- `server/pos-api.mjs`, `server/delivery.mjs`: 매장·QR·배달 기존 주문 JSON 저장과 역할/승인/중복 검증. `server/web-commerce.mjs`가 기존 공통 주문/바구니 엔진에 연결한다.
- `server/pos-service.mjs`: queueKitchen(), kitchenOrder(). `dist/kitchen-ticket.mjs`: 80mm 출력 HTML. `dist/kitchen.mjs`, `dist/table-service.mjs`: 주방 전용/관리자 주방 목록.

### 추가 데이터 · 새 SQL 마이그레이션 없음

- 기존 `pos_records`, kind=`policy`, id=`request-buttons`: `{buttons:[{id,group,ko,th,en,my,hidden}]}`. 배열 순서가 버튼 순서다. 기존 회사·사이트 범위와 버전·감사·백업 기능을 사용한다.
- 메뉴 줄: 기존 `requestOptions`와 `note` 재사용, `allergy` 문자열 추가.
- 주문/바구니/티켓: `orderNote`, `orderAllergy` 추가. 입력의 `allergyRequested`/`orderAllergyRequested`는 빈 입력 검증용이다.
- 변경 전 주문의 가격·이름·요청 snapshot을 다시 쓰지 않는다. 주문 생성/추가의 재시도 해시에는 새 전체 메모/알레르기도 포함해 내용이 다른 재시도를 차단한다.
- 새 컬럼·테이블·외부 서비스 없음. 공통 엔진 vendor 원본 변경 없음.

## 2. 구현 파일과 동작

| 파일 | 내용 |
| --- | --- |
| `dist/request-buttons.mjs` | 기본 16개 공통 버튼, 4개 언어, 빠른 알레르기 8종, 그룹·메모·안내 문구, 길이/빈 입력 검증, 경고 판별 |
| `server/request-buttons.mjs` | 설정 읽기/저장/동시 수정 검증, 서버 입력 검증. 알레르기 특수 버튼은 하나만 허용 |
| `server/worker.mjs` | 관리자 전용 GET/POST `/api/admin/request-buttons` |
| `dist/request-button-admin.mjs`, `dist/admin.js` | 관리자 → 차림표·가격 → 요청 버튼 관리. 추가·4개 언어 이름·위/아래 순서·숨김. 항목별 접기/펼치기. 메뉴마다 별도 요청을 설정하는 이전 편집 UI는 제거하되 저장 자료는 보존 |
| `dist/admin-translations.mjs` | 새 관리자 안내·버튼·확인·성공 문구 KO/EN/TH |
| `dist/request-controls.mjs`, `dist/request-controls.css` | 모든 입력 화면이 쓰는 버튼형 체크 선택, 알레르기 필수 입력·빠른 선택·직접 입력, 메뉴/전체 메모 100자, 손님 QR 안내 4개 언어 |
| `dist/order.mjs` | 주문받기/QR 메뉴별 요청과 전체 메모·알레르기. 바구니 복원과 서버 검증에 연결 |
| `dist/delivery-admin.mjs` | 같은 공통 입력 사용. 배달 전체 메모·알레르기와 메뉴별 요청 전달 |
| `dist/pos-admin.mjs` | 캐시어 공통 목록 빨간 띠, 상세 공통 요청 입력. 수량·요청 수정은 기존 비밀번호 승인·사유 절차 사용 |
| `server/pos-catalog.mjs`, `dist/menu-requests.mjs` | 모든 메뉴에 동일한 활성 요청 목록. 관리 상한 64개, 가격 상품을 만들지 않음. 기존 메뉴별 설정이 새 공통 목록을 덮어쓰지 않음 |
| `server/pos-api.mjs`, `server/delivery.mjs`, `server/web-commerce.mjs` | 기존 저장/추가/승인·정정 흐름에 표시 정보만 연결. 메뉴 가격·결제 금액·인쇄 시점 정책 유지 |
| `server/pos-service.mjs`, `dist/kitchen-print-state.mjs` | 티켓 생성 시 전체 요청 snapshot. 수량이 그대로인 요청 정정은 `requestOnly` 표시로 전달해 추가 음식 수량으로 처리하지 않음. 전체 요청만 바뀌면 정정 티켓에 안내만 표시 |
| `dist/kitchen-ticket.mjs` | 메뉴 아래 → 요청. 맨 위 검정/흰색 알레르기 경고와 메뉴 옆 ⚠. 메모는 HTML 이스케이프 후 입력 그대로 출력. 기존 4개 언어 동시 출력 기본값 유지, 렌더러 languages 선택 지원 |
| `dist/kitchen.mjs`, `dist/table-service.mjs` | 알레르기 주방 주문 경고 띠·전체 메모·메뉴별 알레르기 표시 |
| `dist/admin.css`, `dist/order.css`, `dist/kitchen.css` | 공통 요청 스타일 연결 |

기본 목록은 지시한 맛 4개, 빼기 5개, 따로 3개, 기타 3개, 알레르기 1개다. 5차의 개별 아이 동반 버튼 대신 이번 결정인 ‘아이용(덜 맵게·작게)’을 공통 기본값으로 사용한다. 기존 5차 주문 snapshot은 유지한다.

메뉴별/전체 알레르기는 입력 시 별도로 선택한다. 알레르기 선택 상태에서 내용이 없으면 UI와 서버 모두 거절한다. 전체 알레르기는 추가 주문에도 보존된다. 번역 서비스나 성분 확인 절차는 추가하지 않았다.

## 3. 테스트

- `npm test`: 전체 **231개 통과, 실패 0**.
- 전체 검사 뒤 관리자 접기/번역·공통 preset 재사용·빈 전체 알레르기 임시 저장 처리 보완 후 관련 9개 통과. 최종 요청 전용 4개 재검사 통과.
- `test-sixth-requests.mjs`: 공통 정책 이름·순서·숨김·추가/개정 충돌, 과거 주문 보존, 메뉴별/전체 빈 알레르기·잘못된 자료형·101자 차단, 바구니 복원, 요청 선택 후 가격 불변, 캐시어 정정과 전체 요청만 변경, 티켓 snapshot, QR·배달 요청 전달, 재시도 중복 내용 검증, 80mm 흑백 CSS·언어·원문 이스케이프.
- `test-family-requests.mjs`: 주문 카탈로그 검증을 이번 공통 버튼 결정에 맞게 갱신. 예전 helper·자료 호환 테스트 유지.
- 기존 QR/주방 관련 24개, SEO/내부 통계 13개 통과.
- 구문 검사 및 `npm run deploy:check` 통과. 이 명령은 dry-run이며 운영 배포하지 않는다.
- `git diff --check` 통과.

### 실제 브라우저 · 운영과 분리

1. localhost:8147: 공통 입력 컴포넌트에서 빈 알레르기 차단, 땅콩 빠른 선택, 안 맵게 선택, 미얀마어 표시. 관리자 요청 관리 한국어/영어 화면 확인. 저장하지 않고 닫음.
2. localhost:8159: 메모리 SQLite fixture + 실제 Worker/실제 QR 화면. 알레르기 빈 채 담기 차단 → 땅콩·안 맵게 담기 → 전체 우유 알레르기·‘아이 먼저 주세요’ 메모 → 주문 접수 성공, **750฿ 그대로**. 같은 fixture의 캐시어 공통 주문 목록/상세와 관리자 주방 목록에서 경고 띠·요청 입력 확인.
3. 격리 서버 종료로 fixture 데이터 폐기. 운영 DB/직원/주문/메일/프린터 테스트 없음. 임시 검토 HTML은 dist에서 제거했다.

## 4. 80mm 미리보기 이미지

실제 출력 HTML을 브라우저에서 렌더링한 4개 언어 비교 이미지다.

![일반 요청 · KO TH EN MY](previews/sixth-requests/normal-four-languages.jpg)

![알레르기 반전 경고 · KO TH EN MY](previews/sixth-requests/allergy-four-languages.jpg)

**실물 80mm 흑백 프린터 출력은 미검증**이다. 미리보기의 80mm 폭·반전 경고·4개 언어 글꼴을 확인했으며 실제 용지의 농도·드라이버 배경 인쇄 여부·잘림 검수로 간주하지 않는다. CSS에는 print-color-adjust:exact를 적용했다.

## 5. 추가 요청: 내부 방문 통계와 검색 노출

- 내부 통계는 기존 `server/traffic.mjs: recordPageRequest()` → `daily_page_requests` → `/api/admin/traffic` → `dist/admin.js: stats()`에서 이미 수집한다. Google Analytics 연결 여부와 별개다.
- 기본 집계는 성공한 공개 HTML GET의 날짜·페이지별 횟수다. 오늘/7일/30일, CSV와 인쇄를 지원한다. 새로고침·검색봇이 포함되므로 **고유 방문자 수가 아니다**. IP·방문자 ID·쿠키를 기본 집계에 저장하지 않는다. 국가·기기 상세 집계는 기존 통계 동의를 받은 `daily_visits`를 따로 표시한다. 두 수치를 더하지 않는다.
- 관리자 화면에 ‘내부 방문 통계’, ‘Google Analytics와 별도로 명가 서버에서 직접 집계합니다.’ 안내를 KO/EN/TH로 추가했다. 중복 수집기를 만들지 않았다.
- SEO 조사 위치: `server/seo.mjs: localizedPage(), sitemap()`, `server/worker.mjs` robots.txt 경로. 서버 HTML 제목/설명, 공식 도메인 canonical, KO/TH/EN hreflang, Restaurant·주소·전화·영업시간 JSON-LD, 사이트맵이 이미 있다. 관련 SEO·통계 테스트 13개 통과. 기존 구성을 유지했다.
- Search Console 인증 코드가 등록되면 기존 코드가 인증 meta를 출력한다. 실제 Search Console 소유권·색인 여부·검색 순위는 이번 로컬 코드 검사로 확인한 것이 아니며, 관리 서비스 계정에 들어가거나 인증 값을 임의로 등록하지 않았다.

## 6. 확인 위치

- 관리자: `/admin?section=menu` → 요청 버튼 관리
- 주문받기: `/order` → 메뉴 → 요청 → 바구니 전체 요청
- 캐시어: `/cashier` → 주문 상세 → 수량·요청 수정(기존 승인)
- QR: 발급한 `/table-order#…` → 메뉴 요청·바구니 전체 요청
- 배달: 캐시어/관리자 → 배달 주문 → 배달 주문 입력
- 주방: `/kitchen`, 관리자 → 주방 주문
- 내부 방문 통계: `/admin?section=stats`
- 검색용 공개 주소: `/sitemap.xml`, `/robots.txt`, `/ko`, `/th`, `/en`, 각 언어 `/menu`·`/contact`

커밋 해시는 최종 채팅에 보고한다. push·배포하지 않는다.
