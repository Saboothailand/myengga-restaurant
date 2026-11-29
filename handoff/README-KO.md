# 명가 · 다른 컴퓨터에서 Codex로 이어가기

이 ZIP은 소스와 Git 이력, 설치 도구와 작업 맥락을 포함합니다. 운영 비밀번호·로그인 토큰·실제 직원/급여/예약/주문 데이터는 포함하지 않습니다. 기존 온라인 사이트와 운영 데이터는 Cloudflare에 그대로 있습니다.

1. Node.js **22.13 이상**과 Git을 설치합니다.
2. ZIP을 새 폴더에 풉니다.
3. Mac은 **Install.command**, Windows는 **Install.cmd**를 실행합니다. 또는 터미널에서 이 폴더로 이동한 뒤 `node install.mjs`를 실행합니다.
4. 설치 과정에서 **로컬 테스트용 staff 암호**를 정합니다. 운영 계정의 비밀번호는 바뀌지 않습니다.
5. 생성된 **myengga-restaurant** 폴더를 Codex에서 엽니다.
6. 그 안의 **CODEX_HANDOFF.md** 맨 아래 문구를 Codex에 붙여 넣습니다.

설치 도구는 패키지 체크섬 검증 → 소스/Git 복원 → 의존성 설치 → 로컬 설정 → 로컬 DB 마이그레이션 → 테스트를 실행합니다. 운영 배포·운영 DB 접근·새 유료 리소스 생성은 실행하지 않습니다.

실행하려면 생성된 프로젝트 폴더에서 `npm run dev`를 실행하고 `http://localhost:8147/admin`을 엽니다. 새 로컬 환경에 직원·테이블이 없는 것은 정상입니다. 코드 작업은 그대로 이어지고, 운영 데이터는 기존 서비스에 있습니다.

설치가 중간에 끊기면 기존 폴더를 삭제하지 말고 Codex에서 열어 다음 명령을 이어서 실행합니다:

```sh
npm ci --ignore-scripts
npm run setup:local
npm run db:local
npm test
npm run dev
```

운영 배포를 이어갈 때는 프로젝트에서 `npm run cloudflare:login`으로 기존 계정에 직접 로그인한 뒤 검증·배포합니다. Cloudflare 토큰이나 운영 비밀번호를 채팅으로 전달할 필요가 없습니다.

인터넷은 Node/npm 의존성 다운로드와 Codex·Cloudflare 인증에 필요합니다. macOS 설치 명령과 Windows 실행 스크립트를 포함하며, 전체 설치 검증은 패키지의 MANIFEST.json에 기록된 환경을 기준으로 합니다.
