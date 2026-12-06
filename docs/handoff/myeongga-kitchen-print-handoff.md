# 명가 주방 주문서 — M31 80mm 인쇄 인계

작성: 2026-12-06  
출처 레포: M31 ERP (`src/app/dashboard/factory/translate`, `product-name`, `src/components/label/PackingBoxXprinterPanel.tsx`)  
받는 쪽: 명가 레포의 Codex. 이 문서만으로 구현한다. M31 레포는 보지 않는다.

## 사장님이 정한 방향

- 명가 주방 주문서 인쇄는 **PC(2in1 노트북) + Xprinter 80mm(USB, OS 프린터로 설치)** 방식으로 먼저 만든다.
- 인쇄 방식은 M31과 같은 **80mm HTML + 브라우저 인쇄**. 주방 PC의 크롬은 `--kiosk-printing` 으로 실행해 인쇄 창 없이 자동 인쇄한다.
- 주문서 언어: **한국어, 태국어, 영어, 미얀마어** (메뉴 한 줄마다 4개 언어를 쌓아서 인쇄).
- 손님 메모 번역 인쇄는 나중에 한다(이번 범위 아님).
- 나중에 Epson TM-m30III Server Direct Print로 바꿀 수 있게, 인쇄 화면(HTML 만들기)과 데이터(주문·인쇄 상태)는 분리해 둔다.

---

## 1. 요약

M31의 80mm 인쇄는 프린터 SDK가 없다. ESC/POS, WebUSB, 시리얼, 포트 9100, QZ Tray는 이 세 화면에 없다. `package.json` 에도 `escpos` 계열 패키지가 없다.

동작은 한 가지다.

1. 브라우저가 80mm용 HTML 문자열을 만든다.
2. `window.open` 으로 빈 창(또는 Blob URL)을 연다.
3. 그 문서에 HTML을 넣는다.
4. `window.print()` 를 호출한다.
5. OS 인쇄 대화상자에서 사람이 Xprinter를 고른다. 코드는 프린터 이름을 지정하지 않는다.

Translate는 300ms 뒤 바로 `print()` 한다. Product Name은 600ms 뒤 `print()` 한다. Packing Box는 미리보기 창만 열고, 그 안의 **Print Now** 버튼이 `window.print()` 를 호출한다. 세 화면 모두 커팅 명령은 보내지 않는다. OS/드라이버가 롤을 얼마나 내보낼지는 코드 밖에 있다.

주방 주문서용 “메뉴 4개 언어를 쌓는” 레이아웃은 M31에 없다. 가져올 것은 **용지 박스(`@page { size: 80mm auto; margin: 0 }`)** 와 **브라우저 인쇄 절차**다.

---

## 2. 원본 코드

### 2.1 Translate `handlePrint`

`textLooksMyanmar` 만 인쇄 폰트 선택에 쓴다. `textLooksKorean`, `textLooksThai` 는 이 함수가 호출하지 않는다. 정의는 2.2에 있다.

본문 Print 버튼 두 개는 `targetLang` 을 넘기지 않는다. 이력 인쇄만 넘긴다.

원본: `src/app/dashboard/factory/translate/page.tsx` 192–214

```tsx
  const handlePrint = (input: string, output: string, targetLang?: string) => {
    const useMyanmarFont = targetLang === 'my' || textLooksMyanmar(output)
    const fontFamily = useMyanmarFont
      ? "'Noto Sans Myanmar', 'Padauk', Arial, sans-serif"
      : 'Arial, sans-serif'
    const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><style>
  @page { margin: 0; size: 80mm auto; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: 80mm; font-family: ${fontFamily}; padding: 4mm; color: #000; }
  .label-input { font-size: 11pt; font-weight: 900; border-bottom: 2px solid #000; padding-bottom: 3mm; margin-bottom: 3mm; }
  .label-output { font-size: 13pt; font-weight: 900; line-height: 1.6; word-break: break-word; }
</style></head><body>
  <div class="label-input">${input.replace(/\n/g, '<br>')}</div>
  <div class="label-output">${output.replace(/\n/g, '<br>')}</div>
</body></html>`
    const win = window.open('', '_blank', 'width=400,height=300')
    if (!win) return
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => { win.print(); win.close() }, 300)
  }
```

원본: `src/app/dashboard/factory/translate/page.tsx` 409–415, 431–432, 497–499

```tsx
onClick={() => handlePrint(inputText, outputText)}
```

```tsx
onClick={() => handlePrint(inputText, outputText)}
```

```tsx
onClick={() => handlePrint(item.input_text, item.output_text, item.target_lang ?? undefined)}
```

인쇄 HTML에는 `<link>` 도 `@font-face` 도 없다. `& < >` 이스케이프도 없다. 줄바꿈만 `<br>` 로 바꾼다.

### 2.2 `languages.ts` 전체

원본: `src/lib/translate/languages.ts` 1–80

```ts
export interface TranslateLanguage {
  code: string
  nameEn: string
  flag: string
}

export const TRANSLATE_LANGUAGES: readonly TranslateLanguage[] = [
  { code: 'th', nameEn: 'Thai', flag: '🇹🇭' },
  { code: 'en', nameEn: 'English', flag: '🇬🇧' },
  { code: 'ko', nameEn: 'Korean', flag: '🇰🇷' },
  { code: 'my', nameEn: 'Myanmar', flag: '🇲🇲' },
  { code: 'ja', nameEn: 'Japanese', flag: '🇯🇵' },
  { code: 'zh', nameEn: 'Chinese', flag: '🇨🇳' },
  { code: 'km', nameEn: 'Khmer', flag: '🇰🇭' },
] as const

const BY_CODE = new Map(TRANSLATE_LANGUAGES.map((l) => [l.code, l]))

export function getTranslateLanguage(code: string): TranslateLanguage | undefined {
  return BY_CODE.get(code)
}

export function translateLanguageName(code: string): string {
  return getTranslateLanguage(code)?.nameEn ?? code.toUpperCase()
}

export function pairLabelEn(sourceLang: string, targetLang: string, custom?: string | null): string {
  if (custom?.trim()) return custom.trim()
  return `${translateLanguageName(sourceLang)} → ${translateLanguageName(targetLang)}`
}

export function pairLabelWithFlags(
  sourceLang: string,
  targetLang: string,
  bidirectional = false,
): string {
  const src = getTranslateLanguage(sourceLang)
  const tgt = getTranslateLanguage(targetLang)
  const a = src ? `${src.flag} ${src.nameEn}` : sourceLang
  const b = tgt ? `${tgt.flag} ${tgt.nameEn}` : targetLang
  const sep = bidirectional ? ' ↔ ' : ' → '
  return `${a}${sep}${b}`
}

