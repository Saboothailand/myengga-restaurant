# 기존 Windows 프린터 대기열 직접 연결

## 조사·변경 계획 (구현 전)

현재 `dist/slip-print.mjs` openRasterSlip은 Chrome window.print를 호출한다. 사용자 시험에서 기존 BIXOLON SRP-330II/USB001은 POS에서 출력되지만 우리 브라우저 출력은 Windows 오류가 발생한다. 기존 POS의 내부 전송 방식과 Windows 오류 코드는 확인하지 못했다. 이전 브라우저 수정으로 물리 출력이 해결되지 않았다.

`docs/handoff/myeongga-kitchen-print-handoff.md`의 ERP 인쇄도 브라우저 방식이다. `server/kitchen-print.mjs`는 별도 M31 Print 장치용 주방 대기열이므로 번역·문구를 임의로 주방 업무·DB 기록에 넣지 않는다.

추가할 것:

- `tools/windows-pos-printer/`: Windows 로컬 연결 프로그램. 기존 큐에 RAW ESC/POS 이미지 데이터만 WritePrinter로 제출한다. 드라이버·프린터 등록·포트·기본값·기존 작업은 변경하지 않는다. Chrome을 설치하거나 보안 정책·방화벽을 바꾸지 않는다.
- 127.0.0.1 전용 HTTP, 명가 도메인만 허용, 기기별 임의 토큰으로 연결. 토큰은 매장 PC와 해당 브라우저에만 저장하며 로그·코드·배포본에 넣지 않는다. 임의 RAW 명령을 받지 않고 크기 제한된 흑백 비트맵만 받는다. 돈통·커팅·영구 설정 명령은 전송하지 않는다.
- `dist/pos-printer-client.mjs`: 기기 연결 및 제출. 연결한 기기에서만 Windows 직접 인쇄를 사용한다. 미연결 기기는 기존 브라우저 인쇄 유지. 전송 실패·불확실 시 브라우저로 자동 재출력하지 않는다.
- 번역·문구 인쇄에서 같은 연결을 재사용. 사이트·운영 DB 및 주방·세무 문서는 변경하지 않는다.
- 설치 프로그램으로 시스템을 바꾸지 않고 공식 Node 런타임을 별도 폴더에 내려받아 실행한다. Windows 실행·Chrome 로컬 연결 허용은 현장에서 한 번 필요하다. 실행되지 않은 연결부를 웹 배포만으로 활성화할 수는 없다.

검증: HTTP 인증·Origin/Host·본문 제한·중복 전송·오류 처리·래스터 형식 및 브라우저 mock 전송. 실제 WritePrinter/USB 출력은 Windows 장비가 없어 별도 현장 검증 항목이다. 프린터 제출 성공과 종이 출력 성공은 구분한다.

## 구현·검증 기록

- Windows 연결부와 사이트의 ‘프린터 연결’ 항목을 구현했다. 연결된 브라우저는 window.print 대신 이 PC의 loopback 연결로 전송한다. 미연결 브라우저의 기존 인쇄는 유지한다. 전송 오류 뒤 자동 재출력·브라우저 fallback은 없다.
- 서버는 사이트별 Origin과 정확한 loopback Host, Bearer 토큰, 크기·행 수·이진 형식·중복 job ID를 검사한다. 데이터로 보낼 수 있는 것은 흑백 비트맵뿐이며 ESC/POS 이미지/급지 명령은 코드에서 만든다.
- Windows OpenPrinter/StartDocPrinter/WritePrinter로 기존 큐에 제출한다. GetJob은 본인이 제출한 job ID만 조회한다. 상태 플래그에 오류·오프라인·용지 없음·개입 필요가 있으면 사이트에 대기열 오류를 표시한다. 제출 성공이나 작업이 사라졌다는 사실만으로 물리 출력을 확정하지 않는다.
- 로컬 보안 테스트 9개와 기존 번역·문구 관련 테스트를 합쳐 26개 통과. 정상 제출·대기열 오류·네트워크 단절 브라우저 모의 응답 시험 통과. 연결 토큰은 URL fragment에서 삭제하고 서버로 보내지 않는다.
- 공식 GitHub PowerShell 7.7.1 macOS 검사 런타임을 임시 폴더에서만 실행했다. 공식 SHA-256 일치 확인. 시작 명령/PowerShell 소스 문법 분석 및 native C# 컴파일 통과. Windows API는 호출하지 않았다. Windows PowerShell 5.1에서의 실행은 별도 확인이 필요하다.
- 공식 Node.js v22.24.0 x86/x64/arm64 Windows 실행 파일 URL·SHA-256을 고정했다. 최초 실행 시 별도 runtime 폴더에만 내려받는다. 설치 프로그램·PATH·레지스트리·드라이버·서비스·방화벽·시작프로그램·ExecutionPolicy 변경은 없다. 회사 보안 정책이 실행을 막으면 보호를 끄지 않고 중단한다.
- scripts/package-pos-printer.mjs는 7개 소스 파일만 ZIP으로 묶는다. 토큰·runtime·설정·운영 데이터는 패키지에 포함하지 않는다. ZIP CRC 확인 완료.

### 실제로 남은 확인

매장 Windows와 USB 프린터에는 직접 접근하지 못했다. 따라서 실제 종이 출력 성공은 아직 확인하지 못했으며 이 패키지를 실행했다고 기존 Windows 오류가 반드시 해결된다고 보장하지 않는다. 기존 POS가 동일 장치에 직접 통신할 수 있으므로 동시 출력 시 순서·충돌도 현장에서 확인해야 한다.

매장 PC에서 ZIP 압축을 풀고 Start-Myeongga-Print.cmd를 실행한 뒤, http://127.0.0.1:17847/setup 의 ‘명가 사이트에 연결’을 한 번 누른다. Chrome의 로컬 네트워크 권한은 사용자가 직접 승인한다. 그 뒤 사이트의 기존 인쇄 버튼을 사용한다. 실행 창을 닫으면 연결부는 정지하며 기존 POS 설정은 그대로 유지된다.

### 근거

- Microsoft WritePrinter: https://learn.microsoft.com/en-us/windows/win32/printdocs/writeprinter
- Chrome 로컬 연결 권한: https://developer.chrome.com/blog/local-network-access
- 공식 Node 배포 해시: https://nodejs.org/dist/v22.24.0/SHASUMS256.txt

공통 관리자 HTML과 admin.js는 변경하지 않았다. 초기 검사에서 스크립트 URL만 바꾼 것도 기존 전체 화면 대비 증거를 무효화하므로 불필요한 HTML 변경을 되돌렸다. 번역·문구 인쇄 내부의 연결 모듈 import 경로에만 별도 버전을 붙였고, 공통 관리자 HTML/스타일/색 토큰은 기존 검증본을 유지한다.

## 최종 검사

전체 테스트 336개 통과, 실패 0. 이후 잘못된 URL 처리 보완은 연결부 9개 테스트로 추가 확인했다. 배포 사전 검사 통과. 실제 loopback HTTP 서버에서도 Origin/토큰 인증, preflight, 동일 job 중복 제출 방지를 모의 native 함수로 확인했다. Windows 대기열·물리 출력의 검증을 대신하지 않는다.

기존 공통 관리자 화면 대비 증거와 소스 해시는 유지했다. 별도 인쇄 연결 UI는 기존 스타일과 번역을 재사용한다. 설치/개발용 PowerShell 검사 런타임은 임시 폴더에만 있으며 배포 패키지에 포함하지 않았다.
