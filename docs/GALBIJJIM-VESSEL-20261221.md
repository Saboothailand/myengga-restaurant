# 갈비찜 타원 철판·나무 받침 적용

사용자가 첨부한 실제 갈비찜 그릇에 맞춰 기존 연출 사진의 직사각 도자기 접시를 손잡이 없는 얕은 타원형 검정 철판과 두꺼운 나무 받침으로 교체했다. built-in image_gen 사용. 원본·실물 참고·최종 PNG·정확한 프롬프트는 `design/galbijjim-vessel-20261221/`에 보존했다. 기존 음식과 테이블·조명 구도는 유지했다. 실제 촬영 음식으로 새로 표시하지 않는다.

## 범위

- 운영 사진판 `ff65580` 기준의 별도 사진 전용 브랜치. 보류 중인 원격 인쇄·주문서·migration0009는 포함하지 않는다.
- 사이트가 사용 중인 `assets/menu-005-v2.jpg` 및 썸네일의 사진 내용만 교체한다. AI 표기가 있는 별도 원본 `assets/galbijjim-vessel-20261221/galbijjim-vessel-ai.jpg`도 보존한다. 메뉴 JSON·이름·가격·상품ID·관리자 설정·운영 D1/R2 자료 변경 없음.
- 메뉴북 6쪽(소고기)·17쪽(명가의 요리)의 갈비찜 사진 칸에만 새 사진을 전체 맞춤으로 넣었다. 번호5는 음식 사진 밖에 다시 표시했다. 원래 내용 스트림은 모두 보존되며 나머지24쪽의 모든 이미지·내용 스트림·크기가 기준과 일치한다. 소개2쪽과 생갈비5쪽/6쪽 등심·생갈비 사진은 유지한다.
- PDF 26쪽 A4 / 온라인 예약 포함27쪽. 25,461,080 bytes, SHA-256 `9c00745c60c5fac8e30747f9ad50791f47f4b2b9b41e8805410e51b78f9ef918`.
- 재생성은 `scripts/build-galbijjim-vessel.mjs`를 마지막에 실행한다. 이전 히어로·생갈비 전용 빌더만 실행하면 이번 PDF 변경이 돌아갈 수 있다. 재현 기준과 사진 칸 위치·SHA는 `design/galbijjim-vessel-20261221/verification.json` 참조.

## 검증

Poppler 미리보기 6·17쪽을 확인했다. 기존 이름/3언어/가격 S850·L1,600/추천 왕관/다른 음식 사진은 유지되며 새 타원 철판과 받침은 사진 칸 안에 모두 보인다. 메뉴 관련21개 검사와 Worker dry-run 통과.

로컬 브라우저390/1400px × 한국어·영어·태국어6가지에서 메뉴 카드·사진 확대·가격·메뉴북6/17쪽·200%확대·넘김·27쪽목록·PDF다운로드를 확인했다. 오류·가로넘침0건, 사진/썸네일/미리보기/PDF6개 응답 SHA가 로컬과 일치한다. `docs/previews/galbijjim-vessel-20261221/local-ui.json`과 화면 캡처 참조. 실제 종이 출력은 하지 않았다.

## Drive 버전

[갱신한 26쪽 메뉴북 열기·다운로드](https://drive.google.com/file/d/1kxOZapmHtNYWeP6_M5ynLe5YKOXiePcf/view?usp=drivesdk)

기존 명가 폴더·파일 ID·공유 권한 유지. 새 revision `0B3FcXVHjEp6AbGJkZGhLTktnVnVQeVQrTlk1cFQraEZNUVhNPQ`, 직전 revision `0B3FcXVHjEp6AWkIzQ1RyOEM5UGQwbGRkNk5hV1RvSnBuTjZVPQ`를 확인했다. 이전 두 버전이 이력에 남아 있다. 업로드 후 Drive 크기·SHA가 로컬과 일치하며 갱신 시각은 2026-12-21T13:47:47.045Z다.

배포 후 운영 검증 결과는 로컬 증거로 보관한다.
