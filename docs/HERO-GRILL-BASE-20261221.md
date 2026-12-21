# 소개 사진 불판 수정 / Drive 버전 갱신

사용자 요청: 메뉴북 소개 2쪽도 실물 불판과 맞추고, 전체 PDF를 기존 구글 드라이브 파일의 새 버전으로 갱신한다.

운영 사진 전용 기준 `5a03f15`에서 분리했다. 아직 배포하지 않은 원격 인쇄·빈 주문서·migration 0009를 포함하지 않는다. 메뉴 데이터·가격·주문·직원·결제·드라이버 설정 변경 없음.

## 사진과 PDF

- `design/hero-grill-base-20261221/hero-base-ai.png`: built-in image_gen으로 봉·넓은 평면 테두리·단차 있는 안쪽 링·회색 금속 바닥과 환기 구멍을 실제 참고에 맞춘 연출 사진. 편집 전 원본과 실물 참고 사진을 보존했다. 정확한 프롬프트는 같은 폴더의 `edit-record.md`.
- `scripts/build-hero-grill-base.mjs`는 기준 PDF에서 2쪽의 JPEG 이미지 스트림 하나만 교체한다. 26쪽 전체 내용 스트림/레이아웃, 다른 25쪽의 모든 사진과 페이지 크기가 기준과 일치함을 검사한다. 직전 생갈비 수정 5·6쪽을 그대로 보존한다.
- 홈페이지가 참조하는 기존 히어로 WebP도 같은 사진으로 교체했다. 메뉴북 2쪽 미리보기는 새 주소를 사용한다. PDF 다운로드는 기존 재검증 캐시 정책을 유지한다.
- 26쪽 A4 PDF, 24,834,972 bytes, SHA-256 `f760886c7068d9391a9f098526041623d59568f8c1faadea3bc2ab6a5926cb2b`. 온라인은 예약 포함 27쪽.
- Poppler로 2쪽을 다시 렌더하여 사진/불판·로고·한국어/영어/태국어·본문·하단을 확인했다. 메뉴 관련 기존 검사 21개 및 Worker dry-run 통과. 실제 종이 출력은 하지 않았다.

## Drive

기존 `명가` 폴더의 전면 표지판 파일 ID `1kxOZapmHtNYWeP6_M5ynLe5YKOXiePcf`를 같은 ID의 새 버전으로 갱신했다. 이전 버전은 Drive 이력에 남아 있고 폴더·공유 권한을 바꾸지 않았다.

[갱신된 메뉴북 열기 및 다운로드](https://drive.google.com/file/d/1kxOZapmHtNYWeP6_M5ynLe5YKOXiePcf/view?usp=drivesdk)

업로드 후 메타데이터의 크기·SHA-256이 로컬 PDF와 일치한다. 새 revision `0B3FcXVHjEp6AWkIzQ1RyOEM5UGQwbGRkNk5hV1RvSnBuTjZVPQ`, 이전 revision `0B3FcXVHjEp6ARGtiZkRKRnI5Z1hibGVRM3ltUSs5WDRDQWFBPQ`를 확인했다. 갱신 시각 2026-12-21T01:02:16.680Z.

로컬 브라우저 390/1400px × 한국어·영어·태국어 6가지에서 2쪽 사진, 200% 확대, 넘김, 27쪽 목록, PDF 다운로드를 확인했다. 홈페이지 히어로도 390/1400px에서 확인했다. 오류·가로 넘침 0건. 다운로드/미리보기/히어로/원본 JPEG 네 파일의 응답 바이트가 로컬과 일치한다. `docs/previews/hero-grill-base-20261221/local-ui.json`과 화면 캡처 참조. 운영 적용 결과는 작업 완료 후 로컬 증거에 기록한다.
