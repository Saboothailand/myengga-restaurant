# 명가 전용 Google Analytics 4 연결

2026-11-30 · Asia/Bangkok

- 기존 Analytics 계정: PrinkPak / 407168901. 기존 다른 사이트 속성은 변경하지 않음.
- 명가 전용 속성: 명가 · Myeong Ga / 566264435.
- 웹 스트림: 명가 웹사이트 · myengga.m31.app / 16447555181.
- 스트림 URL: https://myengga.m31.app.
- 측정 ID: G-FVR5E5EN8L.
- 운영 D1 명가 site 문서의 settings.gaId에 저장, 문서 revision 2. 이전 버전/감사 기록 보존. 이 필드 외 설정이 동일함을 비교 확인. 이메일 설정 변경 없음.

## 검증

- 공개 /api/public/site에서 측정 ID 일치 및 수신 이메일 비공개 확인.
- 실제 브라우저에서 분석 동의 전 #google-analytics-script 0개.
- Google Analytics 동의 후 1개, src=https://www.googletagmanager.com/gtag/js?id=G-FVR5E5EN8L 확인.
- 명가 속성 실시간 개요에서 지난 30분 활성 사용자 1, 지난 5분 활성 사용자 1 및 이벤트 수신 확인. 테스트 방문 자료이며 일반 보고서의 집계 완료를 의미하지 않음.
- 동의 철회 후 태그 0개 확인. 테스트 브라우저의 원래 Google 분석 미동의 상태로 복귀.
- 기존 광고 저장/광고 개인화/Google Signals 비활성 유지. 관리자/주문 화면에 분석 태그를 추가하지 않음.

실시간 보고서: https://analytics.google.com/analytics/web/#/a407168901p566264435/realtime/overview

운영 문서 설정으로 즉시 반영됨. 사이트 코드 배포나 다른 사이트의 GA ID 재사용은 필요하지 않음.
