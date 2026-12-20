# 그릇·그릴 반영 사진판

최신 로컬 메뉴북: 인쇄 26쪽, 온라인 27쪽(예약 포함). 기준 커밋 `94d1155`의 PDF에서 승인한 사진 7개와 게장 썸네일 2개만 교체합니다. 26쪽 모두 글자·가격·왕관·배치 내용 스트림을 보존합니다. 기존 15쪽과 원본 6/9/11장 PDF·이미지도 보존합니다.

```sh
node scripts/build-menu-vessel-edition.mjs
python3 scripts/preview-menu-complete.py --vessels
npm run dev
```

- 전체 전달 PDF: `output/pdf/Myeongga_Complete_Menu_26Pages_Vessels.pdf`
- 사진을 바꾼 9쪽 미리보기: `docs/previews/menu-vessels-20261220/changed-pages-overview.jpg`
- 전체 미리보기: 같은 폴더 `all-pages-overview.jpg`
- 새 사진: `dist/assets/menu-book-20261220-vessels/photos/` (`*-ai.jpg`)
- 편집 원본 HTML: `dist/menu-vessels-sample.html`
- 사진 편집 프롬프트/참고/출력 경로: `photo-edits.json`
- 기물 참고 사진: `references/`. 사용자 제공 파일을 원본 그대로 보관하며 사이트 자산에는 포함하지 않습니다.
- 이미지 해시: `images.json`. 페이지/내용 보존 검증: `verification.json`.
- 보고: `docs/MENU-VESSELS-20261220.md`

빌드에는 기준 커밋이 들어 있는 Git 이력과 PDF-lib/Poppler가 필요합니다. 새 패키지는 설치하지 않았습니다. 최종 JPEG는 저장소에 있으므로 위 빌드는 원시 생성 PNG 없이 실행할 수 있습니다. 검토 후 생성 PNG로 JPEG를 다시 인코딩할 때만 `node scripts/encode-menu-vessel-photos.mjs`를 사용합니다(기존 Canvas 모듈 경로는 `MYEONGGA_CANVAS_MODULE`로 지정 가능). 원시 PNG는 `output/imagegen/menu-vessels-20261220/`에 있고 기존처럼 커밋하지 않습니다.

`build-menu-complete.mjs`는 사진 교체 전의 통합 순서를 재생성하는 보존 빌드입니다. 현재 사진판을 만들려면 위 기물판 빌드를 사용합니다. 운영 D1/R2 쓰기, push·배포하지 않습니다.
