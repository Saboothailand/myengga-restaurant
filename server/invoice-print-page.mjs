import {need} from './security.mjs';

const labels={
 ko:['인쇄 / PDF 저장','목록으로 돌아가기'],
 en:['Print / Save PDF','Back to documents'],
 th:['พิมพ์ / บันทึก PDF','กลับไปที่รายการเอกสาร'],
 my:['ပုံနှိပ် / PDF သိမ်းရန်','စာရွက်စာတမ်းစာရင်းသို့ ပြန်သွားရန်'],
};

export async function invoicePrintForm(req){
 need(req.headers.get('Content-Type')?.split(';')[0]==='application/x-www-form-urlencoded',415);
 need(Number(req.headers.get('Content-Length')||0)<=1024,413);
 const form=await req.text();
 need(form.length<=1024,413);
 return Object.fromEntries(new URLSearchParams(form));
}

export function invoicePrintPage(req,html,language,format){
 const ui=Object.hasOwn(labels,language)?language:'ko';
 const [print,back]=labels[ui];
 const path=new URL(req.url).pathname.startsWith('/api/admin/')?'/admin?section=tax-invoices':'/cashier#documents';
 const controls='<nav data-invoice-print-controls data-format="'+format+'" lang="'+ui+'"><button type="button" disabled>'+print+'</button> <a href="'+path+'">'+back+'</a></nav>';
 const viewport=format==='80'?'<meta name="viewport" content="width=device-width, initial-scale=1">':'';
 const style=`${viewport}<style>
 [data-invoice-print-controls]{position:sticky;top:0;z-index:1;padding:10px 12px;background:white;color:#18382b;font:14px/1.4 system-ui,sans-serif;border-bottom:1px solid #d8d2c4;display:flex;flex-wrap:wrap;gap:12px;align-items:center}
 [data-invoice-print-controls] button{border:1px solid #18382b;background:#18382b;color:white;font:inherit;border-radius:4px;padding:8px 12px;cursor:pointer}
 [data-invoice-print-controls] a{color:inherit}
 @media print{[data-invoice-print-controls]{display:none!important}}
 </style><script type="module" src="/invoice-print-page.mjs?v=20261228-invoice-mobile-qa"></script>`;
 return new Response(html.replace('</head>',style+'</head>').replace('<body>','<body>'+controls),{headers:{
  'Content-Type':'text/html; charset=utf-8',
  'Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, nofollow',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
 }});
}
