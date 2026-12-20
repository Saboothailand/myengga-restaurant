# 생갈비 사진 오른쪽 아래 문구 삭제 · 2026-12-20

사용자가 캡처로 지정한 생갈비2번 사진의 오른쪽 아래 흰색 문구를 삭제했다. 기존 이미지 보정 작업의 후속 요청이다.

- 입력: `dist/assets/menu-originals-20261220/beef-02-enhanced-ai.jpg`.
- 출력: `dist/assets/menu-originals-20261220/beef-02-enhanced-clean-ai.jpg`,1402×1122.
- **built-in image_gen** 편집으로 해당 글자를 주변 나무 탁자 질감으로 채웠다. 전체 구도·고기·뼈·접시를 비교해 확인했다. 별도 크롭/리사이즈 없이 JPEG로 내보냈다.
- 원본과 이전 보정본은 보존한다. 사진 안의 요청 문구만 삭제하고 `server/data/photo-provenance.json`의 출처 이력은 유지한다. 이전 버전의 문구 보존 기록은 당시 버전의 기록이며 이번 삭제를 새 이력으로 추가했다.
- [최종 편집 프롬프트](../design/menu-clean-photo-20261220/edit-prompt.txt): 오른쪽 아래 글자 영역만 자연스러운 나무결로 채우고, 고기/구도/접시/색감/크기를 유지하며 새 글자를 추가하지 않도록 지정했다.
- [입출력 파일·해시 기록](../design/menu-clean-photo-20261220/manifest.json).

사이트 메뉴의 생갈비 사진 한 필드와 메뉴북5·6쪽의 해당 사진을 교체한다. 등심 사진·다른24쪽·메뉴명·가격·번호·상품ID·추천 왕관·예약 페이지를 유지한다. 새 미리보기는 `/assets/menu-book-20261220-clean-photo/`로 구분한다.

PDF26쪽/온라인27쪽. 현재 PDF24,279,438bytes, SHA-256 `2877d4ec06e3125180f4e1fc9f00372f47bddc3d896ce944841a34eef7116078`. 별도 파일 `output/pdf/명가_메뉴북_생갈비사진문구삭제_26쪽.pdf`. 재생성은 기존 `scripts/build-menu-original-photos.mjs`를 마지막 단계로 사용한다.

Poppler 렌더에서 지정 문구가 사라진 것을 시각 확인했다. 기존24쪽 fingerprint 보존과 메뉴 사진 필드 이외 내용 불변을 확인한다. 실제 예약/주문을 제출하거나 프린터 설정을 변경하지 않는다. 새 자산 배포 후 기존 감사·개정/CAS 저장으로 운영 사진 주소만 바꾼다.

검사·운영 결과는 완료 후 아래에 기록한다.

- 관련 기존 검사18개와 Worker dry-run 통과.
- 로컬 KO/TH/EN × PC1400/모바일390px6조합 통과. 사진 카드·확대, 메뉴북5·6쪽·넘김·200%확대·다른 주요 페이지와 예약 페이지 확인. 가로 넘침·JS 오류 없음. [로컬 화면 기록](previews/menu-clean-photo-20261220/local-ui.json).

## 운영 반영

- 소스`c3826f6` push, 기존 Worker Version `0ae1dce6-4e28-4f82-b6c1-f9b8b43e71f4` 배포.
- 운영 메뉴 revision14→15. 생갈비 사진 필드1개만 변경하고 기존 감사·이전 버전/다른 메뉴 정보를 보존했다.
- 메뉴111개·등심750/생갈비850 유지. 게시 사진/온라인27쪽/PDF 총30개 파일이 로컬 SHA-256과 일치한다. [운영 자산](previews/menu-clean-photo-20261220/production-assets.json).
- 운영 KO/TH/EN × PC1400/모바일390px6조합 모두 통과. 새 사진의 카드·확대, 메뉴북 넘김/200%확대·주요 페이지·모바일 PDF 다운로드 해시 일치. 가로 넘침·JS 오류·실제 예약/주문 제출 없음. [운영 화면 기록](previews/menu-clean-photo-20261220/production-ui.json).
