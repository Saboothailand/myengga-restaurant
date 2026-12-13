# 명가 13차 운영 화면 수정 결과 · 2026-12-13

## 범위

기존 테이블·레코드 종류·금액 계산·주문 및 인쇄 시점은 유지했다. 신규 DB 테이블/컬럼/마이그레이션은 없다. 운영 TEST 주문·공급처·고객·재고·레시피에는 접근하여 수정하거나 정리하지 않았다. 브라우저 검증은 `http://localhost:8147`의 **QA13 샘플**로 수행했다. 이번 작업은 **커밋만** 하며 push·배포하지 않는다.

## 1. 주방 레시피 상세

조사: `dist/recipes.mjs detailMenu()/stepList()`가 `recipeDate`, `tastingView`, `timingText`에 선택 언어를 전달하지 않았고, 확정/편집/인쇄 문구가 한국어로 고정돼 있었다. 날짜/평가 공통 번역은 이미 `recipe-reading.mjs`, `recipe-languages.mjs`에 있었다.

수정 파일:

- `dist/recipes.mjs`: 선택 언어를 날짜·평가·시간에 전달. 확정일/확정 레시피/본문/인쇄/편집 문구를 기존 4개 언어 번역에 연결. 편집 링크는 서버의 `canManageRecipes === true`일 때만 표시.
- `dist/recipe-languages.mjs`: 확정일, 글쓰기·버전 관리, 인쇄·PDF의 KO/TH/EN/MY 번역 추가.
- `dist/recipe-reading.mjs`: 태국 시간대 유지. 일부 브라우저의 미얀마어 Intl 미지원 시 영어 날짜로 돌아가는 문제를 피하도록 미얀마 숫자의 날짜·시각을 사용.
- `dist/recipes.css`: 목록으로/편집/인쇄에 공통 44px 버튼 스타일, 여백과 키보드 포커스 적용.
- `server/recipes.mjs`: **기존 관리자 인증 성공 이후에만** 읽기 응답에 관리 가능 표시를 추가. 저장 데이터에는 넣지 않음.

날짜 형식:

| 선택 언어 | 표시 |
|---|---|
| KO | 한국어 날짜·방콕 시간 |
| TH | `th-TH` 기본 **불기 연도** 사용. 서기 2026 → 불기 2569 |
| EN | 영국식 날짜·방콕 시간 |
| MY | 서기 날짜 `၂၀၂၆-၁၂-၁၃ ၁၃:၀၃:၅၁`처럼 미얀마 숫자, 방콕 시간 안내 |

미번역 재료의 `[ยังไม่มีคำแปล]` 및 다른 언어의 누락 표시는 유지한다. 자유 입력 평가 메모나 레시피 본문을 자동 번역하지 않는다.

**권한 현황:** 현재 `/api/recipes` 자체가 사이트 관리자 세션을 요구한다. 주방 전용 계정에 새 레시피 열람 권한을 부여하지 않았다. 관리 권한 표시가 없거나 false인 읽기 응답에서는 편집 링크가 숨겨지는 것을 격리 UI 테스트로 확인했고, 실제 관리자 로컬 화면에서는 링크를 표시했다. `/api/admin/recipes/*`의 서버 인증도 그대로 유지한다.

## 2. 발주서

조사: `dist/operations-admin.mjs itemSettings()/purchase()/purchaseText()/draw()`의 발주 수량은 원래부터 **구매 팩 수**였다. `server/stock-api.mjs`의 발주 입고도 `packQuantity = line.quantity`로 같은 의미를 사용한다. 영어 이름 우선 대체와 고정 끝인사, 접힌 details 때문에 사용자가 단위를 잘못 이해할 수 있었다.

수정 파일:

- `dist/operations-admin.mjs`: 기본 발주 수량 옆에 구매 팩 크기 표시, 최소 재고에 기본 단위 표시. 새 발주서는 선택한 공급처 재료·부족 재료·이미 선택한 품목부터 표시하고 전체 재료 보기 버튼 제공. 입력 중 선택한 수량은 필터 전환에도 유지.
- `dist/purchase-copy.mjs`: Thai 발주 복사/인쇄 문구를 함께 생성. 예: `1 แพ็ก (1,000 g)`. 태국어 이름이 없으면 **한국어 이름 + `(ต้องระบุชื่อภาษาไทย)`**, 영어 이름은 대신 쓰지 않음.
- 발주 화면과 각 초안에 태국어 이름 누락 개수 경고. 초안 목록은 펼쳐서 위쪽에 표시하며 공급처/품목 수/날짜/상태/작업 버튼을 분리.
- 부족 재료 초안 생성 후 `발주 초안 1건을 만들었습니다(공급처: QA13 공급처).`처럼 결과 표시. 공급처 미지정 재료가 있으면 별도 개수 안내.
- `dist/admin.js`, `server/validation.mjs`, `server/stock-api.mjs`: 기존 사이트 설정 JSON에 **선택 설정값** `purchaseContactName`, `purchasePoliteness`만 추가하고 검증. 재고 GET은 발주에 필요한 이름·존칭만 전달한다.
- `dist/thirteenth-copy.mjs`, `dist/admin-translations.mjs`: 추가 관리자 문구 KO/EN/TH 및 동적 숫자·팩 크기 문구의 언어 전환 지원. 공급처 고유 이름은 번역하지 않음.

