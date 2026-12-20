# 추가 메뉴북 6장 샘플 — 완료 보고

제작 전 조사: [MENU-ADDITIONS-RESEARCH-20261220.md](MENU-ADDITIONS-RESEARCH-20261220.md). 기준은 `b0ad020`이며 조사 보고를 작성하고 나서 사진·페이지를 제작했습니다. **push·배포하지 않습니다.** 운영 D1/R2 데이터·직원·주문·세무 문서·카운터·비밀 설정을 변경하지 않았습니다.

## 1. 구성과 기존 페이지 보존

기존 인쇄 15쪽 뒤에 아래 6쪽을 추가한 **21쪽 PDF**입니다. 온라인은 기존 예약 폼을 마지막에 유지하여 **22쪽**입니다. 원래 페이지의 상대 순서는 그대로이며, 새 삽입 위치는 확정 전 샘플 배치입니다. 기존 JPG 15장과 메뉴 데이터는 변경하지 않았습니다.

| 추가 | 온라인/PDF 위치 | 형태 | A4 미리보기 |
|---|---|---|---|
| 1 숯불 위에 담은 명가의 정성 | 16 | A형, 사진 약 64% | [페이지 1](../dist/assets/menu-book-additions/page-add-01.jpg) |
| 2 생갈비 | 17 | A형, 사진 약 60% | [페이지 2](../dist/assets/menu-book-additions/page-add-02.jpg) |
| 3 명가에서 즐기는 순서 | 18 | A형 변형, 위 사진 약 60% | [페이지 3](../dist/assets/menu-book-additions/page-add-03.jpg) |
| 4 점심특선 | 19 | 다크 B형, 사진 45% / 목록 55% | [페이지 4](../dist/assets/menu-book-additions/page-add-04.jpg) |
| 5 명가의 요리 | 20 | 다크 B형 | [페이지 5](../dist/assets/menu-book-additions/page-add-05.jpg) |
| 6 한국의 술 | 21 | 다크 B형 | [페이지 6](../dist/assets/menu-book-additions/page-add-06.jpg) |

[6장 모음](previews/menu-additions-20261220/additions-contact-sheet.jpg), [사진 모음](previews/menu-additions-20261220/photo-contact-sheet.jpg). 추가 6쪽만의 PDF와 3mm 재단 여유 PDF는 `design/menu-additions-20261220/sample-6-pages.pdf`, `sample-6-pages-bleed.pdf`에 있습니다. 전체 PDF는 기존 다운로드 파일에 반영했습니다. 전달용 이름으로 `output/pdf/Myeongga_Menu_21Pages_Sample.pdf`에도 저장했습니다.

기존 다운로드 URL·문서 ID 호환성을 유지하므로 내부 파일명에는 이전의 `15Pages`가 남지만 실제 합본은 21쪽입니다. 기존 15쪽의 본문 스트림·내장 이미지 스트림 비교와 저해상도 PDF 렌더 픽셀 비교가 모두 일치했습니다. 근거는 `design/menu-additions-20261220/base-page-fingerprints.json`, `preservation-verification.json`입니다. 기존 표지의 공식 사이트/메뉴 QR과 링크도 유지합니다.

## 2. 디자인·내용

기존 승인 출판본의 어두운 종이 그라데이션과 금색 `#EDC463`을 이어 사용했습니다. 목록은 크림색 대신 **다크 B형**입니다. 기존 한글 MenuMyeongjo, 영어/숫자 Times New Roman, 태국어 Noto Serif Thai를 우선했습니다. 새 페이지 제목 22~28pt, 목록 한글 13~14pt, 영어·태국어 목록 9pt, 목록 가격 18pt/생갈비 가격 20pt를 사용했습니다. 사진 위 로고와 안전 영역 12mm, 별도 인쇄본의 재단 여유 3mm를 확인했습니다.

한글·영어·태국어 이름/설명을 표시하고 별도 로마자 발음 줄은 넣지 않았습니다. 신규 원산지·등급·전통 연수·판매 수량 주장은 쓰지 않았습니다. 가격 30곳은 모두 `dist/menu.json`에서 읽고, 제작 전 운영 공개 차림표 111항목과도 가격 차이가 없음을 확인했습니다. 점심 세트 가격을 단품 합계로 계산하지 않았습니다.

## 3. 생성 사진·기존 사진

`image_gen` 기본 도구로 P1~P7의 7장을 생성했습니다. 모두 `dist/assets/menu-book-additions/`에 `*-ai.jpg`로 저장했고 P7은 예비입니다. 전체 프롬프트와 파일명/코드/사용처는 [photo-prompts.md](../design/menu-additions-20261220/photo-prompts.md), 도구 산출물 연결은 `generated-images.json`에 있습니다. 이미지에 참고 식당의 로고/문구를 넣지 않았습니다. 생성 사진은 실제 사진으로 교체할 연출용으로 페이지에도 표시했습니다.

