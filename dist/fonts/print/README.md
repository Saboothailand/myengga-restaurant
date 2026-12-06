# 주방 인쇄용 Noto 웹폰트

공식 npm @fontsource 패키지에서 korean / thai / latin / myanmar subset의 400·700 normal woff2만 복사했습니다. 패키지 코드를 실행하거나 설치하지 않습니다. 출처 버전·URL·파일 SHA-256은 sources.json, 각 SIL Open Font License 원문은 *-OFL.txt입니다. 다운로드 tarball은 npm dist.integrity와 대조했습니다.

사용: /fonts/print/*.woff2, dist/kitchen-ticket.mjs의 @font-face. Google Fonts @import 및 시스템 설치 폰트에 의존하지 않습니다. 한국어·태국어·미얀마어 서체에 라틴 글리프가 없을 때는 함께 제공한 Noto Sans latin을 fallback으로 사용합니다. 최초 로딩 전 네트워크가 끊기면 다운로드할 수 없으므로 PC 설치 시 최초 출력과 브라우저 캐시/오프라인 동작을 현장 확인해야 합니다.
