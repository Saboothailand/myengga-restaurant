/**
 * ============================================================================
 * M31 PRINT THEME — Single Source of Truth
 * ============================================================================
 *
 * 이 파일 하나를 수정하면 M31 ERP의 모든 인쇄 페이지에 동시 적용됩니다.
 *
 * 적용 범위:
 *   - 리포트 인쇄 (usePrintPagination → buildSalesReportPrint)
 *   - A4 문서 인쇄 (print-a4 → printA4Document)
 *   - 공용 훅 (usePrint → printTable / printDocument / printLabel)
 *
 * ⚠️  이 파일 외의 곳에서 인쇄 스타일을 직접 정의하지 마세요.
 * ============================================================================
 */

// ── 회사 정보 ─────────────────────────────────────────────────────────────────
export const M31_COMPANY = {
  name:    'Saboo (Thailand) Co., Ltd',
  nameTh:  'บริษัท ซาบู (ประเทศไทย) จำกัด',
  address: '68 Moo 6, Bangsaothong, Samutprakarn 10570',
  taxId:   '0105551076804',
  phone:   '+66-2-XXX-XXXX',
  email:   'info@saboo.co.th',
  website: 'www.saboo.co.th',
}

// ── 폰트 ───────────────────────────────────────────────────────────────────────
export const M31_FONT = {
  family:  "'Sarabun', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  link:    `<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;600;700&display=swap" rel="stylesheet">`,
}

// ── 색상 (여기만 바꾸면 모든 인쇄물에 적용) ──────────────────────────────────
export const M31_COLORS = {
  /** 문서 헤더 배경 */
  headerBg:      '#1e3a5f',
  /** 헤더 텍스트 */
  headerText:    '#ffffff',
  /** 기본 텍스트 */
  text:          '#000000',
  /** 보조 텍스트 (날짜, 페이지번호 등) */
  secondary:     '#555555',
  /** 테두리 */
  border:        '#cccccc',
  /** 테이블 짝수행 줄무늬 */
  stripe:        '#f9f9f9',
  /** 합계행 배경 */
  totalBg:       '#f0f4ff',
  /** Grand Total 배경 */
  grandTotalBg:  '#1e3a5f',
  /** Grand Total 텍스트 */
  grandTotalText:'#ffffff',
  /** 경고/강조 */
  accent:        '#e8f0fe',
}

// ── 용지 & 여백 ────────────────────────────────────────────────────────────────
export const M31_PAGE = {
  a4portrait: {
    size:    'A4 portrait',
    margin:  '12mm 15mm',
    width:   '210mm',
    height:  '297mm',
    /** 헤더+푸터 제외 테이블 가용 높이 */
    contentH:'273mm',
    rowsPerPage: 32,
  },
  a4landscape: {
    size:    'A4 landscape',
    margin:  '12mm 15mm',
    width:   '297mm',
    height:  '210mm',
    contentH:'186mm',
    rowsPerPage: 22,
  },
  a5portrait: {
    size:    'A5 portrait',
    margin:  '8mm 10mm',
    width:   '148mm',
    height:  '210mm',
    contentH:'190mm',
    rowsPerPage: 20,
  },
}

// ── 폰트 크기 ──────────────────────────────────────────────────────────────────
export const M31_FONT_SIZE = {
  title:    '13pt',
  subtitle: '10pt',
  body:     '9pt',
  small:    '7pt',
  tiny:     '6pt',
}

// ── 공통 인쇄 CSS 생성 함수 ────────────────────────────────────────────────────
export function buildM31PrintCSS(
  orientation: 'portrait' | 'landscape' = 'portrait',
  paperSize: 'a4' | 'a5' = 'a4',
): string {
  const page = paperSize === 'a5'
    ? M31_PAGE.a5portrait
    : orientation === 'landscape'
      ? M31_PAGE.a4landscape
      : M31_PAGE.a4portrait

  return `
    /* ── Reset ── */
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    /* ── Page setup ── */
    @page {
      size: ${page.size};
      margin: ${page.margin};
    }

    html, body {
      width: ${page.width};
      font-family: ${M31_FONT.family};
      font-size: ${M31_FONT_SIZE.body};
      color: ${M31_COLORS.text};
      background: white;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* ── Print page block ── */
    .print-page {
      width: ${page.width};
      height: ${page.height};
      display: flex;
      flex-direction: column;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      box-shadow: none;
    }
    .print-page:last-child {
      page-break-after: avoid;
      break-after: avoid;
    }

    /* ── Page header ── */
    .page-header {
      flex-shrink: 0;
      padding-bottom: 4pt;
      border-bottom: 1.5pt solid ${M31_COLORS.headerBg};
      margin-bottom: 4pt;
    }
    .page-header h1 {
      font-size: ${M31_FONT_SIZE.title};
      font-weight: 700;
      color: ${M31_COLORS.headerBg};
    }
    .page-header p {
      font-size: ${M31_FONT_SIZE.small};
      color: ${M31_COLORS.secondary};
      margin-top: 1pt;
    }

    /* ── Page content (table area) ── */
    .page-content {
      flex: 1;
      overflow: hidden;
    }

    /* ── Page footer ── */
    .page-footer {
      flex-shrink: 0;
      display: flex;
      justify-content: space-between;
      font-size: ${M31_FONT_SIZE.small};
      color: ${M31_COLORS.secondary};
      border-top: 0.5pt solid ${M31_COLORS.border};
      padding-top: 3pt;
      margin-top: auto;
    }

    /* ── Table ── */
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: ${M31_FONT_SIZE.body};
    }
    thead th {
      background: ${M31_COLORS.headerBg} !important;
      color: ${M31_COLORS.headerText} !important;
      font-weight: 700;
      font-size: ${M31_FONT_SIZE.small};
      padding: 3pt 4pt;
      text-align: right;
      border: 0.5pt solid ${M31_COLORS.border};
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    thead th:first-child { text-align: left; }
    tbody td {
      padding: 2.5pt 4pt;
      border-bottom: 0.5pt solid ${M31_COLORS.border};
      vertical-align: middle;
    }
    tbody tr:nth-child(even) td {
      background: ${M31_COLORS.stripe} !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    tfoot td {
      font-weight: 700;
      padding: 3pt 4pt;
      background: ${M31_COLORS.totalBg} !important;
      border-top: 1pt solid ${M31_COLORS.headerBg};
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* ── Grand Total row ── */
    .grand-total td {
      background: ${M31_COLORS.grandTotalBg} !important;
      color: ${M31_COLORS.grandTotalText} !important;
      font-size: ${M31_FONT_SIZE.subtitle};
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* ── No-print helper ── */
    .no-print { display: none !important; }

    /* ── Screen preview only ── */
    @media screen {
      .print-page {
        border: 1px solid ${M31_COLORS.border};
        margin: 10px auto;
        padding: 12mm 15mm;
        background: white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      }
    }

    /* ── Force B&W when printing (optional — comment out to keep colors) ── */
    /*
    @media print {
      * { color: #000 !important; background: white !important; }
      thead th { background: #333 !important; color: #fff !important; }
    }
    */
  `
}

// ── A4 문서 전용 CSS (Invoice / Order 계열) ───────────────────────────────────
export const M31_A4_DOC_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  @page { size: A4 portrait; margin: 10mm 10mm 10mm 10mm; }

  html, body {
    width: 210mm;
    font-family: ${M31_FONT.family};
    font-size: ${M31_FONT_SIZE.body};
    color: ${M31_COLORS.text};
    background: white;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  table { width: 100%; border-collapse: collapse; }
  tr { page-break-inside: avoid; }
  img { max-width: 100%; }
  .invoice-page { overflow: hidden; }
  .no-print { display: none !important; }
`

// ── @media print 스타일 (window.print() 방식 페이지용) ───────────────────────
export const M31_MEDIA_PRINT_CSS = `
  @page {
    size: A4 portrait;
    margin: 10mm 8mm;
  }

  @media print {
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
    html, body {
      width: 210mm !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      background: white !important;
      font-family: ${M31_FONT.family} !important;
    }
    body * { visibility: hidden; }
    .invoice-preview,
    .invoice-preview * { visibility: visible !important; }
    .invoice-preview {
      position: absolute !important;
      left: 0 !important; top: 0 !important;
      width: 210mm !important;
      height: 297mm !important;
      max-width: 210mm !important;
      margin: 0 !important; padding: 0 !important;
      box-shadow: none !important;
      border: none !important;
      overflow: hidden !important;
    }
    .no-print { display: none !important; }
    .invoice-page { page-break-inside: avoid !important; overflow: hidden !important; }
    .invoice-totals, .invoice-footer {
      page-break-inside: avoid !important;
      page-break-before: avoid !important;
    }
  }
`

