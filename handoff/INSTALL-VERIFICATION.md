# 설치 검증 범위 — 2026-11-30

검증 환경: macOS / Node22.23.3 / Git / Wrangler4.165.0.

- 기존 node_modules, .dev.vars, .wrangler, .local, 운영 DB 없이 만든 빈 폴더에서 npm ci --ignore-scripts 성공.
- 보존된 원본 소스만으로 npm run build:engines 성공. 외장 드라이브/기존 컴퓨터의 형제 프로젝트 없이 실행.
- npm run setup:local로 로컬 설정 및 새 암호화 키 생성. 운영 설정/키를 복사하지 않음.
- npm run db:local로0001~0005 로컬 마이그레이션 성공.
- npm test:48개 통과. Windows에서도 사용할 수 있도록 셸 환경변수 할당/글롭 대신 Node 테스트 실행기를 사용.
- 새 로컬 Worker 실행 후 /admin200, 직원/테이블0건, 로컬 합성 staff 로그인200 확인.
- 상단 사이트 관리 기본닫힘/펼침 및 사이트보기·주문받기·캐시어·WhiteBlack 오른쪽 정렬을1280/390px 브라우저에서 확인.
- ZIP은 Git bundle과 이력·고정된 의존성 목록을 포함. 설치 시 bundle SHA256, clone HEAD, Git 무결성을 검증.

Windows 실행 스크립트는 포함하지만 Windows 컴퓨터에서 직접 실행하지 않았습니다. 설치 프로그램은 Node22.13 이상과 Git 및 npm 다운로드용 인터넷이 필요합니다. 운영 배포는 설치 과정에서 자동 실행하지 않습니다.
