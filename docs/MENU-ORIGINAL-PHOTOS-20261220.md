# 등심·생갈비 실제 사진 반영 · 2026-12-20

사용자가 실제 음식 사진4장을 제공하고 교체·배포를 요청했다. 후속 확인에서2·3·4번은 모두 생갈비이며 **2번으로 통일**하라고 지정했다. 등심은1번을 사용한다.

## 변경

- `dist/assets/menu-originals-20261220/beef-01-original.jpg`: 등심, 원본340×227.
- `dist/assets/menu-originals-20261220/beef-02-original.jpg`: 생갈비, 원본640×512.
- 두 JPEG는 첨부 파일과 바이트가 같다. 생성/보정/크롭/워터마크 제거 없음.3·4번은 `design/menu-originals-20261220/reference/`에 참고 원본으로 보관하고 게시 이미지에서는 제외한다. 출처와 선택 내역은 [sources.json](../design/menu-originals-20261220/sources.json).
- `dist/menu.json`, `dist/menu-translations.json`의 메뉴번호1·2 사진 필드만 변경했다. 이름·가격·메뉴번호·상품ID·옵션은 보존한다. `scripts/menu-originals-update.mjs`는 정확한 번호/이름 조합 두 개만 처리한다.
- 사이트 메뉴의 새 사진은 `object-fit:contain`으로 보여 준다. 원본 전체와 표기가 잘리지 않는다. 확대 화면도 같은 원본을 사용한다.
- 메뉴북 **5쪽 생갈비 소개**와 **6쪽 소고기 목록**을 교체했다.5쪽의 추천 왕관3개·가격850·본문은 유지하고 사진 표기는 실제 메뉴 사진으로 바꿨다.6쪽은 기존 PDF 위의 해당 사진 영역만 바꿔 이름·가격·이웃 사진을 보존했다. 원본 저작권 표시와 메뉴 번호가 겹치지 않게 배치했다.
- 다른24쪽의 PDF 내용 스트림·이미지·크기를 보존했다. 검정 QR표지1/숯불소개2/요리17쪽/온라인 예약27쪽 유지. PDF26쪽, 온라인27쪽.
- 원본 출처 기록은 `server/data/photo-provenance.json`에 추가했다. 원문 권리는 유지하며 별도의 라이선스를 추정하지 않는다.

## 재현

`MYEONGGA_PLAYWRIGHT_MODULE=<Playwright ESM> MYEONGGA_CHROMIUM_PATH=<Chromium> node scripts/build-menu-original-photos.mjs`

로컬8147의 기존 폰트·스타일을 사용한다. 기준은`d15d0e9`이며 현재17쪽 요리 수정까지 포함한다. 과거 표지/요리 단독 재생성 스크립트로 현재 PDF를 덮어쓰지 않는다. 이번 빌드가 마지막 단계다.

결과: `output/pdf/명가_메뉴북_실제고기사진_26쪽.pdf`, 게시 PDF `dist/downloads/Myeongga_Menu_15Pages.pdf`.25,185,370bytes, SHA-256 `0235ebf41c13c32b624aea256c1c7ff91768a164c08d29c3f0afaa4941e4f571`. Cloudflare25MiB 한계 이내다.

사진 변경에 맞춰 기존 출판 보존 검사를 갱신했다. 허용한5·6쪽만 새 단일 PDF와 비교하고 나머지는 이전 fingerprint를 계속 비교한다. 메뉴 비교는 이전 문서에 정확히 두 사진 변경만 적용한 문서와 전체 필드를 비교하므로 가격/상품ID 변경을 허용하지 않는다.

## 검증

- 관련 기존 검사18개 통과. 가격/번호/원본 보존·추천·예약 페이지 포함. `output/menu-originals-tests.log`.
- Poppler로 최종 PDF5·6쪽을 렌더해 실제 사진/본문/가격/원본 표기/메뉴 번호를 시각 확인했다. [PDF 조립 기록](../design/menu-originals-20261220/verification.json).
- Worker dry-run 통과. `output/menu-originals-dry-run.log`.
- 로컬 KO/TH/EN × PC1400/모바일390px **6조합 모두 통과**. 두 원본의 메뉴 카드·확대·메뉴북5·6쪽·넘김·200%확대·표지/17쪽/예약 페이지 확인. 가로 넘침·JS 오류 없음. [로컬 기록](previews/menu-originals-20261220/local-ui.json). 실제 예약은 제출하지 않았다.

## 운영 적용 절차

1. 변경 소스와 실제 사진·메뉴북을 기존 Worker에 배포한다.
2. `node scripts/apply-menu-originals.mjs`로 운영 문서의 변경 두 개를 미리 확인한다.
3. `node scripts/apply-menu-originals.mjs --apply`는 새 공개 사진의 바이트 일치를 확인한 뒤 기존 `dal.save()`의 revision 검사/감사·이전 버전 보존을 사용한다. 현재 문서를 읽어 사진 필드만 바꾸므로 다른 운영 편집을 덮어쓰지 않는다. 재실행 시 이미 적용된 사진은 변경하지 않는다. 적용 전 문서는 비공개 `.local/`에 보관한다.
4. `/menu.json`, 사진 원본2장, 새 미리보기2장, PDF를 운영에서 다시 받아 해시와 상태를 확인하고 운영 브라우저6조합을 확인한다.

운영 결과는 완료 후 아래에 추가한다. 운영 직원·주문·결제·급여·프린터 설정을 변경하지 않는다. 원격 인쇄·주문서 기능은 조사 승인 대기 상태를 유지하며 이 배포에 포함하지 않는다.

## 운영 배포·메뉴 반영

- 소스 `bc7ff61`을 origin/main에 push하고 기존 Worker에 배포했다. Version ID `6ef78b0e-e74e-4c98-b2f3-d3a587a72160`.
- 배포된 실제 사진 바이트 확인 후 기존 감사·개정 저장을 통해 운영 메뉴 revision12→13 반영. 등심/생갈비의 사진 필드2개만 변경, 다른 메뉴 내용 보존 확인. 기존 회사/사이트 연결·관리자 암호·프린터 설정 유지.
- 운영 메뉴111개 유지. 등심750/생갈비850과 새 사진 경로 확인. 전체27쪽 미리보기·원본2장·PDF **30개 자산 모두 로컬 SHA-256 일치**. [운영 자산 기록](previews/menu-originals-20261220/production-assets.json).
- 실제 운영 KO/TH/EN × PC1400/모바일390px **6조합 모두 통과**. 두 메뉴 카드와 원본 확대, 메뉴북 넘김·200%확대·표지·17쪽·예약 페이지 확인. 모바일 한국어 PDF 다운로드도 최신 해시 일치. 가로 넘침·JS 오류 없음. [운영 화면 기록](previews/menu-originals-20261220/production-ui.json). 예약·주문 제출 없음.
