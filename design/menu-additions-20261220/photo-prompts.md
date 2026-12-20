# 생성 사진과 프롬프트

방식: built-in `image_gen` 도구. 아래 원 프롬프트에 `photorealistic-natural / A4 메뉴의 연출용 독립 사진 / 적당한 마블링 / 글자·라벨·상표·워터마크 금지 / 따뜻한 숯색·나무색` 조건을 덧붙였습니다. P1은 나중에 로고를 얹을 좌상단 여유와 자연스러운 손·도구를, P6은 실제 브랜드 병을 모방하지 않을 것을 추가했습니다. 참고 메뉴판의 글자·로고·브랜드는 사용하지 않았습니다.

생성 JPG는 모두 `dist/assets/menu-book-additions/`에 있습니다. `generated-images.json`은 도구 산출물과 파일명을 연결합니다. 생성 이미지는 실제 제공 사진으로 교체할 연출용이며, 이름 끝 `-ai.jpg`를 유지합니다.

| 코드 | 파일 | 용도 |
|---|---|---|
| P1 | mb-add-01-hero-ai.jpg | 숯불 오프닝 |
| P2 | mb-add-02-saenggalbi-ai.jpg | 생갈비 |
| P3 | mb-add-03-table-ai.jpg | 한 상 |
| P4 | mb-add-04-lunch-ai.jpg | 점심특선과 세트 원형 컷 |
| P5 | mb-add-05-dishes-ai.jpg | 요리 |
| P6 | mb-add-06-sul-ai.jpg | 상표 없는 술 연출 |
| P7 | mb-add-07-grill-hands-ai.jpg | 예비, 페이지에는 미사용 |

## P1
Moody premium Korean charcoal BBQ scene, a chef's hands using long tongs and scissors to grill thick slices of beef sirloin on a round iron charcoal grill set into a dark stone table, glowing orange embers visible through the grate, king oyster mushroom, zucchini and cherry tomatoes on the grill, dark background with soft warm side light, subtle smoke, luxurious restaurant atmosphere, high-end editorial food photography, shallow depth of field, vertical 3:4, no text, no logos, no labels

## P2
Close-up of a fresh unmarinated bone-in Korean beef short rib (saeng galbi), long flat bone with a thick wide strip of moderately marbled beef, resting on a dark walnut cutting board with coarse sea salt, whole garlic cloves and green chili, black background, dramatic low-key lighting highlighting the meat texture, premium steakhouse menu photography, vertical 4:5, no text, no logos

## P3
Top-down overhead shot of an elegant Korean BBQ table for two: a square wire grill over glowing charcoal in the center with cubes of seared beef sirloin, a raw thick beef steak on a wooden board at the left, small white ceramic bowls of banchan (kimchi, seasoned greens, garlic, dipping salt and sesame oil), a bowl of yukhoe beef tartare with egg yolk, a stone pot of doenjang jjigae, a bowl of mul naengmyeon, two hands toasting with small white ceramic cups, dark wooden table, warm moody light, editorial food photography, horizontal 3:2, no text, no logos

## P4
Korean bulgogi lunch set on a warm wooden table: a brass plate of thin marinated beef bulgogi with sesame and green onion, a small earthenware pot of doenjang jjigae, a brass bowl of white rice, four small banchan dishes, brass chopsticks and spoon, soft natural daylight from the side, warm and clean premium Korean restaurant lunch atmosphere, vertical 2:3, no text, no logos

## P5
Elegant spread of premium Korean dishes on a dark stone table: braised beef short ribs (galbi-jjim) in a black earthenware pot with chestnuts and jujubes, beef yukhoe tartare with pear and egg yolk on a black plate, soy-marinated raw crab (ganjang gejang) on a white plate, gujeolpan nine-section lacquer platter with crepes, brass chopsticks, low-key warm lighting, luxurious Korean fine dining editorial photography, vertical 2:3, no text, no logos

## P6
Still life of traditional Korean spirits without any labels: an elegant clear glass bottle of distilled soju, a dark ceramic bottle, a small brass kettle with white ceramic bowls of milky makgeolli, a deep red berry wine in a small glass, arranged on a dark walnut table with soft warm side light and black background, premium bar menu photography, vertical 4:5, plain unlabeled bottles, no text, no logos, no brand marks

## P7
Close-up of hands in a black apron using tongs to turn thick pieces of beef on a round charcoal grill with a woven metal grate, orange embers glowing underneath, sizzle and light smoke, dark moody restaurant background, cinematic warm lighting, horizontal 3:2, no text, no logos

## P8 미사용 / 기존 사진 재사용
기존 차림표에 필요한 원형 사진이 모두 있어 P8은 생성하지 않았습니다. 갈비탕, 육회비빔밥, 국밥, 물냉면, 비빔냉면, 갈비찜, 육회, 구절판, 간장게장, 양념게장, 해물탕의 11개 원본을 `*-reused.jpg`로 축소·원형 표시합니다. 이름·원본 경로·썸네일 경로는 `verification.json`의 `reused`에 기록합니다. 실제 원본 파일에는 손대지 않았습니다.
