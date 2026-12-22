# 점심특선 11쪽 사진 교체

사용자가 요청한 왼쪽 불고기 사진을 갈비탕 사진으로 교체했다. 기존 사이트 갈비탕 사진을 기준으로 built-in image_gen으로 좁고 긴 사진 영역에 맞게 배경을 확장한 구도를 만들었다. 원본 음식 참고 파일은 `design/lunch-galbitang-20261222/reference.jpg`, 편집 PNG는 같은 폴더의 `lunch-portrait.png`, 웹/PDF JPEG는 `dist/assets/menu-book-20261222-lunch-galbitang/poster-photo.jpg`다. CLI를 사용하지 않았다.

Adobe JPEG 내보내기 메타데이터는 1024×3220이었으나 실제 JPEG 크기는 1024×3214였다. PDF 이미지 사전 크기를 실제 JPEG에 맞춰 Adobe Acrobat 변환의 레이아웃 오류를 해결했다. 최종 11쪽 JPG는 수정된 단일 페이지 PDF를 Adobe Acrobat에서 렌더링한 결과다. 중간의 잘못된 변환본은 배포하지 않았다.

원본 PDF 기준 커밋 32c7b01. PDF의 11쪽 이미지와 사진 배치 행렬만 수정했다. 다른 25쪽의 콘텐츠·이미지 지문이 일치하며, 메뉴명·가격·로고·문구는 보존했다. PDF 26쪽, 25,523,251 bytes, SHA256 `9ed1db7c6f6edbbb3fff1ca38e581b0acd235f25921ad6e3ce43083b80139dfb`.

최종 프롬프트:

> Edit the supplied galbitang photograph for the LEFT narrow vertical photographic panel of a premium Korean restaurant menu. Preserve the exact beef short rib soup identity: dark earthenware bowl and saucer, clear golden broth, beef short ribs with visible bone, radish and green onion, same appetizing realistic food. Recompose as a very tall narrow photograph width:height 1:3.14. The COMPLETE bowl and saucer should occupy about 90% of the image width, centered horizontally, around 62% down the canvas. Extend the dark warm wooden restaurant tabletop naturally above and below so the bowl is NOT chopped off when the full tall photograph is displayed. Upper 35% is mostly dark softly blurred restaurant background and warm wood. Lower section warm dark tabletop. Elegant natural directional warm restaurant light, realistic photographic textures matching the reference, no people, no stove, no bulgogi, no extra dishes, no cutlery, no new ingredients, no text, no branding, no labels, no watermark. Do not make a finished menu or poster; image asset only. Output narrow portrait approximately 1024 by 3200 pixels.

로컬 한국어·영어·태국어 × 모바일·데스크톱 6개 사례에서 11쪽 표시, JPG 다운로드 바이트 일치, 가로 넘침 없음, JavaScript 오류 없음을 확인했다. 최종 배포 전 검사 통과.

운영 배포 source `e9b0de8`, Worker version `3d854e6b-8c4a-4c1e-86ae-0bce8adb7968`. 운영 3개 언어 × 2개 화면 너비 6개 사례에서 11쪽 표시와 JPG 저장 바이트 일치를 확인했고 JavaScript 오류는 없었다.
