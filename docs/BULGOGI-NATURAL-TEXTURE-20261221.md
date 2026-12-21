# 불고기 고기 질감 수정 · 2026-12-21

사장님이 제공한 실제 불고기 사진 2장을 참고하여 불고기·야채불고기·점심상 사진의 균일한 주름과 과한 주황색 윤기를 줄였다. 얇고 불규칙한 갈색 고기, 양파·대파의 자연스러운 분포를 참고한 built-in image_gen 편집 합성본이다. 실제 원본 사진 그대로의 게시는 아니며 생성 미세 질감은 재구성이다. 원본 참고 사진과 선택 PNG·프롬프트는 design/bulgogi-texture-20261221에 보존한다. 매장 은색 돔 불고기판·넉넉한 양 유지. 앞서 확정한 갈비찜 타원 쟁반은 수정하지 않았다.

기준 e6f6233에서 사진 3장·사이트 기존 별칭 4개·PDF 공유 이미지 1개(10/11쪽)만 교체. 전체 26쪽 텍스트/레이아웃 스트림 및 나머지 24쪽 모든 이미지/용지크기 동일을 fingerprint 비교로 검증했다. 메뉴 JSON·현재 480/520바트·메뉴번호·상품ID·주문·운영 D1/R2 설정·server·migration 변경 없음. 온라인 27쪽 유지. 원조 메뉴 보존 검사를 포함한 메뉴 테스트 21개 통과. KO/EN/TH ×390/1400 6개 브라우저 사례에서 사진 확대·가격·10/11쪽·200% 확대·앞뒤 이동·가로넘침·PDF 다운로드 일치 확인. 실물 인쇄 검사는 하지 않았다. Worker dry-run 통과.

PDF: 25,325,021 bytes, SHA256 50087e8456edfebdb3b7a843d039524ee0064c2c5eec0a1a7fb670ebe3617763. Drive 기존 file ID 1kxOZapmHtNYWeP6_M5ynLe5YKOXiePcf 유지, 6번째 버전. 기존 폴더 및 owner-only 권한 보존. 업로드 후 size/SHA 재조회 일치. 현재 revision 0B3FcXVHjEp6AKzEzeXAzcG0vQThFeUVzZmJxYVVTZTN1bHo0PQ.

마지막 재생성 스크립트: scripts/build-bulgogi-texture.mjs (기준 PDF를 e6f6233에서 읽는다). 이전 단독 빌더를 마지막에 실행하면 최신 사진이 돌아가므로 주의한다. 배포는 이 사진 전용 릴리스 브랜치만 사용한다. local main의 원격 인쇄·주문서 및 migration0009를 포함하지 않는다. 운영 확인은 완료 후 local main 인계 문서에 기록한다.
