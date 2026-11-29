var U={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function r(e){return String(e??"").replace(/[&<>"']/g,n=>U[n])}var A={family:"'Sarabun', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",link:'<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;600;700&display=swap" rel="stylesheet">'},W={headerBg:"#1e3a5f",headerText:"#ffffff",text:"#000000",secondary:"#555555",border:"#cccccc",stripe:"#f9f9f9",totalBg:"#f0f4ff",grandTotalBg:"#1e3a5f",grandTotalText:"#ffffff",accent:"#e8f0fe"};var j={title:"13pt",subtitle:"10pt",body:"9pt",small:"7pt",tiny:"6pt"};var Y=`
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  @page { size: A4 portrait; margin: 10mm 10mm 10mm 10mm; }

  html, body {
    width: 210mm;
    font-family: ${A.family};
    font-size: ${j.body};
    color: ${W.text};
    background: white;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  table { width: 100%; border-collapse: collapse; }
  tr { page-break-inside: avoid; }
  img { max-width: 100%; }
  .invoice-page { overflow: hidden; }
  .no-print { display: none !important; }
`,K=`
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
      font-family: ${A.family} !important;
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
`;var s="210mm",h="297mm";var g="12mm 10mm";var Be=`
  @media print {
    .quotation-preview-page,
    .a4-document-preview-page {
      page-break-after: always;
      break-after: page;
      height: ${h} !important;
      min-height: ${h} !important;
      max-height: ${h} !important;
      overflow: hidden !important;
    }
    .quotation-preview-page:last-child,
    .a4-document-preview-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .a4-preview-screen-hidden,
    .quotation-preview-screen-hidden {
      display: block !important;
    }
  }
`;var G=[{code:"BBL",nameEn:"Bangkok Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E01\u0E23\u0E38\u0E07\u0E40\u0E17\u0E1E",color:"#1e4598"},{code:"KTB",nameEn:"Krungthai Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E01\u0E23\u0E38\u0E07\u0E44\u0E17\u0E22",color:"#1ba5e1"},{code:"KBANK",nameEn:"Kasikorn Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E01\u0E2A\u0E34\u0E01\u0E23\u0E44\u0E17\u0E22",color:"#138f2d"},{code:"SCB",nameEn:"Siam Commercial Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E44\u0E17\u0E22\u0E1E\u0E32\u0E13\u0E34\u0E0A\u0E22\u0E4C",color:"#4e2870"},{code:"BAY",nameEn:"Bank of Ayudhya",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E01\u0E23\u0E38\u0E07\u0E28\u0E23\u0E35\u0E2D\u0E22\u0E38\u0E18\u0E22\u0E32",color:"#e21e35"},{code:"GSB",nameEn:"Government Savings Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E2D\u0E2D\u0E21\u0E2A\u0E34\u0E19",color:"#00a651"},{code:"BAAC",nameEn:"Bank for Agriculture",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E01\u0E32\u0E23\u0E40\u0E01\u0E29\u0E15\u0E23",color:"#009639"},{code:"TMB",nameEn:"TMB Thanachart Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E17\u0E2B\u0E32\u0E23\u0E44\u0E17\u0E22\u0E18\u0E19\u0E0A\u0E32\u0E15",color:"#e31837"},{code:"UOB",nameEn:"UOB Bank",nameTh:"\u0E22\u0E39\u0E42\u0E2D\u0E1A\u0E35",color:"#00a651"},{code:"CIMB",nameEn:"CIMB Thai Bank",nameTh:"\u0E0B\u0E35\u0E44\u0E2D\u0E40\u0E2D\u0E47\u0E21\u0E1A\u0E35 \u0E44\u0E17\u0E22",color:"#8b0000"},{code:"TISCO",nameEn:"Tisco Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E17\u0E34\u0E2A\u0E42\u0E01\u0E49",color:"#003366"},{code:"KKP",nameEn:"Kiatnakin Phatra Bank",nameTh:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E40\u0E01\u0E35\u0E22\u0E23\u0E15\u0E34\u0E19\u0E32\u0E04\u0E34\u0E19\u0E20\u0E31\u0E17\u0E23",color:"#00529b"},{code:"CITI",nameEn:"Citi Bank",nameTh:"\u0E0B\u0E34\u0E15\u0E35\u0E49\u0E41\u0E1A\u0E07\u0E01\u0E4C",color:"#003b6f"},{code:"OTHER",nameEn:"Other",nameTh:"\u0E2D\u0E37\u0E48\u0E19\u0E46",color:"#6b7280"}];var T=new Map,_=new Map;G.forEach(e=>{T.set(e.code.toUpperCase(),e),_.set(e.nameEn.toLowerCase(),e),_.set(e.nameTh,e)});var V={kasikornbank:"KBANK","kasikorn bank":"KBANK",citibank:"CITI","citi bank":"CITI",tmbthanachart:"TMB","tmb thanachart":"TMB","tmb thanachart bank":"TMB",uob:"UOB","uob bank":"UOB","cimb thai":"CIMB","cimb thai bank":"CIMB","kiatnakin phatra":"KKP","kiatnakin phatra bank":"KKP"};for(let[e,n]of Object.entries(V)){let u=T.get(n);u&&_.set(e,u)}function L(e,n,u){let c=String(n).padStart(2,"0");return`${e}-${c}-${u}`}var kn=`
  * { box-sizing: border-box; }
  @page { size: A4 portrait; margin: ${g}; }
  html, body {
    background: #fff;
    color: #111;
    margin: 0 auto;
    padding: 0;
    width: ${s};
    max-width: ${s};
  }
  body { font-family: 'Sarabun', Arial, sans-serif; font-size: 9pt; }
  .print-surface {
    width: 100%;
    max-width: 190mm;
    margin: 0 auto;
    padding: 0;
  }
  img { filter: grayscale(100%); }
  .print-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; border-bottom: 2.5px solid #111; padding-bottom: 8px; margin-bottom: 10px; }
  .co { display: flex; align-items: flex-start; gap: 12px; flex: 1; min-width: 0; }
  .doc-tag { flex-shrink: 0; font-size: 18pt; font-weight: 800; letter-spacing: 0.14em; color: #111; text-align: right; line-height: 1.1; padding-top: 2px; }
  .co-name { font-size: 13pt; font-weight: 700; color: #111; }
  .muted { font-size: 7.5pt; color: #555; line-height: 1.35; }
  h1 { font-size: 13pt; margin: 0 0 2px; color: #111; }
  .sub { font-size: 8pt; color: #555; margin-bottom: 10px; }
  .summary { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; padding: 8px 10px; background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; }
  .scard { min-width: 120px; }
  .scard .label { font-size: 7pt; font-weight: 700; text-transform: uppercase; color: #6c757d; letter-spacing: 0.04em; }
  .scard .val { font-size: 11pt; font-weight: 700; color: #111; font-family: ui-monospace, monospace; }
  table { width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 10px; }
  th { background: #111; color: #fff; padding: 4px 5px; text-align: left; font-size: 7pt; text-transform: uppercase; }
  td { padding: 3px 5px; border: 1px solid #dee2e6; vertical-align: top; color: #111; background: #fff; }
  tbody tr:nth-child(even) { background: #f8f9fa; }
  tfoot td { font-weight: 700; background: #e9ecef; border-top: 2px solid #111; color: #111; }
  .num { text-align: right; font-family: ui-monospace, monospace; }
  .mono { font-family: ui-monospace, monospace; }
  .nick { font-size: 7.5pt; color: #555; }
  .idx { text-align: center; width: 28px; color: #555; }
  @media print {
    html, body {
      background: #fff !important;
      color: #111 !important;
      width: ${s} !important;
      max-width: ${s} !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }
    .print-surface { margin-left: auto !important; margin-right: auto !important; }
    th { background: #111 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    tbody tr:nth-child(even) { background: #f5f5f5 !important; }
  }
`;var wn=`
  * { box-sizing: border-box; }
  @page { size: A4 portrait; margin: 8mm; }
  html, body {
    margin: 0 auto;
    padding: 0;
    background: #fff;
    color: #111;
    width: ${s};
    max-width: ${s};
  }
  body {
    font-family: 'Sarabun', Arial, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .sheet {
    width: 194mm;
    height: 281mm;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr 1fr;
    page-break-after: always;
    break-after: page;
  }
  .sheet:last-child { page-break-after: auto; break-after: auto; }
  .slip {
    border: 1px solid #111;
    margin: -0.5px;
    padding: 3.5mm 4mm 3mm;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    background: #fff;
  }
  .slip.empty { border-style: dashed; border-color: #ccc; }
  header { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
  .code { font-family: ui-monospace, monospace; font-size: 11pt; font-weight: 800; letter-spacing: 0.02em; }
  .period { font-size: 8pt; color: #444; }
  .who { margin-top: 1mm; }
  .name { font-size: 12pt; font-weight: 700; line-height: 1.2; }
  .name-th { font-size: 9pt; color: #333; line-height: 1.25; }
  .lines { margin-top: 2mm; }
  .line { display: flex; justify-content: space-between; gap: 8px; font-size: 8pt; line-height: 1.35; border-bottom: 1px dotted #ddd; padding: 0.4mm 0; }
  .th { color: #666; font-size: 7pt; }
  .amt { font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  footer { margin-top: auto; padding-top: 2mm; border-top: 2px solid #111; }
  .net-label { font-size: 8pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #333; }
  .net { font-size: 20pt; font-weight: 800; line-height: 1.05; text-align: right; font-variant-numeric: tabular-nums; }
  @media print {
    html, body {
      background: #fff !important;
      width: ${s} !important;
      max-width: ${s} !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }
    .sheet {
      margin-left: auto !important;
      margin-right: auto !important;
    }
  }
`;var E={hideBankColumns:!0,bilingualHeaders:!0};var C={nat:{en:"Nat.",th:"\u0E2A\u0E31\u0E0D\u0E0A\u0E32\u0E15\u0E34"},code:{en:"Code",th:"\u0E23\u0E2B\u0E31\u0E2A"},name:{en:"Name",th:"\u0E0A\u0E37\u0E48\u0E2D"},pay:{en:"Pay",th:"\u0E0A\u0E48\u0E2D\u0E07\u0E17\u0E32\u0E07\u0E08\u0E48\u0E32\u0E22"},base:{en:"Base",th:"\u0E10\u0E32\u0E19\u0E40\u0E07\u0E34\u0E19\u0E40\u0E14\u0E37\u0E2D\u0E19"},ot:{en:"OT",th:"\u0E25\u0E48\u0E27\u0E07\u0E40\u0E27\u0E25\u0E32"},bonus:{en:"Bonus",th:"\u0E42\u0E1A\u0E19\u0E31\u0E2A"},special:{en:"Special",th:"\u0E1E\u0E34\u0E40\u0E28\u0E29"},advance:{en:"Advance",th:"\u0E40\u0E1A\u0E34\u0E01\u0E25\u0E48\u0E27\u0E07\u0E2B\u0E19\u0E49\u0E32"},unpaid:{en:"Unpaid",th:"\u0E2B\u0E31\u0E01\u0E02\u0E32\u0E14\u0E07\u0E32\u0E19"},sso:{en:"SSO",th:"\u0E1B\u0E23\u0E30\u0E01\u0E31\u0E19\u0E2A\u0E31\u0E07\u0E04\u0E21"},tax:{en:"Tax",th:"\u0E20\u0E32\u0E29\u0E35"},companyDed:{en:"Co.",th:"\u0E2B\u0E31\u0E01\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17"},net:{en:"Amount Salary",th:"\u0E22\u0E2D\u0E14\u0E40\u0E07\u0E34\u0E19\u0E40\u0E14\u0E37\u0E2D\u0E19"},bank:{en:"Bank",th:"\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23"},account:{en:"Account",th:"\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E0D\u0E0A\u0E35"}},D={employees:{en:"Employees",th:"\u0E1E\u0E19\u0E31\u0E01\u0E07\u0E32\u0E19"},totalNet:{en:"Total Amount Salary",th:"\u0E22\u0E2D\u0E14\u0E40\u0E07\u0E34\u0E19\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E23\u0E27\u0E21"},baseSum:{en:"Base sum",th:"\u0E10\u0E32\u0E19\u0E23\u0E27\u0E21"},otSum:{en:"OT sum",th:"OT \u0E23\u0E27\u0E21"},bankNet:{en:"Bank net",th:"\u0E2A\u0E38\u0E17\u0E18\u0E34\u0E42\u0E2D\u0E19"},cashNet:{en:"Cash net",th:"\u0E2A\u0E38\u0E17\u0E18\u0E34\u0E40\u0E07\u0E34\u0E19\u0E2A\u0E14"}};function R(e){return new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e||0)}function a(e){return`\u0E3F${R(e)}`}function p(e){return e<=0?a(0):`-\u0E3F${R(e)}`}function ie(e){return e.line_live||e.net_is_estimate&&e.net_pay>0?`<span class="net">${a(e.net_pay)}</span>`:a(0)}function se(e){if(e.is_daily&&e.daily_rate>0)return`${a(e.daily_rate)}<br/><small>${e.work_days}d</small>`;if(e.base>0){let n=e.work_days>0?`<br/><small>${e.work_days}d</small>`:"";return`${a(e.base)}${n}`}return a(0)}function le(e){return e.ot_hours>0||e.ot_pay>0?`${e.ot_hours>0?`${e.ot_hours}h \xB7 `:""}${a(e.ot_pay)}`:a(0)}function de(e){if(e.unpaid_amount>0||e.leave_days>0){let n=e.leave_days>0?` <small>${e.leave_days}d</small>`:"";return`${p(e.unpaid_amount)}${n}`}return a(0)}var ue=`
  * { box-sizing: border-box; }
  @page { size: A4 landscape; margin: ${g}; }
  html, body {
    margin: 0 auto;
    padding: 0;
    width: ${s};
    max-width: ${s};
    background: #fff;
    color: #111;
  }
  body { font-family: 'Sarabun', system-ui, sans-serif; font-size: 9pt; }
  .print-surface { width: 100%; max-width: 277mm; margin: 0 auto; }
  .print-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 2px solid #111;
    padding-bottom: 8px;
    margin-bottom: 10px;
  }
  .co-name { font-size: 12pt; font-weight: 800; }
  .co-muted { font-size: 8pt; color: #444; line-height: 1.35; }
  .doc-tag { font-size: 14pt; font-weight: 800; letter-spacing: 0.12em; }
  h1 { font-size: 13pt; margin: 0 0 4px; }
  .sub { font-size: 8pt; color: #555; margin-bottom: 10px; }
  .summary { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; padding: 8px 10px; border: 1px solid #ccc; }
  .scard { min-width: 110px; }
  .scard .label { font-size: 7pt; font-weight: 700; text-transform: uppercase; color: #666; }
  .scard .val { font-size: 11pt; font-weight: 800; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; font-size: 7.5pt; }
  th, td { border: 1px solid #333; padding: 4px 5px; vertical-align: top; color: #111; }
  th {
    background: #111;
    color: #fff;
    font-size: 7pt;
    text-align: left;
    vertical-align: top;
    font-weight: 800;
  }
  th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; }
  th .th-en { display: block; font-weight: 900; line-height: 1.15; letter-spacing: 0.02em; }
  th .th-th { display: block; font-weight: 800; font-size: 6.5pt; opacity: 0.95; line-height: 1.2; margin-top: 1px; }
  .scard .label-th { font-size: 6.5pt; font-weight: 600; color: #888; margin-top: 1px; }
  td small { font-size: 6.5pt; color: #555; }
  tfoot td { font-weight: 800; background: #f0f0f0; }
  .net { font-weight: 800; }
  @media print {
    html, body { width: ${s} !important; margin-left: auto !important; margin-right: auto !important; }
    th { font-weight: 800 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    th .th-en { font-weight: 900 !important; }
    th .th-th { font-weight: 800 !important; }
  }
`;function i(e,n,u=!1){let{en:c,th:b}=C[e],y=u?' class="num"':"";return n.bilingualHeaders?`<th${y}><span class="th-en">${r(c)}</span><span class="th-th">${r(b)}</span></th>`:`<th${y}><span class="th-en">${r(c)}</span></th>`}function m(e,n,u){return u.bilingualHeaders?`${r(e)}<div class="label-th">${r(n)}</div>`:r(e)}function ce(e){return`
    <div class="co">
      <div>
        <div class="co-name">${r(e.name)}</div>
        ${e.nameTh?`<div class="co-muted">${r(e.nameTh)}</div>`:""}
        ${e.address?`<div class="co-muted">${r(e.address)}</div>`:""}
        ${e.taxId?`<div class="co-muted">Tax ID ${r(e.taxId)}</div>`:""}
      </div>
    </div>`}function me(e){let{rows:n,year:u,month:c,periodEn:b,periodTh:y,company:N,printedAt:v}=e,o=e.printSettings??E,f=o.hideBankColumns,l=D,P=n.reduce((t,d)=>t+(d.line_live||d.net_is_estimate&&d.net_pay>0?d.net_pay:0),0),k=n.reduce((t,d)=>t+d.base,0),w=n.reduce((t,d)=>t+d.ot_pay,0),B=n.filter(t=>t.payment_label==="Bank").reduce((t,d)=>t+d.net_pay,0),M=n.filter(t=>t.payment_label==="Cash").reduce((t,d)=>t+d.net_pay,0),I=n.map(t=>`<tr>
      <td>${r(t.country)}</td>
      <td class="mono">${r(t.employee_code)}</td>
      <td>${r(t.name)}</td>
      <td>${r(t.payment_label)}</td>
      <td class="num">${se(t)}</td>
      <td class="num">${le(t)}</td>
      <td class="num">${a(t.bonus)}</td>
      <td class="num">${a(t.special)}</td>
      <td class="num">${p(t.advance_amount)}</td>
      <td class="num">${de(t)}</td>
      <td class="num">${p(t.sso)}</td>
      <td class="num">${p(t.tax)}</td>
      <td class="num">${p(t.company_deduction)}</td>
      <td class="num">${ie(t)}</td>
      ${f?"":`<td>${r(t.bank_name)}</td><td class="mono">${r(t.bank_account)}</td>`}
    </tr>`).join(""),F=f?14:16,O=o.bilingualHeaders?'PAYROLL<br/><span style="font-size:9pt;letter-spacing:0.06em">\u0E40\u0E07\u0E34\u0E19\u0E40\u0E14\u0E37\u0E2D\u0E19</span>':"PAYROLL",H=o.bilingualHeaders?`Printed ${r(v)} \xB7 ${n.length} employees \xB7 \u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E08\u0E2D`:`Printed ${r(v)} \xB7 ${n.length} employees \xB7 matches dashboard list`,z=L(u,c,"Payroll");return`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${r(z)}</title>
<style>${ue}</style></head><body>
<div class="print-surface">
  <div class="print-head">
    ${ce(N)}
    <div class="doc-tag">${O}</div>
  </div>
  <h1>Payroll \xB7 ${r(b)} / \u0E40\u0E07\u0E34\u0E19\u0E40\u0E14\u0E37\u0E2D\u0E19 ${r(y)}</h1>
  <p class="sub">${H}</p>
  <div class="summary">
    <div class="scard"><div class="label">${m(l.employees.en,l.employees.th,o)}</div><div class="val">${n.length}</div></div>
    <div class="scard"><div class="label">${m(l.totalNet.en,l.totalNet.th,o)}</div><div class="val">${a(P)}</div></div>
    <div class="scard"><div class="label">${m(l.baseSum.en,l.baseSum.th,o)}</div><div class="val">${a(k)}</div></div>
    <div class="scard"><div class="label">${m(l.otSum.en,l.otSum.th,o)}</div><div class="val">${a(w)}</div></div>
    <div class="scard"><div class="label">${m(l.bankNet.en,l.bankNet.th,o)}</div><div class="val">${a(B)}</div></div>
    <div class="scard"><div class="label">${m(l.cashNet.en,l.cashNet.th,o)}</div><div class="val">${a(M)}</div></div>
  </div>
  <table>
    <thead><tr>
      ${i("nat",o)}
      ${i("code",o)}
      ${i("name",o)}
      ${i("pay",o)}
      ${i("base",o,!0)}
      ${i("ot",o,!0)}
      ${i("bonus",o,!0)}
      ${i("special",o,!0)}
      ${i("advance",o,!0)}
      ${i("unpaid",o,!0)}
      ${i("sso",o,!0)}
      ${i("tax",o,!0)}
      ${i("companyDed",o,!0)}
      ${i("net",o,!0)}
      ${f?"":`${i("bank",o)}${i("account",o)}`}
    </tr></thead>
    <tbody>${I||`<tr><td colspan="${F}">No records</td></tr>`}</tbody>
    <tfoot><tr>
      <td colspan="4">Total (${n.length})</td>
      <td class="num">${a(k)}</td>
      <td class="num">${a(w)}</td>
      <td colspan="7"></td>
      <td class="num">${a(P)}</td>
      ${f?"":'<td colspan="2"></td>'}
    </tr></tfoot>
  </table>
</div>
</body></html>`}export{me as buildPayrollListPrintHtml};
