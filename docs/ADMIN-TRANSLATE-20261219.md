# 관리자 번역 · 문구 인쇄 · 2026-12-19

M31 ERP의 Translate와 Print(`factory/text-print`) 기능을 명가 관리자에 옮겼다. 새 DB·R2·Worker는 만들지 않는다. **아직 배포하지 않았다.**

## 기능 (관리자 → 주문 관리 → 번역)

- 글자 번역: 한국어·태국어·영어·미얀마어·일본어·중국어·크메르어. 입력 언어 자동 감지, 한 번에 3,000자.
- 음성 입력: 최대 30초. 브라우저에서 16kHz WAV로 바꿔 보낸다. 말할 언어를 먼저 고른다.
- 읽어 주기: 600자까지. 복사, 80mm 인쇄, 최근 50건 기록과 삭제.
- ERP의 언어쌍 관리 화면은 옮기지 않았다. 입력/번역 언어를 바로 고르는 방식으로 대신한다.
- ERP의 회사 용어 검색(GMP 문서)은 명가와 관련이 없어 제외했다.

## 문구 인쇄 (관리자 → 주문 관리 → 문구 인쇄)

- 입력한 글을 80mm 용지에 그대로 인쇄한다. 용지 길이는 내용에 맞춰 늘어난다. Ctrl/⌘+Enter로도 인쇄한다.
- 최근 100건을 다시 열기·재인쇄·삭제할 수 있다. ERP와 같이 **그 기기의 브라우저에만** 저장하며 DB와 백업에는 들어가지 않는다.
- AI를 쓰지 않으므로 Gemini 키 없이 동작한다.

## 프린터: ZY808 (80mm)

- 두 인쇄물 모두 본문을 72mm 안(여백을 뺀 글자 폭 70mm)에 가운데로 배치한다. 80mm 영수증 프린터의 일반적인 인쇄 폭이 72mm이기 때문이다.
- ZY808 자체 사양서와 실물 출력은 확인하지 못했다. 배포 전 실물에서 좌우 잘림, 짧은 글·긴 글 길이, 커팅을 확인한다.
- 설정: ZY808을 기본 프린터로, 용지 80mm 롤, 배율 100%, 여백 없음, 머리글·바닥글 끄기.

## 구조

| 파일 | 역할 |
|---|---|
| `server/translate.mjs` | `/api/admin/translate`. 관리자 세션 필요, 10분에 60회 제한 |
| `dist/translate-admin.mjs`, `.css` | 화면 |
| `dist/text-print-admin.mjs` | 문구 인쇄 화면과 브라우저 기록 |
| `dist/translate-audio.mjs`, `translate-languages.mjs`, `translate-words.mjs` | 음성 변환, 언어 목록, 관리자 문구(KO/EN/TH) |

- 기록: 기존 `pos_records`의 `kind='translation'`. 마이그레이션 없음. 삭제는 소프트 삭제이며 암호화 백업에 포함된다. 백업 화면의 복원 대상에는 넣지 않았다.
- 모델: 번역·음성 인식 `gemini-3.8-flash`(실패 시 `gemini-3.5-flash-lite`), 읽어 주기 `gemini-3.8-flash-tts`(`store:false`).
- `/admin` 화면에만 `microphone=(self)`를 허용했다. 다른 화면은 계속 막는다.
- `GEMINI_LOCAL_ORIGIN`은 `LOCAL_ADMIN=true`인 로컬 확인용이며 운영에서는 무시된다.

## 배포 전에 할 일

1. Gemini 키 등록(값은 직접 입력): `node scripts/wrangler.mjs secret put GEMINI_API_KEY --config wrangler.json`
2. `npm run deploy:check` → 승인 후 `npm run deploy`
3. 운영에서 실제 번역·음성 입력·읽어 주기를 한 번씩 확인

키가 없으면 안내만 보이고 번역 버튼이 비활성이다. 다른 기능에는 영향이 없다.

## 확인 범위

- 로컬 브라우저: 번역, 기록, 삭제, 언어 바꾸기, 녹음→인식, 읽어 주기 호출, KO/EN/TH 문구, 390px 화면. 문구 인쇄는 빈 입력·짧은 글·12줄 글·재인쇄·팝업 차단·삭제.
- 색 대비: 관리자 10개 화면과 번역·문구 인쇄 화면을 화이트·블랙 24조합으로 다시 측정, 기준 미달 0 (`docs/previews/translate/contrast.json`).
- **Gemini 응답은 로컬 대역으로 확인했다.** 실제 번역 품질, 실제 음성, 실물 마이크, 실물 80mm 출력은 확인하지 않았다.