설정 기본값 `[사장님 확인]`:

- 발주 담당자 이름: **공란**. 이름이 있을 때만 복사 문구에 출력.
- 끝인사 존칭: **ครับ**. 설정에서 **ค่ะ** 선택 가능.
- 기존 수량 값은 **자동 변환하지 않았다**. 예전에 1000을 입력했다면 계속 1000팩이다. 1팩=1000g 재료를 1000g 발주하려면 발주 수량은 **1**로 확인/수정해야 한다. 운영 TEST 설정은 손대지 않았다.

실제 로컬 UI: 우선 재료 2개 → QA13 공급처 선택 시 2개 → 전체 재료 보기 138개. 복사 버튼의 실제 클립보드 내용을 보관하고 검증 후 원래 클립보드 상태를 복원했다. LINE 전송은 하지 않았다.

## 3. 고객 기록

조사: `server/customers.mjs normalizePhone()`가 `00`을 먼저 국제 접두어로 제거해 `0000000000`을 `+00000000`으로 만들었다. `dist/eighth-admin.mjs addCustomer()`는 동의/이름/전화 오류를 한 문구로 처리하고 표 아래 빈 상태를 중복 생성했다. 공통 context는 이전 오류를 제거하지 않았다.

수정 파일:

- `dist/customer-phone.mjs`, `server/customers.mjs`: 태국 0 시작 10자리와 유효한 국내 9자리 형식을 먼저 판별. 기존 국제형 식별 기준은 유지하고 화면에서는 태국 국내번호로 표시한다. 동의 누락 서버 오류도 원인을 명시.
- `dist/eighth-admin.mjs`: 동의 바로 옆 오류와 `aria-invalid`/`aria-describedby`, 이름·전화 입력 오류 제공. 성공/동의 체크 시 오류 제거. 빈 표 아래 중복 문구 제거. 전화 검색은 국내 표시값도 포함.
- `dist/pos-admin.mjs`: 공통 관리자 작업 시작/저장 요청 전에 이전 오류를 정리하고, 새 API 성공 안내는 유지. 전용 오류 표시만 제거하며 다른 필드 안내를 지우지 않음.
- `dist/admin-unified.css`: 검색칸 320px(좁은 화면에서는 최대 100%), 동의 라벨을 폼 전체 줄로 표시, 저장은 아래 오른쪽에 별도 배치.

번호 규칙:

| 입력 | 내부 저장·조회 기준 | 목록 표시 |
|---|---|---|
| `0812345678`, `081-234-5678`, `+66 81 234 5678`, `0066812345678` | `+66812345678` | `0812345678` |
| `0000000000` (시험값) | `+66000000000` | `0000000000` |

저장과 표시는 같은 번호이며 기존 국제형 고객 키를 유지한다. 형식 정규화이며 실제 가입/통화 가능 여부 확인은 아니다. **이미 손상돼 저장된 `+00000000`은 원래 번호를 추측해 재작성하지 않았다.** 운영 TEST 자료는 기존 그대로다.

로컬 브라우저에서 동의 오류 → 동의 체크 → 샘플 저장 → 오류 없음/10자리 번호 표시를 확인했다. 검색 결과가 없을 때 “자료가 없습니다” 한 번만 표시, 검색칸 실제 폭 320px 확인.

## 4. 배달 주문 목록

조사: `dist/delivery-admin.mjs openDelivery()`가 채널 strong 안에 알레르기 문구를 합쳤다. `.delivery-board-dialog>div`의 grid 배치가 닫기 버튼을 가로로 늘렸다.

