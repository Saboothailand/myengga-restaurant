# 명가 관리자 5차 다듬기 결과

2026-12-12 · 커밋만 진행. push·배포하지 않음.

## 조사 및 변경

수정 전에 관련 파일·함수와 변경 계획을 채팅으로 보고했다.

| 항목 | 파일·함수 | 변경 내용 | 언어 |
| --- | --- | --- | --- |
| 1 출퇴근 자동 채움 | dist/attendance.html, dist/attendance-self.mjs: 초기화, clearCredentials(), submit | 비밀번호 new-password, 직원번호 autocomplete off·전용 name/id·numeric 키패드. 초기 진입·pageshow·visible 복귀 때 두 칸 비우기. 기존 punch API payload와 3초 복귀 유지. | 기존 KO/TH/EN/MY 유지 |
| 2 배달 설정 길이 | dist/delivery-admin.mjs: settings(), dist/admin.css | 채널 설정은 상단 유지. 메뉴를 선택·메뉴명·판매·품절·채널 가격 표로 변경. 카탈로그 분류 탭, 이름 검색, 현재 목록 선택, 선택 메뉴 판매/판매 안 함/선택 해제. 목록 높이 제한과 내부 스크롤. | KO/EN/TH, 새 문구 admin-translations.mjs |
| 3 내부 확인 문구 | dist/delivery-admin.mjs: settings(), dist/admin-translations.mjs | 수수료 VAT 미선택 라벨을 미확인 / Not set / ยังไม่ระบุ로 변경. 저장값 null 유지. | KO/EN/TH |
| 4 직원 사용 언어 | dist/hr-admin.mjs: employeeEditor(), dist/admin-translations.mjs | 직원 언어 옵션 my의 라벨을 미얀마어 / Myanmar / เมียนมา로 변경. 저장 코드 my 유지. | KO/EN/TH |

서버 API·DB·테이블·마이그레이션 변경 없음. delivery-channels 저장 구조 유지. kitchen 로그인 변경 없음.

### 내부 확인 문구 검색 결과

변경 전 화면 사용처는 배달 채널 설정의 수수료 VAT 미선택 옵션 한 곳과 해당 번역 사전이었다. 변경 후 dist 런타임 파일에서 `사장님 확인` 검색 결과 0건. 과거 보고서의 사장님 확인 목록은 이력으로 보존한다.

## 검증

- node --check: delivery-admin.mjs, attendance-self.mjs, admin-translations.mjs 통과.
- node --test test-third-admin-review.mjs test-fifth-admin-polish.mjs: 9개 통과, 실패 0.
- 추가 테스트는 초기/복귀 입력 삭제, 기존 출퇴근 전송 payload 유지, 필터 전환 후 선택 메뉴 일괄 판매 변경, 가격·품절·다른 채널·원본 config 보존, null VAT 유지, 3개 언어 라벨을 검증한다.
- git diff --check 통과.

### 실제 브라우저 확인과 한계

로컬 http://localhost:8147 에서 ChatGPT 내장 브라우저로 확인했다. 운영 데이터는 저장하지 않았다.

- /attendance 두 칸 초기값 비어 있음. 직원번호 임시 입력 후 새로고침 시 두 칸 비어 있음. DOM에서 직원번호 autocomplete=off, 비밀번호 autocomplete=new-password와 변경 name 확인.
- 관리자 주문 → 배달 주문 → 채널 설정: 표·분류·검색·일괄 판매 변경 확인. 메뉴 목록은 현재 뷰포트에서 높이 571px 안에 스크롤되며, 내용 높이 6316px. 검색 ‘육회’와 소고기 분류를 조합해 1행 표시, 선택 후 판매 안 함 체크 반영 확인. 저장하지 않고 닫음.
- 직원 추가창 한국어 사용 언어 옵션에 ‘미얀마어’ 표시 확인. 저장하지 않고 닫음.
- **요청한 ‘Chrome에 실제 저장된 로그인으로 자동 채움 재현’은 미검증**이다. 네이티브 Google Chrome 연결을 앱 이름과 번들 ID로 두 차례 시도했으나 모두 응답 시간 초과로 연결하지 못했다. 내장 브라우저 확인은 Chrome 비밀번호 관리자 검증을 대체하지 않는다. 새 Chrome 비밀번호를 임의로 저장하거나 운영에 배포하지 않았다. 운영 배포 후 저장된 관리자 로그인이 있는 Chrome에서 최종 재확인이 필요하다.

## 후속 대화: 손님 요청 옵션

사장님 의도는 일반적인 식당 표현으로 단순하게 선택하는 것이다. 안 맵게, 덜 짜게, 고기 빼기, 해산물 빼기, 소스 따로, 고수 빼기, 빨리 제공, 아이용 등 자주 쓰는 버튼과 자유 메모를 중심으로 제안했다. 알레르기·할랄·채식은 직원 확인용 요청으로 표시하는 정도로 정리했다. 이 대화에서 요청 옵션 시스템 구현은 진행하지 않았다.

## 후속 승인 및 아이 동반 요청 추가

사장님이 아이 동반 요청 포함과 push·배포를 후속 승인했다. 위 미배포 표시는 최초 커밋 시점 기록이다.

- dist/menu-requests.mjs: familyRequests 6개를 KO/TH/EN/MY로 추가. 유아 의자, 어린이 식기, 아이 음식 먼저, 안 맵게, 덜 뜨겁게, 잘게 잘라 주세요.
- server/pos-catalog.mjs: 주문 시 기존 메뉴 요청에 가족 요청을 중복 없이 합친다. 음료·주류에는 앞의 서비스 요청 3개만 제공한다. 저장된 메뉴 설정과 기존 요청 이름은 덮어쓰지 않는다. 관리자는 기존 요청 preset에서도 추가할 수 있다.
- 기존 주문/배달 체크박스와 주방 티켓 requestOptions snapshot을 사용한다. DB 컬럼·가격·결제·인쇄 시점 변경 없음.
- test-family-requests.mjs: 사용자 지정 옵션 보존, 중복 제거, 음료 구분, 실제 격리 checkout 저장, 주방 티켓 4개 언어 포함 2개 테스트 통과.
- 배포된 소스·Worker 버전과 운영 검증은 후속 배포 기록에 남긴다.
