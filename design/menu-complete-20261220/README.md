# 명가 전체 메뉴북 통합본

현재 최신 사진판은 `node scripts/build-menu-vessel-edition.mjs`로 만듭니다. 사진 7장에 참고 기물을 반영한 26쪽이며 `design/menu-vessels-20261220/README.md`를 참조합니다. 아래 통합/개별 샘플 빌드는 사진 교체 전 보존판입니다.

현재 통합 샘플: **인쇄 26쪽 / 온라인 27쪽(마지막 예약 폼)**. 기준 커밋 `48d994c`의 15쪽 + 추가 11쪽을 관련 분류에 배치합니다. 원본 페이지를 다시 그리거나 가격/사진/왕관을 바꾸지 않습니다. `order.mjs`는 목차 원본, `contents.md`는 생성된 목차, `verification.json`은 보존 검증입니다.

```sh
node scripts/build-menu-complete.mjs
python3 scripts/preview-menu-complete.py
npm run dev
```

Node/PDF-lib, Python/Pillow, Poppler는 기존 준비된 도구를 사용합니다. 빌드와 보존 회귀 검사는 기준 커밋 `48d994c`이 있는 Git 이력이 필요합니다. PDF 미리보기 도구는 시스템 설정을 바꾸지 않고 출력 폴더에 자체 Fontconfig 캐시를 둡니다.

- 전달용 전체 PDF: `output/pdf/Myeongga_Complete_Menu_26Pages.pdf`
- 공개 URL 호환 자산: `dist/downloads/Myeongga_Menu_15Pages.pdf` (파일명은 유지, 내용은 26쪽)
- 전체 미리보기: `docs/previews/menu-complete-20261220/all-pages-overview.jpg`
- 상세 미리보기: 같은 폴더의 `overview-01-09.jpg`, `overview-10-18.jpg`, `overview-19-26.jpg`
- 로컬: `http://127.0.0.1:8147/ko/menu-book` (`th`, `en`도 동일)
- 조사/검증 보고: `docs/MENU-COMPLETE-20261220.md`

개별 6/9/11장 샘플은 옆의 `menu-additions-20261220/`에 보존합니다. 그 과거 빌드를 실행하면 메뉴북은 당시의 순서가 되므로 통합본이 필요하면 위 통합 빌드를 실행합니다. 점심 세트 미확정 값과 생성 연출 사진 표기는 유지합니다. 기존 페이지 내부에 인쇄된 번호는 원본 번호이며 실제 통합 순서는 뷰어/PDF 쪽 번호와 `contents.md`를 따릅니다.

커밋까지만. push·배포하지 않습니다.