- `dist/delivery-admin.mjs`: 채널 배지와 알레르기 배지를 별도 요소로 출력. 기존 알레르기 언어 변환 함수를 그대로 사용.
- `dist/admin-unified.css`: 두 배지를 세로로 배치, 긴 글자를 줄바꿈. 닫기 버튼은 시작점 정렬·자동 폭으로 복구.
- 로컬 QA13 주문: 채널 배지와 알레르기 배지 사이 8px, 둘 다 `white-space:normal`. 모달 폭850px에서 닫기 버튼 폭54.23px. 주문 상태·가격·저장·인쇄 시점 변경 없음.

## 캡처

모두 운영 화면이 아닌 **localhost QA13 샘플**이다. 레시피는 운영 등심을 수정하지 않기 위해 별도 `QA13 등심` 확정 샘플을 만들었다.

| 대상 | 캡처·근거 |
|---|---|
| 주방 레시피 태국어 | [태국어 상세](previews/thirteenth/recipes-th.jpg) |
| 주방 레시피 미얀마어 | [미얀마어 상세](previews/thirteenth/recipes-my.jpg) |
| 펼친 발주 초안 카드 | [초안 카드](previews/thirteenth/purchase-drafts.jpg) |
| Thai 복사 문구 | [복사 문구 캡처](previews/thirteenth/purchase-thai.jpg) · [실제 텍스트](previews/thirteenth/purchase-thai.txt) |
| 새 발주서 필터 | [발주 입력](previews/thirteenth/purchase-entry.jpg) · [2→138개 결과](previews/thirteenth/purchase-filter.json) |
| 고객 동의 오류 | [필드 옆 오류·저장 위치](previews/thirteenth/customer-consent-error.jpg) · [성공 후 결과](previews/thirteenth/customer-check.json) |
| 배달 목록 | [분리된 배지·닫기](previews/thirteenth/delivery-badges.jpg) · [치수](previews/thirteenth/delivery-check.json) |

Thai 복사 문구 캡처는 클립보드에서 읽은 **실제 복사 텍스트**를 읽기 전용 검토 페이지로 렌더한 것이다. 제품에 새 발주 미리보기 기능을 추가한 것은 아니다. 검토용 임시 HTML은 배포 원본 dist에서 제거했다.

## 검증

- 최종 코드 전체 회귀 **263/263 통과**. 날짜 fallback을 포함한 레시피/13차 집중 검사 **21/21**, 기존 대비 검사와 13차 검사 **12/12**도 통과.
- 새 `test-thirteenth-polish.mjs`: 4개 언어 레시피 UI/관리 링크 숨김, 불기·미얀마 숫자 날짜, 발주 팩 환산/Thai 누락/끝인사, 전화 정규화/고객 병합/기존 기록 보존/동의 거절, 공통 오류 초기화, 동적 언어 전환 검증.
- `test-third-admin-review.mjs`: 변경된 공통 DOM 오류 처리에 맞춰 기존 모의 document의 querySelectorAll 지원을 추가. 기존 QR 안내 검증을 유지.
- 관리자 11개 화면 × 화이트/블랙 **22조합** 및 주방 레시피 **4개 언어** 대비 미달 0([관리자](previews/thirteenth/admin-contrast.json), [레시피](previews/thirteenth/recipe-contrast.json)). 기존 사진·비활성 UI 예외는 유지. 기존 11차 회귀 측정/스타일 해시도 새 관리자 측정으로 갱신.
- Worker 배포 **사전 검사(dry-run)만** 통과. 실제 push·배포·운영 DB 변경·메일/LINE 발송·하드웨어 인쇄는 하지 않음.

## 후속 요청에 따른 운영 배포 완료

사장님의 후속 13차 push·배포 진행 요청으로 배포했다. 위 커밋 전용 기록은 최초 지시 당시의 상태다.

- 코드 커밋 **84cfecf** → `origin/main` push 완료.
- 기존 `m31-myengga` Worker 버전 **8c1156f0-4994-4def-b1ff-e35eb34a2f26**에 배포. 기존 D1/R2/도메인·비밀 설정 유지, 마이그레이션 없음.
- 배포 후 운영 파일 **14개 모두 HTTP200**, SHA-256이 커밋 원본과 일치([검증 기록](previews/thirteenth/production-check.json)).
- `/recipes`, `/admin`은 200. 비로그인 `/api/recipes`, `/api/admin/stock`, `/api/admin/customers`는 401로 차단.
- 배포 확인은 읽기 전용 GET으로 수행했다. 인증 후 실운영 화면 클릭 검사는 이 기록에서 완료로 주장하지 않는다.
- **TEST-0001 취소·데이터 정리·예약 폼 제출·실제 이메일 발송은 하지 않았다.** 취소는 사장님 직접 승인 단계로 남겼다.
