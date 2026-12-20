# 메뉴북 표지 순서 수정 · 2026-12-20

사용자 스크린샷 지시에 따라 기존 검정·금색 QR 표지를 1쪽, 숯불 사진 소개를 2쪽으로 교환한다. 사이트와 PDF의 순서를 함께 맞추고 나머지 페이지와 가격·사진·문구는 유지한다.

- `scripts/publish-menu-front-cover.mjs`: 검토/직전 게시 PDF의 쪽 순서를 2,1,3…26으로 복사한다. PDF 26쪽 각각의 내용 스트림·삽입 이미지를 직전 게시본과 비교해 모두 보존됨을 확인했다. 원본 PDF는 보존한다. 재실행 시에도 검정 표지가 먼저 나온다.
- `dist/menu-book-config.json`, `dist/menu-book-release.json`: 이미지·3언어 목차·순번·QR 위치·추가 페이지 위치를 같은 순서로 갱신한다. 온라인 마지막 예약 양식은 27쪽으로 유지한다.
- `dist/downloads/Myeongga_Menu_15Pages.pdf`: 메뉴 26쪽/22,967,847 bytes. SHA-256 `548ad2e50b2e17b64f030bda0ba438db4ca45dd8a7cf15cdc1a6250dbb9d7729`. 다운로드 파일명은 기존 `Myeongga_Menu_26Pages.pdf` 유지.
- 새 전달용 사본: `output/pdf/명가_메뉴북_표지순서수정_26쪽.pdf`. 직전 검토용 PDF를 덮어쓰지 않았다.
- 기존 관련 보존·PDF·공개 제한·도메인 검사 **31개 통과**. Worker dry-run/구문/공백 검사 통과. 다른 업무 기능은 바꾸지 않아 전체 주문·급여 회귀 검사는 반복하지 않았다.
- PDF 앞 2쪽을 Poppler로 새로 렌더하고 표지·숯불 장면·문자·QR을 시각 확인했다.
- 로컬 KO/TH/EN × PC/모바일 **6조합**에서 첫 2쪽·넘김·확대·예약 양식·가로 넘침 없음 확인. 모바일 한국어 PDF 다운로드 SHA-256 일치. 실제 예약 제출 없음. [UI 기록](previews/menu-cover-order-20261220/local-ui.json).

운영 배포와 읽기 검증 결과는 완료 후 아래에 기록한다.

## 운영 반영

- 코드 `b5f1059` push·배포 완료. 기존 Worker 버전 `ae1690a0-2783-4e72-a5ec-f1dc033a388c`.
- 운영 API 순서는 **1 표지 / 2 숯불 위에 담은 명가의 정성**이다. KO/TH/EN 초기 화면 200과 첫 표지 일치를 확인했다.
- 운영 27개 이미지와 PDF의 SHA-256 모두 로컬 게시본과 일치한다. [자산 검증](previews/menu-cover-order-20261220/production-assets.json).
- [운영 브라우저 기록](previews/menu-cover-order-20261220/production-ui.json). PC/모바일 세 언어 6조합에서 첫 두 페이지·넘김·확대·마지막 예약 양식 확인을 완료했다. 모바일 한국어 PDF 다운로드도 게시 해시와 일치했다. 예약 제출 없음.
- 메인 히어로·메뉴 가격·다른 페이지 내용·관리자/직원/프린터·업무 자료는 변경하지 않았다. 보호된 영수증 보고서와 samples는 그대로다.