export function pairLabelEnBidirectional(
  langA: string,
  langB: string,
  custom?: string | null,
): string {
  if (custom?.trim()) return custom.trim()
  return `${translateLanguageName(langA)} ↔ ${translateLanguageName(langB)}`
}

/** Detect Myanmar Unicode block for print font / output hints */
export function textLooksMyanmar(text: string): boolean {
  return /[\u1000-\u109F]/.test(text)
}

export function textLooksThai(text: string): boolean {
  return /[\u0E00-\u0E7F]/.test(text)
}

export function textLooksKorean(text: string): boolean {
  return /[\uAC00-\uD7AF\u1100-\u11FF]/.test(text)
}

/** Guess spoken language of translation output for TTS */
export function inferTranslateOutputLang(
  text: string,
  langA: string,
  langB: string,
): string {
  if (textLooksMyanmar(text)) return 'my'
  if (textLooksThai(text)) return 'th'
  if (textLooksKorean(text)) return 'ko'
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh'
  if (/[\u1780-\u17FF]/.test(text)) return 'km'
  if (/^[A-Za-z0-9\s.,!?'"-]+$/.test(text.trim())) return 'en'
  return langB
}
```

명가 주문서에 필요한 것은 `textLooksMyanmar` / `textLooksThai` / `textLooksKorean` 의 유니코드 범위뿐이다. 언어쌍 라벨 함수와 Gemini TTS용 `inferTranslateOutputLang` 은 가져가지 않는다.

### 2.3 Product Name — XPrinter HTML과 `openPrint`

이 화면만 코드 주석으로 “XPrinter에서 된다”고 적혀 있다. 1매는 HTML을 그대로 인쇄한다. 2매 이상은 `body` 스타일을 `.lbl` 로 옮겨 반복한다. 감열 프린터가 본문 스타일을 공유하면 첫 장만 그린다는 주석이 있다.

원본: `src/app/dashboard/factory/product-name/page.tsx` 765–821 (`handlePrintFinished` 전체)

```tsx
  function handlePrintFinished() {
    const category    = selectedCatObj?.label ?? '—'
    const product     = stripBrand(selectedProd?.name_en) || selectedProd?.name_th || '—'
    const quantity    = qty ? `${qty} ${unit}` : '—'
    const productCode = selectedProd?.product_code ?? ''
    const dateStr     = labelDate ? formatDateDisplay(labelDate) : ''
    const custLine    = customerName.trim()

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700;800;900&display=swap');
  @page { margin: 0; size: 80mm auto; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 100%; background: #fff; color: #000;
    font-family: 'Sarabun', 'TH Sarabun New', 'Angsana New', Arial, sans-serif;
    padding: 3mm 3mm 4mm 3mm; text-align: center;
  }
  .header {
    font-size: 8pt; font-weight: 700; color: #555;
    text-transform: uppercase; letter-spacing: 0.06em;
    border-bottom: 1.5px solid #000; padding-bottom: 2mm; margin-bottom: 2.5mm;
  }
  .field-label {
    font-size: 7pt; font-weight: 700; color: #999;
    text-transform: uppercase; letter-spacing: 0.1em;
    margin-bottom: 0.5mm; margin-top: 2mm;
  }
  .field-value { font-size: 18pt; font-weight: 900; color: #000; line-height: 1.2; word-break: break-word; }
  .field-value.qty { font-size: 36pt; letter-spacing: -0.02em; }
  .field-value.date { font-size: 13pt; font-weight: 700; color: #444; }
  .code { font-size: 8.5pt; color: #777; margin-top: 0.5mm; }
  .divider { border: none; border-top: 1px dashed #ccc; margin: 2mm 0; }
</style>
</head>
<body>
  <div class="header">Product Name Label</div>
  <div class="field-label">Category</div>
  <div class="field-value">${category}</div>
  <hr class="divider">
  <div class="field-label">Product</div>
  <div class="field-value">${product}</div>
  ${productCode ? `<div class="code">${productCode}</div>` : ''}
  <hr class="divider">
  <div class="field-label">Quantity</div>
  <div class="field-value qty">${quantity}</div>
  ${custLine ? `<hr class="divider"><div class="field-label">Customer</div><div class="field-value date">${custLine}</div>` : ''}
  ${dateStr ? `<hr class="divider"><div class="field-label">Date</div><div class="field-value date">${dateStr}</div>` : ''}
</body>
</html>`

    openPrint(html)
  }
```

원본: `src/app/dashboard/factory/product-name/page.tsx` 823–884 (`handlePrintManual` 전체)

```tsx
  function handlePrintManual() {
    const category = manualCategory.trim() || '—'
    const product  = manualProduct.trim() || '—'
    const quantity = manualQty.trim() ? `${manualQty.trim()} ${manualUnit}` : '—'
    const dateStr  = labelDate ? formatDateDisplay(labelDate) : ''
    const custLine = customerName.trim()

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700;800;900&display=swap');
  @page { margin: 0; size: 80mm auto; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 100%; background: #fff; color: #000;
    font-family: 'Sarabun', 'TH Sarabun New', 'Angsana New', Arial, sans-serif;
    padding: 3mm 3mm 4mm 3mm; text-align: center;
  }
  .header {
    font-size: 8pt; font-weight: 700; color: #555;
    text-transform: uppercase; letter-spacing: 0.06em;
    border-bottom: 1.5px solid #000; padding-bottom: 2mm; margin-bottom: 2.5mm;
  }
  .badge {
    display: inline-block; font-size: 7.5pt; font-weight: 700;
    background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1;
    border-radius: 3px; padding: 0.5mm 1.5mm; margin-bottom: 1mm;
    text-transform: uppercase; letter-spacing: 0.06em;
  }
  .field-label {
    font-size: 7pt; font-weight: 700; color: #999;
    text-transform: uppercase; letter-spacing: 0.1em;
    margin-bottom: 0.5mm; margin-top: 2mm;
  }
  .field-value { font-size: 18pt; font-weight: 900; color: #000; line-height: 1.2; word-break: break-word; }
  .field-value.qty { font-size: 36pt; letter-spacing: -0.02em; }
  .field-value.date { font-size: 13pt; font-weight: 700; color: #444; }
  .divider { border: none; border-top: 1px dashed #ccc; margin: 2mm 0; }
</style>
</head>
<body>
  <div class="header">Product Name Label</div>
  <div class="badge">Manual</div>
  <div class="field-label">Category</div>
  <div class="field-value">${category}</div>
  <hr class="divider">
  <div class="field-label">Product</div>
  <div class="field-value">${product}</div>
  <hr class="divider">
  <div class="field-label">Quantity</div>
  <div class="field-value qty">${quantity}</div>
  ${custLine ? `<hr class="divider"><div class="field-label">Customer</div><div class="field-value date">${custLine}</div>` : ''}
  ${dateStr ? `<hr class="divider"><div class="field-label">Date</div><div class="field-value date">${dateStr}</div>` : ''}
</body>
</html>`

    openPrint(html)
  }
```

원본: `src/app/dashboard/factory/product-name/page.tsx` 886–954 (`handlePrintRawMaterial` 전체)

```tsx
  function handlePrintRawMaterial() {
    const catName  = selectedRmCat ? `${selectedRmCat.name_en}${selectedRmCat.name_th ? ' · ' + selectedRmCat.name_th : ''}` : '—'
    const rmName   = selectedRmItem?.name ?? '—'
    const rmCode   = selectedRmItem?.code ?? ''
    const lotNo    = fullRmLot || '—'
    const capacity = rmCapacity ? `${rmCapacity} Kg` : '—'
    const dateStr  = labelDate ? formatDateDisplay(labelDate) : ''

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700;800;900&display=swap');
  @page { margin: 0; size: 80mm auto; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 100%; background: #fff; color: #000;
    font-family: 'Sarabun', 'TH Sarabun New', 'Angsana New', Arial, sans-serif;
    padding: 3mm 3mm 4mm 3mm; text-align: center;
  }
  .header {
    font-size: 8pt; font-weight: 700; color: #555;
    text-transform: uppercase; letter-spacing: 0.06em;
    border-bottom: 1.5px solid #000; padding-bottom: 2mm; margin-bottom: 2.5mm;
  }
  .field-label {
    font-size: 7pt; font-weight: 700; color: #999;
    text-transform: uppercase; letter-spacing: 0.1em;
    margin-bottom: 0.5mm; margin-top: 2mm;
  }
  .field-value { font-size: 18pt; font-weight: 900; color: #000; line-height: 1.2; word-break: break-word; }
  .field-value.lot { font-size: 22pt; letter-spacing: 0.04em; font-family: 'Courier New', monospace; }
  .field-value.cap { font-size: 36pt; letter-spacing: -0.02em; }
  .field-value.date { font-size: 13pt; font-weight: 700; color: #444; }
  .code { font-size: 8.5pt; color: #777; margin-top: 0.5mm; }
  .badge {
    display: inline-block; font-size: 7.5pt; font-weight: 700;
    background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0;
    border-radius: 3px; padding: 0.5mm 1.5mm; margin-bottom: 1mm;
    text-transform: uppercase; letter-spacing: 0.06em;
  }
  .divider { border: none; border-top: 1px dashed #ccc; margin: 2mm 0; }
</style>
</head>
<body>
  <div class="header">Raw Material Label</div>
  <div class="badge">RAW MATERIAL</div>
  <div class="field-label">RM-Lot</div>
  <div class="field-value lot">${lotNo}</div>
  <hr class="divider">
  <div class="field-label">Category</div>
  <div class="field-value" style="font-size:13pt">${catName}</div>
  <hr class="divider">
  <div class="field-label">Material Name</div>
  <div class="field-value">${rmName}</div>
  ${rmCode ? `<div class="code">${rmCode}</div>` : ''}
  <hr class="divider">
  <div class="field-label">Capacity</div>
  <div class="field-value cap">${capacity}</div>
  ${customerName.trim() ? `<hr class="divider"><div class="field-label">Customer</div><div class="field-value date">${customerName.trim()}</div>` : ''}
  ${dateStr ? `<hr class="divider"><div class="field-label">Date</div><div class="field-value date">${dateStr}</div>` : ''}
</body>
</html>`

    openPrint(html)
  }
```

원본: `src/app/dashboard/factory/product-name/page.tsx` 956–1013 (`openPrint` 전체)

```tsx
  function openPrint(html: string) {
    const n = Math.max(1, labelCopies)

    let printHtml: string

    if (n === 1) {
      // Single copy — use HTML as-is (proven to work on XPrinter)
      printHtml = html
    } else {
      // Multi-copy: move `body` styles to a `.lbl` wrapper and repeat N times.
      // This ensures every copy gets its own padding/width/text-align — fixes
      // thermal printers that only render the first "page" when body styles
      // are shared across repeated body content.
      const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/)
      const bodyMatch  = html.match(/<body>([\s\S]*)<\/body>/)
      if (!styleMatch || !bodyMatch) { printHtml = html } else {
        const bodyContent = bodyMatch[1].trim()

        // Move `body { ... }` → `.lbl { ... }`, strip @page and * we'll redefine
        let css = styleMatch[1]
          .replace(/@page\s*\{[^}]*\}/g, '')
          .replace(/\*\s*\{[^}]*\}/g, '')
          .replace(/\bbody\b/g, '.lbl')

        const copies = Array.from({ length: n }, (_, i) => {
          const notLast = i < n - 1
          const brk = notLast ? ' style="page-break-after:always;break-after:page;"' : ''
          return `<div class="lbl"${brk}>${bodyContent}</div>`
        }).join('')

        printHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700;800;900&display=swap');
@page { margin: 0; size: 80mm auto; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #fff; }
${css}
</style>
</head>
<body>${copies}</body>
</html>`
      }
    }

    const blob = new Blob(['\uFEFF' + printHtml], { type: 'text/html;charset=utf-8' })
    const url  = URL.createObjectURL(blob)
    const win  = window.open(url, '_blank', 'width=400,height=560')
    if (!win) { URL.revokeObjectURL(url); return }
    win.focus()
    setTimeout(() => {
      win.print()
      setTimeout(() => { win.close(); URL.revokeObjectURL(url) }, 800)
    }, 600)
  }
```

포장 무게 라벨은 같은 `openPrint` 를 탄다. 폭 계산 주석과 CSS만 적는다. 명가 주문서가 이 레이아웃을 쓸 이유는 없다. 80mm를 픽셀로 환산하는 식만 근거로 남긴다.

원본: `src/app/dashboard/factory/product-name/page.tsx` 82–88, 1027–1038

```tsx
/** Largest 900-weight Arial size whose text width is still within 80mm. */
function packagingFontPx(text: string): number {
  if (typeof document === 'undefined') return 64
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return 64
  const target = (80 / 25.4) * 96
```

```css
  @page { margin: 0; size: 80mm auto; }
  html, body {
    width: 80mm; background: #fff; color: #000;
    font-family: Arial, sans-serif;
  }
  .pack {
    width: 80mm;
    padding: 1.5mm 0;
    text-align: center;
    overflow: hidden;
  }
```

`(80 / 25.4) * 96` 은 96dpi에서 80mm를 CSS 픽셀로 본 값이다. 잘림 방지용 안쪽 여백 수치는 아니다.

원본: `src/app/dashboard/factory/product-name/page.tsx` 1425–1436 (XPrinter 선택 버튼)

```tsx
            <button
              onClick={() => setPrinterType('xprinter')}
              className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 text-xs font-bold transition-all ${
                printerType === 'xprinter'
                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <Printer size={18} className={printerType === 'xprinter' ? 'text-violet-500' : 'text-gray-400'} />
              <span>XPrinter</span>
              <span className="text-[10px] font-normal opacity-70">80mm · roll</span>
            </button>
```

이 버튼은 `printerType` 상태만 `'xprinter'` 로 바꾼다. 프린터로 바이트를 보내지 않는다. 실제 출력은 폼의 Print가 `handlePrint` → `openPrint` → `win.print()` 로 간다 (`page.tsx` 1056–1060).

### 2.4 Packing Box Xprinter — 인쇄 코드

파일 전체는 321행이다. 아래는 인쇄에 쓰이는 상수·CSS·HTML·`window.print()` 다. 205–292행은 입력 폼이다. 인쇄 HTML을 만들지 않으므로 여기서는 생략한다.

원본: `src/components/label/PackingBoxXprinterPanel.tsx` 9–124

```tsx
const ROLL_W_MM = 80
const PREVIEW_PX_PER_MM = 3.4

function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatDateDisplay(iso: string) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return formatIsoDateOrDash(y, m - 1, d)
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const FACE_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700;800;900&display=swap');
  .xp-face {
    width: ${ROLL_W_MM}mm; background: #fff; color: #000;
    font-family: 'Sarabun', 'TH Sarabun New', Arial, sans-serif;
    padding: 3mm 3mm 4mm 3mm; text-align: center; box-sizing: border-box;
  }
  .xp-face .header {
    font-size: 8pt; font-weight: 700; color: #555;
    text-transform: uppercase; letter-spacing: 0.06em;
    border-bottom: 1.5px solid #000; padding-bottom: 2mm; margin-bottom: 2.5mm;
  }
  .xp-face .field-label {
    font-size: 7pt; font-weight: 700; color: #999;
    text-transform: uppercase; letter-spacing: 0.1em;
    margin-bottom: 0.5mm; margin-top: 2mm;
  }
  .xp-face .field-value { font-size: 18pt; font-weight: 900; color: #000; line-height: 1.2; word-break: break-word; }
  .xp-face .field-value.qty { font-size: 36pt; letter-spacing: -0.02em; }
  .xp-face .field-value.date { font-size: 13pt; font-weight: 700; color: #444; }
  .xp-face .divider { border: none; border-top: 1px dashed #ccc; margin: 2mm 0; }
`

function labelFaceHtml(data: {
  name: string
  quantity: string
  customer: string
  dateStr: string
}) {
  return `
  <div class="xp-face">
    <div class="header">Packing Box Label</div>
    <div class="field-label">Product</div>
    <div class="field-value">${esc(data.name || '—')}</div>
    <hr class="divider">
    <div class="field-label">Quantity</div>
    <div class="field-value qty">${esc(data.quantity)}</div>
    ${data.customer ? `<hr class="divider"><div class="field-label">Shipping Mark</div><div class="field-value date">${esc(data.customer)}</div>` : ''}
    ${data.dateStr ? `<hr class="divider"><div class="field-label">Date</div><div class="field-value date">${esc(data.dateStr)}</div>` : ''}
  </div>`
}

function buildXprinterPreviewHtml(data: {
  name: string
  quantity: string
  customer: string
  dateStr: string
}, copies: number) {
  const face = labelFaceHtml(data)
  const faces = Array.from({ length: Math.max(1, copies) }, () => face).join(
    '<div class="page-break"></div>',
  )
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>XPrinter preview</title>
<style>
${FACE_CSS}
@page { margin: 0; size: 80mm auto; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #e5e7eb; font-family: Arial, sans-serif; }
.preview-wrap { padding: 16px 16px 24px; text-align: center; }
.preview-card {
  display: inline-block; background: #fff; border: 1px dashed #9ca3af;
  box-shadow: 0 8px 24px rgba(15,23,42,0.12);
}
.preview-meta { margin: 10px 0 14px; font-size: 12px; color: #4b5563; }
#print-btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 10px 22px; border: 0; border-radius: 10px;
  background: #2563eb; color: #fff; font-weight: 700; cursor: pointer;
}
#print-btn:hover { background: #1d4ed8; }
#label-print { display: none; }
.page-break { page-break-after: always; }
@media print {
  body { background: #fff; }
  .preview-wrap { display: none !important; }
  #label-print { display: block !important; }
}
</style>
</head>
<body>
  <div class="preview-wrap">
    <p class="preview-meta">XPrinter 80mm · ${Math.max(1, copies)} cop${copies === 1 ? 'y' : 'ies'}</p>
    <div class="preview-card">${face}</div>
    <div style="margin-top:16px">
      <button id="print-btn" onclick="window.print()">Print Now</button>
    </div>
  </div>
  <div id="label-print">${faces}</div>
</body>
</html>`
}
```

`esc()` 는 `& < >` 만 바꾼다. `"` 와 `'` 는 바꾸지 않는다. 속성 안에 넣을 값이 아니면 본문 텍스트에는 충분하다.

원본: `src/components/label/PackingBoxXprinterPanel.tsx` 173–203 (`handlePrint` 전체)

```tsx
  async function handlePrint() {
    if (!labelData.name) return
    const n = Math.max(1, copies)
    const html = buildXprinterPreviewHtml(labelData, n)
    const blob = new Blob(['\uFEFF' + html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const win = window.open(url, '_blank', 'width=420,height=720,menubar=no,toolbar=no,scrollbars=yes,resizable=yes')
    if (!win) {
      URL.revokeObjectURL(url)
      return
    }
    win.focus()
    win.addEventListener('afterprint', () => {
      URL.revokeObjectURL(url)
    })

    setPrinting(true)
    await saveMtPackingPrintLog({
      customer_name: labelData.customer,
      customer_code: '',
      po_no: 'XPRINTER',
      delivery: labelDate,
      barcode: '',
      box_no: String(n),
      box_total: String(n),
      page_count: n,
      items: [{ name: labelData.name, qty: qty.trim() || '1', barcode: '' }],
    })
    setPrinting(false)
    onPrinted?.()
  }
```

`saveMtPackingPrintLog` 는 M31 포장 로그다. 명가는 호출하지 않는다. 이 함수는 `window.print()` 를 직접 호출하지 않는다. 팝업 HTML 안의 버튼이 호출한다 (118행).

화면 안 미리보기는 같은 `FACE_CSS` 를 주입한다.

원본: `src/components/label/PackingBoxXprinterPanel.tsx` 171, 300–311

```tsx
  const previewW = Math.round(ROLL_W_MM * PREVIEW_PX_PER_MM)
  ...
            style={{ width: previewW, maxWidth: '100%' }}
            dangerouslySetInnerHTML={{
              __html: `<style>${FACE_CSS}</style>${labelFaceHtml({...})}`,
            }}
```

`PREVIEW_PX_PER_MM = 3.4` 는 화면 미리보기 픽셀이다. 인쇄 폭이 아니다. 80 × 3.4 = 272px.

### 2.5 어느 화면이 Xprinter에 가장 맞는가

코드에 실물 인쇄 측정표는 없다. 근거는 주석 하나다.

원본: `src/app/dashboard/factory/product-name/page.tsx` 961–968

```tsx
      // Single copy — use HTML as-is (proven to work on XPrinter)
      printHtml = html
    } else {
      // Multi-copy: ... fixes
      // thermal printers that only render the first "page" when body styles
      // are shared across repeated body content.
```

그래서 **용지 박스의 기준은 Product Name 1매 경로**다. 그 HTML의 `@page` / `body` 는 `handlePrintFinished` 779–786행이다.

| 항목 | Product Name 1매 (기준) |
|---|---|
| `@page` | `margin: 0; size: 80mm auto;` |
| body 폭 | `width: 100%` (페이지가 80mm일 때 용지 너비) |
| 안쪽 여백 | `padding: 3mm 3mm 4mm 3mm` (위 오른쪽 아래 왼쪽) |
| 글자 | 본문 값 18pt / 900, 줄간격 1.2, `word-break: break-word` |
| 폰트 | Google Fonts `Sarabun` 400–900, 이어서 `TH Sarabun New`, `Angsana New`, Arial |
| 정렬 | `text-align: center` (라벨용. 주방 주문서는 왼쪽이 맞다) |

Packing Box는 같은 3mm 패딩·18pt·Sarabun을 `.xp-face`에 복사했지만, “XPrinter에서 검증됨” 주석은 없다. 인쇄는 자동이 아니고 팝업 버튼을 눌러야 한다. Translate는 XPrinter라는 단어가 없고, 웹폰트도 없고, 이스케이프도 없다.

주방 주문서에 가져가지 말 것: 가운데 정렬, 36pt 수량, `#555` `#999` `#444` `#777` 회색, 라벨 필드 구조. 회색은 감열에서 점 무늬로 옅어진다는 주석이 **다른 파일**에 있다. 세 화면은 이 파일을 import하지 않는다.

원본: `src/lib/print/thermal-80mm-receipt-css.ts` 1–4, 37–40

```ts
 * Heat transfer = monochrome only. Grays/colors rasterize as faint halftone dots.
 * Rules: pure #000, bold system fonts, solid rules, zero page margin.
...
  body {
    padding: 2mm 4mm 3mm;
    width: 72mm;
    max-width: 72mm;
  }
```

72mm는 이 영수증 CSS의 body 폭이다. Translate/Product Name/Packing Box의 값이 아니다.

---

## 3. 80mm CSS 비교

`box-sizing: border-box` 가 세 화면 모두 `*` 에 있다. `width: 80mm` 인 요소는 패딩이 폭 안에 들어간다.

| 항목 | Translate `handlePrint` | Product Name Finished (기준) | Packing Box `.xp-face` |
|---|---|---|---|
| `@page` | `margin: 0; size: 80mm auto` | 같음 | 같음 (89행, FACE와 별도) |
| 인쇄 요소 폭 | `body { width: 80mm }` | `body { width: 100% }` | `.xp-face { width: 80mm }` |
| 패딩 | `4mm` 사방 | `3mm 3mm 4mm 3mm` | `3mm 3mm 4mm 3mm` |
| 내용 폭 (계산) | 80 − 8 = **72mm** | 페이지 80mm이면 80 − 6 = **74mm**. 코드에 74라는 숫자는 없다 | 80 − 6 = **74mm**. 코드에 74라는 숫자는 없다 |
| 본문 글자 | 입력 11pt/900, 출력 13pt/900, line-height 1.6 | 값 18pt/900, line-height 1.2. 라벨 7–8pt | 값 18pt/900, line-height 1.2. 라벨 7–8pt |
| 언어별 글자 크기 | 없음. 미얀마만 폰트 이름만 바꿈 | 없음 | 없음 |
| 줄바꿈 | `.label-output { word-break: break-word }` | `.field-value { word-break: break-word }` | 같음 |
| 웹폰트 | 없음 | Sarabun `@import` | Sarabun `@import` |
| 인쇄 호출 | `setTimeout` 300ms 후 `win.print()` | `setTimeout` 600ms 후 `win.print()` | 팝업 버튼 `onclick="window.print()"` |
| 매수 | 없음 | `labelCopies`. 2매부터 `.lbl` + `page-break-after` | `copies`. `.page-break { page-break-after: always }` |
| 커팅 | 없음 | 없음 | 없음 |
| HTML 이스케이프 | 없음 | Finished/Manual/Raw 없음. Packaging만 `& < >` | `esc()` 가 `& < >` |

“잘리지 않는 폭”으로 코드에 적힌 숫자는 두 곳뿐이다.

- Product Name 포장 라벨: 글자 폭을 **80mm 전체**(96dpi 환산) 안에 넣는다. 여백을 뺀 안전 폭이 아니다 (`page.tsx` 82–88행).
- `thermal-80mm-receipt-css.ts`: body를 **72mm**로 두고 좌우 패딩 4mm. 세 80mm 화면은 이 파일을 쓰지 않는다.

드라이버가 자체 여백을 더하면 80mm 요소는 잘릴 수 있다. 그 여백 값은 M31 코드에 없다.

---

## 4. 폰트

### 세 인쇄 화면이 지정하는 이름

| 화면 | font-family | 파일을 인쇄 HTML이 로드하는가 |
|---|---|---|
| Translate, 미얀마로 보일 때 | `'Noto Sans Myanmar', 'Padauk', Arial` | 아니오. 이름만 있다 (`translate/page.tsx` 194–196) |
| Translate, 그 외(태국·한글·영어) | `Arial, sans-serif` | 아니오 |
| Product Name | `'Sarabun', 'TH Sarabun New', 'Angsana New', Arial` | Google Fonts CSS `@import` 만 (`page.tsx` 779행) |
| Packing Box | `'Sarabun', 'TH Sarabun New', Arial` | 같은 Google Fonts `@import` (`PackingBoxXprinterPanel.tsx` 31행) |

`TH Sarabun New`, `Angsana New` 는 윈도우에 태국어 폰트가 깔려 있을 때의 이름이다. 레포 파일은 아니다.

인쇄 HTML은 `document.fonts.ready` 를 기다리지 않는다. Translate 300ms, Product Name 600ms다. `@import` 가 그 안에 끝났는지는 코드로 확인되지 않는다.

### 레포 안의 폰트 파일 (이 세 인쇄 HTML은 아래 경로를 참조하지 않음)

검색: `*.woff2` / `*.ttf` / `*.otf` 중 이름에 Noto, Padauk, Sarabun.

있는 것:

- 한글: `public/fonts/noto-sans-kr/noto-sans-kr-korean-300-normal.woff2`, `...-400-normal.woff2`, `...-500-normal.woff2`, `...-700-normal.woff2`
- 한글(다른 사이트용): `public/prinkpak/fonts/noto-sans-kr-400.woff2`, `noto-sans-kr-600.woff2`, `noto-sans-kr-700.woff2`
- 태국어: `public/prinkpak/fonts/noto-sans-thai-400.woff2`, `noto-sans-thai-600.woff2`
- 태국어 가변: `public/saboo-careers/fonts/noto-sans-thai-variable.woff2`
- 앱 전역 CSS는 화면용으로만 Google Fonts를 연다. 인쇄 팝업은 이 CSS를 물려받지 않는다.

원본: `src/app/globals.css` 1

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap');
```

없는 것:

- `Noto Sans Myanmar` 파일. 레포 검색 결과 없음.
- `Padauk` 파일. 레포 검색 결과 없음.
- Sarabun 로컬 파일. Google Fonts URL만 있다.

`Noto Sans KR` / `Noto Sans Thai` 문자열은 게시판 CSS(`src/styles/m31-board-body.css` 1행)와 Prinkpak에 있다. 80mm 인쇄 HTML과 연결되어 있지 않다.

### 다른 화면의 `document.fonts.ready` (80mm 세 화면 아님)

급여 PDF와 FG 라벨만 폰트 대기를 한다. 명가 80mm가 따라 할 **방식의 근거**로는 쓸 수 있다. 그 화면의 폰트 목록을 복사하지는 않는다.

원본: `src/lib/hr/payslip-pdf-export.ts` 72

```ts
  await document.fonts.ready.catch(() => undefined)
```

원본: `src/app/dashboard/gmp/pd/pd-01/fm-13-pd-01/_components/fg-label-builder.ts` 203–207

```html
<script>
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve())
    .then(function () {
      window.focus();
      window.print();
```

### 명가에서 보완할 것

1. 인쇄 HTML `<head>` 에 네 언어 웹폰트를 넣는다. PC에 깔린 폰트에 기대지 않는다. 한글은 레포의 `public/fonts/noto-sans-kr/noto-sans-kr-korean-400-normal.woff2` 와 `...-700-normal.woff2` 를 복사해 `@font-face` 한다. 태국어는 `public/prinkpak/fonts/noto-sans-thai-400.woff2` 와 `noto-sans-thai-600.woff2`. 미얀마어 파일은 M31에 없다. Noto Sans Myanmar(또는 Padauk) woff2를 명가가 따로 넣어 `@font-face` 한다. 영어는 한글/태국 폰트에 라틴이 없으면 Noto Sans(라틴)도 같이 둔다. Prinkpak 라틴 파일 `public/prinkpak/fonts/noto-sans-latin-400.woff2`, `noto-sans-latin-700.woff2` 가 있다. 80mm 화면은 쓰지 않는다.
2. `setTimeout(300)` / `setTimeout(600)` 을 쓰지 않는다. 인쇄 iframe에서 `document.fonts.ready` 가 끝난 뒤에 `print()` 한다. 위 FG 라벨 스크립트가 그 순서의 예다.
3. 줄마다 `lang` 과 `font-family` 를 둔다. 한 요소에 `Arial` 이나 `Sarabun` 만 두면 한글·미얀마가 빠진다. Translate가 이미 그렇게 실패한다 (미얀마가 아니면 Arial만, 194–196행).
   - 한국어 줄: `lang="ko"`, Noto Sans KR
   - 태국어 줄: `lang="th"`, Noto Sans Thai
   - 영어 줄: `lang="en"`, Noto Sans (라틴)
   - 미얀마어 줄: `lang="my"`, Noto Sans Myanmar
4. 글자색은 `#000` 만 쓴다. Product Name의 `#555`, `#999`, `#777`, `#444` 는 감열에서 옅아진다는 주석(`thermal-80mm-receipt-css.ts` 2–3행)과 맞는다. 그 파일의 “bold system fonts” 문장은 시스템 폰트를 쓰라는 뜻이 아니다. 명가는 웹폰트 + `#000` + `font-weight: 700` 이상으로 간다.
5. 빈 번역 줄은 칸을 남기지 않거나 `—` 로 둔다. M31은 4언어 스택이 없어서 빈 줄 규칙이 없다.

---

## 5. 알려진 문제와 명가에서의 처리

| M31에서 확인된 것 | 근거 | 명가 |
|---|---|---|
| Translate 본문을 HTML로 그대로 넣음. `<` 가 있으면 태그가 깨짐 | `translate/page.tsx` 205–206. `replace(/\n/g, '<br>')` 만 함 | Packing Box `esc()` (23–25행)처럼 `& < >` 를 바꾼 뒤 넣는다. 줄바꿈은 이스케이프 **다음**에 `<br>` 로 바꾼다 |
| 인쇄 HTML이 폰트 파일을 안 읽음 | Translate 197–207행에 link 없음. Product Name/Packing은 Sarabun URL만 | 4번. 로컬 `@font-face` |
| 본문 Print가 `targetLang` 을 안 넘김. 미얀마 글자가 없으면 Arial | 411행, 432행 vs 499행 | 언어를 추측하지 않는다. 필드가 `name_ko` 인지 `name_my` 인지로 폰트를 고른다 |
| `textLooksKorean` 이 있어도 인쇄는 안 씀 | `languages.ts` 63–65행. `handlePrint` 는 193행에서 미얀마만 검사 | 한글 전용 폰트 줄을 둔다 |
| 커팅 명령 없음 | 세 파일에 GS/V, cut, partial cut 문자열 없음 | USB+OS 인쇄에서는 드라이버 설정의 일이다. HTML로는 안 한다. 코드에 커팅 구현이 없다 |
| Translate 매수 없음 | `handlePrint` 에 copies 없음 | 주방 주문서 1장. 매수가 필요하면 Product Name처럼 장마다 래퍼를 나누고 `page-break-after: always` (980–983행). `body` 스타일을 여러 장에 공유하지 않는다 (965–968행 주석) |
| 300ms/600ms 안에 웹폰트가 안 끝날 수 있음 | 213행, 1009–1012행 | `document.fonts.ready` 후 인쇄 |
| 팝업 차단 시 그냥 return | Translate 209행 `if (!win) return`. Product Name 1007행도 닫기만 함 | 숨은 iframe을 같은 문서에 두면 팝업 차단을 피한다. M31 80mm는 iframe 인쇄가 없다 |
| 회색 라벨 | Product Name 788–800행, Packing 38–49행 | 주문서 글자는 `#000` |
| 가운데 정렬 라벨 | Product Name `text-align: center` 785행 | 주문서는 왼쪽 정렬. 수량은 왼쪽에서 크게 |
| Packing `esc` 가 따옴표는 안 바꿈 | 23–25행 | 본문 텍스트면 그대로 써도 된다. HTML 속성에 메뉴명을 넣지 않는다 |
| 프린터를 코드가 고르지 않음 | XPrinter 버튼은 상태만 변경 (1426행) | OS 기본 프린터를 Xprinter로 두고, 크롬은 `--kiosk-printing`. 이 플래그는 M31에 없다 (7장) |

---

## 6. 가져가면 안 되는 M31 의존성

인쇄 HTML을 만드는 일과 주문을 저장하는 일을 섞지 않는다.

가져가지 말 것:

- `getCompanyId()`, Supabase `createServiceClient()`, `translate_history`, `translate_language_pairs`, `knowledge_base`
- `/api/translate` 와 Gemini (`generateWithRetry`, `GEMINI_API_KEY`, STT/TTS)
- `Pd01PageShell`, `IsoHubLayout`, 공장 `/dashboard` 로그인, `company_id`
- `saveMtPackingPrintLog` (`PackingBoxXprinterPanel.tsx` 190행)
- Product Name의 품목 마스터, RM 로트, `stripBrand`, 라벨 종류 상태
- `TRANSLATE_LANGUAGES` 의 일본어·중국어·크메르어, 쌍방향 언어쌍 UI
- ERP 전역 `globals.css`. 인쇄 팝업은 그 CSS를 물려받지 않는다. 명가도 인쇄 HTML 안에 CSS를 넣는다

순수하게 남는 것:

- `@page { margin: 0; size: 80mm auto }` + `box-sizing: border-box` + 좌우 3mm 안쪽 여백이라는 **박스**
- `window.open` + Blob(`\uFEFF` + html) + `print()` 라는 **절차**. BOM은 Product Name 1004행, Packing 177행
- Packing Box `esc()`
- `textLooksMyanmar` / `textLooksThai` / `textLooksKorean` 의 유니코드 범위. 폰트 선택 보조. 1차 키는 필드 이름(`name_ko` 등)이다
- 여러 장일 때 `page-break-after: always` 와, body 스타일을 장마다 래퍼로 나누는 주석(965–968행)

주문 행, 테이블 번호, 인쇄 완료 여부는 명가 DB다. HTML 함수는 그 레코드를 읽지 않는다. 이미 골라 낸 주문 객체를 인자로 받는다. 나중에 Epson이 HTML 대신 이미지를 가져가게 바꿔도, 주문 상태 전이는 그대로 둔다.

---

## 7. Codex 구현 가이드

코드는 쓰지 않는다. 이름과 입출력만.

### `escapeHtml(text)`

- 입력: 문자열. `null` 이면 빈 문자열.
- 출력: `&` → `&amp;`, `<` → `&lt;`, `>` → `&gt;`. 그 다음 줄바꿈이 필요하면 `\n` → `<br>`.
- 근거: Packing Box 23–25행. Translate는 이 순서가 반대라 깨진다(205행).
- 주의: 메뉴명을 HTML 속성(`class`, `style`)에 넣지 않는다.

### `buildKitchenTicketHtml(order, options)`

- 입력 `order`:
  - `orderNo` 문자열
  - `tableLabel` 문자열 (없으면 빈 문자열)
  - `orderedAt` ISO 시각 또는 이미 포맷한 문자열. 포맷 함수는 명가 시계로 둔다. M31 80mm는 주방 시간을 찍지 않는다
  - `lines[]`: `qty` 숫자, `name_ko`, `name_th`, `name_en`, `name_my` 문자열. 빈 언어는 빈 문자열
  - `note` 문자열. 이번 범위는 **번역하지 않고** 손님이 입력한 글자만 출력
- 입력 `options`: `autoPrint` 불리언. true면 HTML 안의 스크립트가 폰트 대기 후 `print()` 를 호출하게 둔다. 스크립트는 HTML 문자열의 일부다. 주문 저장 코드와 파일을 나누지 않아도 되고, **함수는 HTML 문자열만 반환**한다
- 출력: `<!DOCTYPE html>` 부터 `</html>` 까지 한 문자열
- CSS 박스 (Product Name 780–786행을 폭의 기준으로 삼고, 정렬만 왼쪽으로):
  - `@page { margin: 0; size: 80mm auto; }`
  - `* { margin: 0; padding: 0; box-sizing: border-box; }`
  - `html, body { width: 80mm; background: #fff; color: #000; }`
  - 본문 패딩 `3mm 3mm 4mm 3mm` (위 오른 아래 왼). 내용 폭은 그때 74mm가 된다. 74라는 숫자는 M31에 없고, 80과 3+3으로 계산한 값이다
  - 글자색 `#000` 만. 회색 금지
  - 한국어 메뉴 약 14–16pt, `font-weight: 700` 이상, `word-break: break-word`
  - 태국·영어·미얀마는 그 아래 11–12pt, `line-height: 1.35` 이상. Translate 출력은 13pt / 1.6 (`page.tsx` 203행)이라 성조가 겹치지 않게 줄간격이 넓다. 명가 태국·미얀마 줄도 1.35 미만으로 줄이지 않는다
  - 수량은 한국어 왼쪽, 24pt 이상. Product Name의 36pt 가운데 수량을 그대로 쓰지 않는다. 그건 무게 라벨이다
- `@font-face` 네 개를 `<style>` 안에 둔다. Google Fonts `@import` 만으로 끝내지 않는다. Product Name은 `@import` 후 600ms에 인쇄해서, 느린 망에서 폰트 전에 찍힐 수 있다
- 레이아웃 도면:

```text
-------------------------------- 80mm
  #104          T3
  06/12 20:41
--------------------------------
  2   김치찌개
      김치찌개 (태국어 표기)
      Kimchi stew
      (미얀마어 표기)
--------------------------------
  1   공기밥
      ข้าวสวย
      Rice
      (미얀마어 표기)
--------------------------------
  메모
  덜 맵게
--------------------------------
  printed 20:41:12
--------------------------------
```

수량과 한국어는 한 줄. 태국·영어·미얀마는 그 아래 들여쓰기. 빈 언어 줄은 생략한다. 메모가 없으면 메모 칸을 그리지 않는다.

### `printHtml80mm(html)`

- 입력: `buildKitchenTicketHtml` 이 돌려준 문자열
- 동작:
  1. 같은 문서에 숨은 `iframe` 을 만들거나, M31처럼 Blob URL을 `window.open` 한다. kiosk에서 팝업이 막히면 iframe이 낫다. **iframe 인쇄는 M31 80mm 코드에 없다.** 새 창 방식의 근거는 Product Name 1004–1012행이다
  2. BOM `\uFEFF` 를 HTML 앞에 붙인다 (1004행, Packing 177행)
  3. iframe이면 `document.write` 후 `document.close`
  4. `iframe.contentDocument.fonts.ready` 후에 `contentWindow.print()`
  5. `afterprint` 에서 iframe을 제거하거나 Blob URL을 `revokeObjectURL` (Packing 185–187행)
- 출력: 없음. 실패(창이 안 열림)는 호출한 쪽에 불리언이나 에러로 알린다. Translate는 실패를 삼킨다(209행). 명가는 삼키지 않는다
- 이 함수는 주문을 읽거나 “인쇄됨” 으로 저장하지 않는다. 호출한 쪽이 `print()` 가 열린 뒤에 인쇄 상태를 갱신한다. `afterprint` 는 “대화상자가 닫힘”이지 “용지에 잉크가 묻음”이 아니다. M31도 그렇게 구분하지 않는다. Packing은 팝업을 연 직후 로그를 남긴다(190행). 실제 출력 여부와 무관하다. 명가는 그 순서를 따르지 말고, 인쇄 요청을 연 사실만 기록한다고 주석으로 남긴다

### `--kiosk-printing`

M31 소스·주석·문서에서 `kiosk-printing` 검색 결과는 없다. **M31에 근거 없음.**

사장님 방향만 적는다. 구현 시 사람이 확인할 일:

- 크롬 바로가기에 `--kiosk-printing` 을 붙인다
- 윈도우 기본 프린터가 해당 Xprinter 80mm다. 코드가 프린터를 고르지 못한다 (Product Name 1426행은 UI 상태만 바꾼다)
- 프린터 기본 설정 용지가 80mm 롤이고, 드라이버 여백이 0에 가깝다. M31 `@page { margin: 0 }` 는 페이지 여백이지 드라이버 여백이 아니다
- 머리글/바닥글(날짜, URL)은 크롬 인쇄 설정에서 끈다. M31 코드는 그 체크박스를 제어하지 않는다
- 자동 인쇄가 켜져 있으면 잘못된 주문도 바로 나간다. 화면에서 주문을 확인한 뒤에만 `printHtml80mm` 를 호출한다

Epson으로 바꿀 때: `buildKitchenTicketHtml` 은 그대로 두고, 그 HTML을 흑백 비트맵으로 바꾼 다음 ePOS `<image>` 로 넣는 **다른 함수**를 만든다. `printHtml80mm` 만 갈아끼운다. 주문 테이블은 건드리지 않는다. M31에는 ePOS 구현이 없다.

---

## 8. 구현 후 체크리스트

- [ ] 주문 1건에 한국어·태국어·영어·미얀마어가 각각 자기 폰트로 찍힌다. 네 줄 중 빈 언어는 빈 칸으로 높이를 먹지 않는다
- [ ] 성조·모음(태국), 결합 문자(미얀마)가 윗줄·아랫줄과 겹치지 않는다
- [ ] 80mm 롤에서 왼쪽·오른쪽이 잘리지 않는다. 긴 메뉴명은 줄바꿈된다 (`word-break: break-word`)
- [ ] 메모와 메뉴명에 `<`, `>`, `&` 가 있어도 글자로 나온다
- [ ] 인쇄 시작이 고정 300ms/600ms가 아니라 폰트 로딩 뒤다. 망을 끈 상태에서도 로컬 woff2로 네 언어가 나온다
- [ ] 글자는 검정(`#000`)이다. 회색 제목이 점처럼 옅지 않다
- [ ] 주문서 1장. 같은 주문을 두 번 찍는 분기가 없다
- [ ] HTML을 만드는 함수가 명가 DB를 직접 조회하지 않는다
- [ ] 인쇄 함수가 주문 상태를 직접 바꾸지 않는다
- [ ] 크롬 `--kiosk-printing` + 기본 프린터 Xprinter에서 대화상자 없이 한 장이 나온다. 다른 프린터로 나가지 않는지 기본 프린터를 확인했다
- [ ] 손님 메모를 다른 언어로 번역하는 코드는 없다

---

## 확인하지 못한 것

- 실제 Xprinter 기종, DPI, 드라이버 기본 여백. 코드에 없다
- Product Name 1매가 하드웨어에서 잘 나온다는 **측정 기록**. 있는 것은 962행 주석뿐이다
- Sarabun `@import` 가 600ms 안에 끝나는지
- `--kiosk-printing` 동작. M31에 근거 없음
- Noto Sans Myanmar / Padauk 파일. 레포에 없다
- 74mm라는 안전 폭 숫자. 80mm와 패딩 3mm+3mm로 계산한 값이지, 소스에 적힌 상수가 아니다