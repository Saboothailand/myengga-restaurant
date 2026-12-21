# 갈비찜 긴 타원형 · 불고기 양 사진 보정

사용자 후속 요청 두 가지를 반영했다. 이전 갈비찜 사진은 원형에 가까워 보였으므로 이번에는 사용자의 빈 실물 쟁반 사진 자체를 기준으로 검정 철판과 나무 받침의 길쭉한 타원 윤곽·원근을 유지하고 음식만 담았다. 불고기/야채불고기/불고기 한상은 승인된 은색 판을 유지하면서 사진 속 고기를 더 풍성하게 보정했다. 실제 제공 중량 설정·메뉴 가격은 바꾸지 않았다.

- built-in image_gen precise-object-edit 4장. 최종 PNG와 정확한 프롬프트는 `design/menu-photo-revision-20261221/`에 저장했다. 실물 쟁반 참고는 `design/galbijjim-vessel-20261221/references/plate-angle.jpg`, 편집 전 음식은201866d 자산과 앞선 디자인 폴더에 보존했다.
- 운영201866d 기반 사진 전용 브랜치. 보류 중인 인쇄·주문서·0009 migration 제외. 메뉴 JSON·운영 DB/R2·결제·주방·드라이버 변경 없음.
- 기존 사이트 사진/썸네일 세 메뉴 갱신: 갈비찜/불고기/야채불고기. 별도 AI 파일명 원본도 보존한다. 갈비찜 카드도 contain으로 전체 쟁반을 표시하고 스타일 버전을 갱신했다.
- 메뉴북6/17쪽의 공유 갈비찜 JPEG객체와10/11쪽의 공유 불고기 한상 JPEG객체, 총2개만 교체했다. 26쪽 전부 글/레이아웃 스트림과 나머지22쪽 사진·크기 일치를 검사했다. 표지·히어로·기존 고기/다른 요리 사진·가격·추천 왕관 유지.
- PDF26쪽 A4, 온라인27쪽. 25,312,441bytes, SHA `b65bd70803f730e862b842f659705d96280f01b7aeda423b648c92130ecbe1cf`.
- 재생성은 `scripts/build-menu-photo-refinement.mjs`(기준201866d)를 마지막에 실행한다. 이전 개별 사진 빌더만 실행하면 이번 보정이 돌아갈 수 있다.

## 검증

네 쪽을 Poppler로 렌더하고17쪽 긴 타원형/10쪽 증량을 시각 확인했다. 메뉴 관련 기존21개 검사·Worker dry-run 통과. 로컬390/1400px × 한국어·영어·태국어6가지: 세 메뉴 전체사진/가격/확대, 메뉴북6·10·11·17쪽,200%확대,넘김,27쪽목록,PDF다운로드 통과. 오류·가로넘침0건,15개 자산 응답 SHA 일치. `docs/previews/menu-photo-revision-20261221/local-ui.json`과 캡처 참조. 실물 출력은 미실행이다.

## Drive 버전 갱신

[최신 메뉴북 열기·다운로드](https://drive.google.com/file/d/1kxOZapmHtNYWeP6_M5ynLe5YKOXiePcf/view?usp=drivesdk)

기존 파일 ID/명가 폴더/공유 권한 유지. 업로드 후 Drive 크기·SHA가 로컬과 일치한다. 새 revision `0B3FcXVHjEp6AZVBYRVVzQklVdVNubEQ5OGRpNnJWamxnYk5ZPQ`, 이전 `0B3FcXVHjEp6AUWpHbmtIQVMvR3h6eDE0WmxFZjl0S0hCbmJVPQ`, 총5개 이력을 확인했다. 갱신시각2026-12-21T14:08:41.103Z. 운영 확인 기록은 로컬 통합 커밋에 추가한다.