기존 사진 재사용 11개: 갈비탕, 육회비빔밥, 국밥, 물냉면, 비빔냉면, 갈비찜, 육회, 구절판, 간장게장, 양념게장, 해물탕. 원본은 보존하고 320px 원형 표시용 썸네일을 `*-reused.jpg`로 만들었습니다. 필요한 사진이 모두 있어 P8은 생성하지 않았습니다. 화요 17·25·41도는 개별 병을 생성하지 않고 사진 준비 중을 유지합니다. 갈비김밥의 기존 사진 준비 상태도 유지합니다.

## 4. 사장님 확인 목록

- 점심특선 제공 시간: `[사장님 확인]`.
- 불고기 한상 판매 여부와 구성, 공깃밥/물냉면 선택: `[사장님 확인]`.
- 불고기 한상 세트 가격: `[사장님 확인]`.
- 단품을 실제 점심특선으로 운영할지, 추가 6장의 최종 삽입 위치.
- 생성 연출 사진을 대체할 실제 촬영 사진, 화요 개별 병 사진.

위 값은 샘플이며 확정 가격/시간으로 발표하지 않았습니다.

## 5. 로컬 확인과 한계

실행: `npm run dev`. 로컬 서버는 `127.0.0.1:8147`이며 Workers/D1/R2 바인딩은 local입니다.

- 한국어: `http://127.0.0.1:8147/ko/menu-book#page=16`
- 태국어: `http://127.0.0.1:8147/th/menu-book#page=16`
- 영어: `http://127.0.0.1:8147/en/menu-book#page=16`
- 편집 원본 HTML: `http://127.0.0.1:8147/menu-additions-sample.html` (고정 A4 조판 검토용).

`test-support/menu-additions-browser.mjs`로 3언어 × PC 1400px/휴대폰 390px **6조합**을 확인했습니다. 새 페이지 총 36회 이동, 이전/다음, 150%→200% 확대, PDF 다운로드 6회와 실제 파일 해시 일치, 가로 문서 넘침 없음, JS 오류 없음입니다. 실행 중 외부 요청은 차단하고 localhost만 접근했습니다. [UI 기록](previews/menu-additions-20261220/ui-verification.json)에 경로와 결과를 남겼습니다.

휴대폰에서 A4 한 장 전체를 맞추면 작은 영문/태국어는 작습니다. 기존 뷰어의 200% 확대와 이동을 사용하여 확인했습니다. 확대 애니메이션이 끝난 상태에서 점심 목록의 한글은 약 16.7px, 영어/태국어는 약 11.5px로 표시됩니다. [한국어 확대·우측 이동 화면](previews/menu-additions-20261220/ko-390-lunch-200-right.png)처럼 가격까지 이동해 볼 수 있습니다. 실제 iPhone·종이 출력은 직접 확인하지 않았습니다. 기존 뷰어의 배치/기본 확대율/기능은 변경하지 않았습니다.

최종 6쪽 PDF를 Poppler로 다시 렌더하여 조판을 검수했습니다. 글자 영역 이탈 0건, 깨진 사진 0개, 한글·태국어 글꼴 로딩 정상입니다. 합본은 25MiB 정적 자산 제한 안에 있습니다. 3mm bleed PDF는 216×303mm MediaBox, 210×297mm TrimBox입니다.

## 6. 코드·검증

신규 원본/빌드: `design/menu-additions-20261220/content.mjs`, `dist/menu-additions-sample.css`, `scripts/build-menu-additions.mjs`. 사진 프롬프트, 보존/가격 검증 JSON과 편집 가능한 HTML도 함께 남겼습니다. 기존 카탈로그/주문 메뉴 데이터는 바꾸지 않았습니다.

`server/worker.mjs:53`은 새 페이지 이미지에도 기존 메뉴북 공개/기간 검사가 적용되도록 조건만 확장했습니다. 공개 여부·다운로드 금지 검증과 원래 API 이름은 유지합니다. 기존 16쪽을 가정한 3개 테스트 파일의 총수/예약 위치를 새 총수로 맞췄습니다. 기존 PDF 보존, 차림표 가격 일치, 미확정 값과 연출 사진 표시를 검증하는 테스트 3개를 추가했습니다.

최종 검증 결과:

- `npm test`: **339개 통과, 실패 0개**(기존 336개 + 신규 3개).
- `npm run deploy:check`: dry-run 통과. 실제 배포 명령은 실행하지 않았습니다.
- UI: **6조합 모두 통과**, 추가 페이지 36회 확인, PDF 다운로드 6회 해시 일치.
- 가격 출처 검사 30곳 통과, 기존 PDF 15쪽 본문/이미지 스트림 및 렌더 픽셀 일치.
- 최종 합본 **22,468,554바이트**, PDF 21쪽/온라인 22쪽. SHA256은 `dist/menu-book-release.json` 및 UI 검증 JSON에 기록했습니다.
- 새 JS 구문 검사와 `git diff --check` 통과.

## 7. 커밋·운영 상태

보고서·원본·이미지·PDF·UI 증거를 로컬 커밋으로 남깁니다. 완료 응답에 최종 커밋 해시를 보고합니다. **push·배포하지 않음.** 직전 운영 배포 기준은 `b0ad020`이며, 이번 작업에서는 운영에 새 샘플을 반영하지 않았습니다. `docs/tableone-pos-receipt-report.md`, `samples/`는 수정하거나 커밋하지 않습니다.
