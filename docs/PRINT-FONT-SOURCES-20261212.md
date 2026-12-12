# 레시피 PDF 추가 글꼴 출처

기존 주방 WOFF2 글꼴을 변경하지 않고, PDF에는 전체 TrueType 글꼴을 포함한다. WOFF2 subset을 PDF로 만들면 이 프로젝트 fontkit 조합에서 글자 윤곽이 사라져, 생성 파일을 실제 렌더링하여 확인 후 TTF 전체 포함으로 바꿨다.

| 파일 | 공식 원본 | SHA-256 |
|---|---|---|
| dist/fonts/print/noto-sans-thai-regular.ttf | https://raw.githubusercontent.com/notofonts/noto-fonts/main/hinted/ttf/NotoSansThai/NotoSansThai-Regular.ttf | 404ddfb5ed0aaa6b6ec8a85700d682978992062d67da93903967b56cbd9a4acc |
| dist/fonts/print/noto-sans-myanmar-regular.ttf | https://raw.githubusercontent.com/notofonts/noto-fonts/main/hinted/ttf/NotoSansMyanmar/NotoSansMyanmar-Regular.ttf | 9dd2bc76a822a974efce803a4b07302d14d01d5c1fa9e33a258d15a9cb513a7d |

라이선스 원본: https://raw.githubusercontent.com/notofonts/noto-fonts/main/LICENSE → dist/fonts/print/noto-ttf-OFL.txt (SIL OFL 1.1). 글꼴 바이너리를 수정하지 않았다. main의 미래 변경을 자동으로 받지 않는다. PDF 원본 글꼴 바이트 보존 테스트와 태국어/미얀마어 실제 렌더링으로 검증했다.
