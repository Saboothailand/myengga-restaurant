# 인보이스 · 부가세 영수증 문서 목록

기준 커밋 `b92b297`. 사용자 요청에 따라 기존 명가 관리자와 캐셔에 발행 문서의 게시판형 리스트를 추가했다. 커밋 전용이며 push·배포·운영 DB 변경·실제 문서 발행·실물 인쇄는 하지 않았다.

## 참고 및 화면

사용자가 언급한 invoice.m31.app의 직접 페이지 조회는 접근되지 않았다. 작업공간에 보존된 M31 Invoice 소스 `gmp-reference/mockups/m31-invoice-source/app/page.tsx`의 DocumentTable/ListView를 읽어 문서번호·고객·금액·상태·발행일의 목록 구조를 참고했다. 참고 소스나 타 서비스의 회사/고객/문서/계정·과금 설정을 수정하거나 가져오지 않았다. 새 화면은 명가의 기존 관리자 White/Black 스타일과 테넌트 데이터를 사용한다.

- 관리자: `/admin?section=documents` · 주문 관리 아래 인보이스·부가세 영수증 메뉴
- 캐셔: `/cashier#documents` · 같은 문서 목록 메뉴
- 기존 `receipt`(영수증), `invoice`(정식 Tax Invoice), `credit`(환불·취소 증빙)의 발행 스냅샷을 조회한다.
- 문서번호, 종류, 고객·Tax ID, 방콕 발행일시, 공급가액, VAT, 합계, 처리 상태, 문서 보기/인쇄·PDF를 리스트로 표시한다.
- 문서번호/주문번호/고객/Tax ID 검색, 시작·종료일, 종류·상태 필터, 20개씩 페이지 이동, 현재 페이지 CSV 다운로드를 제공한다.
- 영수증과 Tax Invoice가 같은 매출일 수 있으므로 세 문서 종류의 건수·문서 금액 합계를 별도로 표시한다. 매출로 중복 합산하지 않는다. 기존 금액을 읽으며 VAT를 새로 계산하지 않는다.
- 한국어·영어·태국어, PC 표와 360px의 세로 목록을 지원한다.

## 읽기와 출력

`GET /api/admin/pos/fiscal?action=documents` 및 기존 캐셔 경로 `/api/pos/fiscal?action=documents`가 회사·사이트 범위로 검색/상태·날짜 필터·집계·페이지 분할한다. SQL은 바인딩하며 LIKE의 %, _, 역슬래시를 검색어 그대로 처리한다. 상태는 원본 영수증과 관련 Tax Invoice/credit으로부터 발행·Tax Invoice 발행됨·부분 환불·환불 완료·취소를 투영한다. 마감 Z 문서는 이 목록에 포함하지 않는다.

`GET ...?action=document&id=...`는 로그인한 관리자/캐셔/매니저에게 기존 문서의 사본 HTML을 제공한다. 목록·미리보기 GET에는 발행번호 증가, 문서 수정, 출력 이벤트, 고객용 접근 토큰 생성이 없다. POS 발행 사용이 꺼져 있어도 기존 문서는 조회할 수 있다. 일반 주문 계정과 비로그인 사용자는 접근할 수 없다.

사용자가 실제 인쇄/PDF 버튼을 누르면 기존 `copy` API와 사본 감사 이력을 재사용한다. 발행 문서의 최초 출력이나 새 발행으로 바꾸지 않는다. 기존 결제·정식 Tax Invoice 발행·환불·취소·번호/문서 불변성 및 세무 설정은 유지한다.

새 DB 테이블·마이그레이션·환경변수·라이브 데이터 이관은 없다.

## 검증

`MYEONGGA_TEST_ENGINE=web-v1 node --test test-fiscal-document-board.mjs test-fiscal.mjs test-fiscal-hotfix.mjs test-pos.mjs test-menu-numbering.mjs test-reservation-stores.mjs`

51개 통과. 새 목록 검사는 검색/필터, 금액 종류별 분리, 페이지 분할, 다른 회사 격리, 과거 문서 재조회, 출력 이벤트/접근값/번호 무변경, POS 사용 해제 상태, 부분 환불/취소 투영, 일반 주문 계정·비로그인 차단을 확인한다. 최초 실행의 누락된 Web 엔진 fixture 오류는 프로젝트 테스트 실행기와 같은 `MYEONGGA_TEST_ENGINE=web-v1` 지정으로 해결했다. 제품 코드를 바꿔 검사를 우회하지 않았다.

`node test-support/fiscal-document-board-browser.mjs`

| 항목 | 결과 |
|---|---|
| ko/en/th × 360px/1400px | 6개 사례 통과, 가로 넘침·JavaScript 오류 없음 |
| 20개씩 페이지 분할 | 첫 쪽 20개, 다음 쪽 4개 |
| 종류 필터 | Tax Invoice 1개 표시 |
| CSV 다운로드 | 현재 쪽 파일명·고객 내용 확인 |
| 문서 사본 미리보기 | iframe 내용 확인, 이벤트·접근 토큰 증가 없음 |
| 캐셔 문서 메뉴 | 같은 목록 표시 |
| 배포 사전검사 | npm run deploy:check 통과, 실제 배포 없음 |

브라우저 자료는 격리 SQLite와 합성 문서만 사용했다. 실제 직원 로그인·운영 결제·문서 발행·실물 프린터 시험은 하지 않았다. 화면과 기록은 `docs/previews/fiscal-document-board-20261223/`에 보관한다.

## 수정 파일

- `server/fiscal-document-board.mjs`: 범위 제한된 문서 목록 조회
- `server/fiscal.mjs`: 읽기 전용 목록·미리보기 action 연결
- `dist/fiscal-board.mjs`, `dist/fiscal-board-copy.mjs`, `dist/fiscal-board.css`: 공통 목록 UI·번역·반응형 스타일
- `dist/fiscal-ui.mjs`: 문서함에서 출력할 때 사본 처리 유지
- `dist/admin.js`, `dist/admin.html`: 관리자 메뉴·화면·캐시 버전
- `dist/cashier.mjs`, `dist/cashier.html`: 캐셔 메뉴·화면·캐시 버전
- `test-fiscal-document-board.mjs`, `test-support/fiscal-document-board-browser.mjs`: 격리 API·브라우저 검사
- `docs/FISCAL-DOCUMENT-BOARD-20261223.md`, `docs/previews/fiscal-document-board-20261223/*`: 구현·검증 기록
- `CODEX_HANDOFF.md`: 로컬 구현 상태 추가
