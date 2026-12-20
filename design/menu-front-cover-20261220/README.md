# 숯불 전면 표지 PDF · 검토 전용

새 숯불 표지가 1쪽, 기존 검정 표지가 2쪽인 26쪽 PDF입니다. 기존 숯불 소개 쪽은 새 표지로 대체해 중복을 피했습니다. 나머지 3~26쪽과 기존 검정 표지의 PDF 내용/이미지는 원본에서 그대로 복사했습니다.

```sh
MYEONGGA_PLAYWRIGHT_MODULE=<준비된 Playwright 모듈> MYEONGGA_CHROMIUM_PATH=<Chromium 실행 파일> node scripts/build-menu-front-cover.mjs
```

- 전체 PDF: `output/pdf/명가_메뉴북_전면표지_26쪽.pdf`
- 표지만: `front-cover.pdf`
- 편집 원본: `cover.html` (빌드 스크립트가 제공하는 localhost의 기존 스타일/폰트를 사용)
- 표지 사진: `hero-front-ai.jpg` (1086×1448), 입력/프롬프트: `photo-edit.json`
- 참고 페이지 원본: `selected-front-reference.jpg`
- PDF 검증: `verification.json`
- 미리보기: `docs/previews/menu-front-cover-20261220/page-01.jpg`, `page-02.jpg`
- 보고: `docs/MENU-FRONT-COVER-20261220.md`

기준 커밋 `d6c7bc9`이 있는 Git 이력이 필요합니다. PDF-lib/Playwright/Chromium은 기존 준비된 도구를 사용하며 새 패키지는 설치하지 않았습니다. 사진 편집은 built-in image_gen, PDF 글자는 기존 한국어/영어/태국어 폰트로 다시 조판했습니다. 원시 생성 PNG는 `output/imagegen/menu-front-cover-20261220/`에 보존합니다.

**PDF 검토본만 생성했습니다.** 사이트의 `dist/` PDF/페이지/설정은 변경하지 않았습니다. 사이트 반영은 검토 후 별도 작업입니다. 이전 Drive PDF도 보존하고 전면 표지판을 새 파일로 올렸습니다. push·배포하지 않습니다.
