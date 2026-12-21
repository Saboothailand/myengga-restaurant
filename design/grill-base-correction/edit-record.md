# 생갈비 사진 불판 바닥 받침 수정본

사용자 지적: 이전 교체 사진의 불판 바닥이 실물 사진과 다름.

도구: built-in image_gen. 원본과 이전 수정본은 보존했다. 현재 결과는 AI 편집 검토본이며 사이트/메뉴북/운영 데이터에는 연결하지 않았다.

편집 대상: `output/imagegen/saenggalbi-rod-grill-20261220/saenggalbi-rod-grill-ai.png`
실물 참고: `design/grill-reference-20261220/references/grill-installed.jpg`
결과: `saenggalbi-grill-base-v2-ai.png`
생성 원본: `/Users/kimhwan/.codex/generated_images/01a22689-594f-7562-bff0-960437604a5a/exec-a4430dad-ff36-4414-ab34-e459f539e719.png`

시각 확인: 검게 비어 보이던 봉 아래에 은색 금속판과 어두운 개구부가 보이도록 수정했다. 원형 테두리/손잡이와 고기 배치·기존 표기를 비교했다. 생성 편집의 하드웨어 형상은 실물과 대조해 검토할 대상이며 픽셀 단위 복제를 주장하지 않는다.

프롬프트:

Use case: precise-object-edit. Image 1 is the EDIT TARGET, the square raw beef photograph previously edited onto a rod grate. Image 2 is the owner's REAL COMPLETE GRILL ASSEMBLY and is the authoritative hardware reference. The owner says the BOTTOM/BASE is wrong. Correct the ENTIRE visible grill assembly in image 1 to match image 2, especially the hardware UNDER the rods. Copy the real nested construction: a broad, thin, nearly flat brushed-silver outer mounting flange; the distinct smaller inner circular collar and shallow stepped annular ledge; and the recessed silver-gray metal lower pan/plate visible directly underneath the straight parallel stainless rods. The lower metal plate and its visible elongated dark vent openings must follow image 2's actual construction, instead of a generic bottomless black grill bowl. Where visible between rods, show that referenced metal lower structure with believable reflections and depth. Do not invent a new burner, random perforation pattern, wire mesh, charcoal bed or orange ember glow. The outer flange must have the shallow, low-profile shape and clear concentric step shown in image 2, NOT the tall bucket-like rear wall currently in image 1. Retain the reference's paired rectangular wire-loop handles and the few short staggered gaps in the parallel rods. Project all hardware into image 1's original camera perspective and tight square crop; do not zoom out or move food to expose the hardware. KEEP every meat piece, its shape, location, scoring, marbling, raw/cooked state, overlaps, coloration and photographic texture unchanged, including the small top/right pieces and partly cooked pieces at lower left. Preserve image 1's lighting, table/background, existing copyright text and its exact appearance and position. Change grill hardware only. No new words, labels, logos, garnish or objects. Photorealistic localized correction. Make the real two-level rim and underlying silver base clearly recognizable, without changing the food composition.


후속 승인: 사용자가 이 수정본을 사이트 메뉴와 메뉴판/PDF에 적용하도록 요청했다. 최종 생성 PNG를 `final-ai.png`로 보존하고 JPEG/WebP는 `scripts/build-grill-base-photo.mjs`로 내용 변경 없이 인코딩한다. 사이트 적용은 새 감사/CAS 개정이며 원본 이미지는 유지한다.
