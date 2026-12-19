# 관리자 번역 · 문구 인쇄 · 2026-12-19

M31 ERP(gmp.m31.app)의 Translate와 Print(`factory/text-print`)를 명가 관리자에 옮겼다. 새 DB·R2·Worker와 마이그레이션은 없다. **아직 배포하지 않았다.**

## 번역 (관리자 → 주문 관리 → 번역)

- 언어쌍(예: 한국어 ↔ ไทย)을 고르고 두 언어 중 아무 언어로 입력하면 다른 언어로 번역한다. 한 번에 3,000자, Ctrl/⌘+Enter.
- 언어쌍 관리: 추가·삭제. 기본값은 မြန်မာ ↔ ไทย(ERP와 같음)과 한국어 ↔ ไทย. 최소 한 개는 남는다.
- 말할 언어를 고르고 음성 입력(최대 30초). 읽어 주기(600자)와 중지. 복사, 80mm 인쇄.
- 최근 100건: 읽어 주기·다시 열기·인쇄·삭제·새로고침. 다시 열면 그 기록의 언어쌍과 말할 언어도 함께 바뀐다(삭제한 언어쌍의 기록도 가능).
- ERP와 다른 점: GMP 회사 용어 검색은 명가와 관련이 없어 제외했다. 음성 입력은 모든 언어를 Gemini로 인식한다(ERP는 일부 언어에 브라우저 인식을 쓴다).

## 문구 인쇄 (관리자 → 주문 관리 → 문구 인쇄)

- 글을 붙여 넣고 80mm 용지에 그대로 인쇄한다. 용지 길이는 내용에 맞춰 늘어난다. AI와 키가 필요 없다.
- 최근 100건은 ERP와 같이 **그 기기의 브라우저에만** 저장한다.

## Gemini API 키 (관리자 → 사이트 설정 → 번역 · Google Gemini)

- 저장할 때 Google에 키가 유효한지 먼저 확인한다. 거절된 키는 저장하지 않는다. Google 사용량 제한(429)으로 확인하지 못한 키는 저장하되 화면에 '아직 확인하지 못했습니다'로 구분해 표시한다.
- 예약 이메일 키와 같은 방식으로 `ACCOUNTS_SESSION_WRAP_KEY`로 암호화해 `documents`의 `private-gemini`에 저장한다. 화면·API로 다시 내보내지 않으며 백업에서 제외한다. 백업 복원 후에는 키를 다시 확인한다.
- 설정에 저장한 키가 Worker secret `GEMINI_API_KEY`보다 우선한다. secret은 없어도 된다.

## 구조

| 파일 | 역할 |
|---|---|
| `server/translate.mjs` | `/api/admin/translate`, `/api/admin/gemini-connection`. 관리자 세션 필요, 번역·음성은 10분에 60회 제한 |
| `server/mail-secret.mjs`, `server/dal.mjs` | 이메일·Gemini 키 암호화 저장 |
| `dist/gemini-settings.mjs` | 설정 화면의 키 입력칸 |
| `dist/translate-admin.mjs`, `.css` | 번역 화면 |
| `dist/text-print-admin.mjs` | 문구 인쇄 화면과 브라우저 기록 |
| `dist/translate-audio.mjs`, `translate-languages.mjs`, `translate-words.mjs` | 음성 변환, 언어, 관리자 문구(KO/EN/TH) |

- 번역 기록은 `pos_records`의 `translation`, 언어쌍은 `translation_pairs`. 삭제는 소프트 삭제이고 암호화 백업에 포함된다. 백업 화면의 복원 대상에는 넣지 않았다.
- 모델: `gemini-3.8-flash`(실패 시 `gemini-3.5-flash-lite`), 읽어 주기 `gemini-3.8-flash-tts`(`store:false`).
- `/admin` 화면에만 `microphone=(self)`를 허용했다.
- `GEMINI_LOCAL_ORIGIN`은 `LOCAL_ADMIN=true`인 로컬 확인용이며 운영에서는 무시된다.

## 프린터: ZY808 (80mm)

- 두 인쇄물 모두 본문을 72mm 안(글자 폭 70mm)에 가운데로 배치한다.
- ZY808 사양서와 실물 출력은 확인하지 못했다. 실물에서 좌우 잘림과 길이를 확인한다.
- 설정: ZY808을 기본 프린터로, 80mm 롤, 배율 100%, 여백 없음, 머리글·바닥글 끄기.

## 배포 후 할 일

1. 관리자 사이트 설정에서 Gemini API 키를 등록한다(소유자가 직접).
2. 번역·음성 입력·읽어 주기를 한 번씩, ZY808로 문구 한 장을 확인한다.

## 확인 범위

- 로컬 브라우저: 키 없음·잘못된 키·정상 키, 양방향 번역, 언어쌍 추가·중복·삭제, 음성 입력, 읽어 주기·중지, 기록, KO/EN/TH, 390px. 문구 인쇄는 빈 입력·짧은 글·12줄·재인쇄·팝업 차단·삭제.
- 색 대비: 14개 화면 × 화이트·블랙 28조합 (`docs/previews/translate/contrast.json`). 미달 0. 사이트 설정 블랙 테마의 `입력 필요` 글씨를 2.555:1에서 9.652:1로 고치고 사이트 설정 화면을 두 테마로 다시 측정했다.
- **Gemini 응답은 로컬 대역으로 확인했다.** 실제 번역 품질, 실제 음성, 실물 마이크, 실물 출력은 확인하지 않았다.
