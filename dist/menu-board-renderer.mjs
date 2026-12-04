import {menuNumber,numberedMenuName} from './menu-number.mjs';
export async function menuBoardFonts(){
 await Promise.all([document.fonts.load('38px MenuMyeongjo','명가 차림표'),document.fonts.load('28px "Noto Serif Thai"','เมนู ฿')]);await document.fonts.ready;
}
const roman={등심:'Deung Shim',생갈비:'Saeng Galbi',양념갈비:'Yangnyeom Galbi',안창살:'Anchangsal',갈비찜:'Galbi Jjim',곱창:'Gopchang',막창:'Mak Chang','L.A. 갈비':'L.A. Galbi',우설:'Woo Sul',갈비살:'Galbi Sal',차돌박이:'Chadol Bagee',떡갈비:'Ddeok Galbi',야채불고기:'Veg. Bulgogi',불고기:'Bulgogi',숯불고기:'Sut Bulgogi',육회:'Yuk-Hoe',삼겹살:'Samgyupsal',항정살:'Hangjungsal',고추장삼겹살:'Gochujang Pork',목살:'Mok Sal',보쌈:'Bossam',돼지생갈비:'Dwaeji Saenggalbi',돼지갈비:'Dwaeji Galbi','아롱사태 수육':'Arong Suyuk',오리주물럭:'Ori Jumulluk',닭주물럭:'Dak Jumulluk',닭불고기:'Dak Bulgogi',새우구이:'Saewoo BBQ',시사모구이:'Sisamo BBQ',오징어구이:'Ojinguh BBQ',오징어숙회:'Ojinguh Sukhwe',닭개장:'Dak Gye Jang',우거지탕:'Ugeoji Tang',콩나물김치국:'Kongnamul Kimchiguk',황태찌개:'Hwangtae Jjigae',해물탕:'Haemul Tang',감자탕:'Gamjatang',된장찌개:'Doenjang Jjigae',순두부찌개:'Sundubu Jjigae',김치찌개:'Kimchi Jjigae',콩비지찌개:'Kongbiji Jjigae',도가니탕:'Dogani Tang',부대찌개:'Budae Jjigae',해물된장:'Haemul Doenjang',생선구이:'Saengseon Gui',물냉면:'Mul Naengmyeon',비빔냉면:'Bibim Naengmyeon',회냉면:'Hoe Naengmyeon',칡냉면:'Chik Naengmyeon',잔치국수:'Janchi Guksu',콩국수:'Kong Guksu',칼국수:'Kalguksu',알밥:'Albap',육회비빔밥:'Yukhoe Bibimbap',비빔밥:'Bibimbap',돌솥비빔밥:'Dolsot Bibimbap',불고기비빔밥:'Bulgogi Bibimbap',김치돌솥비빔밥:'Kimchi Dolsot Bibimbap',오징어비빔밥:'Ojinguh Bibimbap',미역국:'Miyeok Guk',제육볶음:'Jeyuk Bokkeum',두부김치:'Dubu Kimchi',잡채:'Japchae',낙지볶음:'Nakji Bokkeum',오징어볶음:'Ojinguh Bokkeum',파전:'Pajeon',녹두전:'Nokdu Jeon',김치전:'Kimchi Jeon',구절판:'Gujeolpan',떡볶이:'Tteokbokki',치즈떡볶이:'Cheese Tteokbokki',떡만두국:'Tteok Mandutguk',떡라면:'Tteok Ramyeon',짜장면:'Jjajangmyeon',김밥:'Gimbap',갈비김밥:'Galbi Gimbap',회무침:'Hwe Muchim',회덮밥:'Hwedeopbap',보리비빔밥:'Bori Bibimbap',연어장:'Yeoneo Jang',간장새우:'Ganjang Saewoo',소주:'Soju',맥주:'Beer','삿포로 맥주':'Sapporo',막걸리:'Makgeolli',백세주:'Baekseju',복분자:'Bokbunja',설중매:'Seoljungmae',청하:'Chungha','오렌지 주스':'Orange Juice',인삼차:'Insam Cha',둥굴레차:'Dungulle Cha',소다:'Soda','콜라 / 사이다':'Cola / Saida',공깃밥:'Rice',물:'Water'};
const amounts=price=>String(price).match(/\d[\d,]*(?:\.\d{1,2})?/g)||[];
export async function drawMenuBoard(plan,loadImage){
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=2500;
 const c=canvas.getContext('2d'),cream='#eee6d5',gold='#c6ad78',warnings=[];
 const byName=name=>plan.items.find(m=>m.ko===name);
 const line=(value,x,y,font,color=cream)=>{c.font=font;c.fillStyle=color;c.fillText(String(value),x,y)};
 const width=(value,font)=>{c.font=font;return c.measureText(String(value)).width};
 const rule=(x,y,w)=>{c.strokeStyle='#86714a';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke()};
 const money=(value,right,y,size=48)=>{const s=String(value);const w=width(s,`${size}px "Times New Roman",Times,serif`);c.textAlign='right';line(s,right-32,y,`${size}px "Times New Roman",Times,serif`);line('฿',right,y,`${Math.round(size*.84)}px "Noto Serif Thai",serif`);c.textAlign='left';return w+37};
 const single=(text,x,y,w,size,family,color)=>{const fit=Math.min(1,w/Math.max(1,width(text,`${size}px ${family}`)));line(text,x,y,`${Math.floor(size*fit)}px ${family}`,color)};
 const photo=async box=>{
  const m=byName(box.name),img=m&&await loadImage(m.image);if(!img){warnings.push('missing photo: '+box.name);return}
  const {x,y,w,h}=box,recenter=m.image==='assets/saenggalbi-v2.jpg',scale=Math.max(w/img.width,h/img.height)*(recenter?1.3:1),sw=w/scale,sh=h/scale;
  c.drawImage(img,(img.width-sw)*(recenter?1:.5),(img.height-sh)/2,sw,sh,x,y,w,h);c.strokeStyle='#89734b55';c.strokeRect(x,y,w,h);
  const badge=menuNumber(m);
  if(badge&&badge!=='—'){c.fillStyle='#11110fea';c.beginPath();c.arc(x+w-37,y+h-36,24,0,Math.PI*2);c.fill();c.strokeStyle=gold;c.stroke();c.textAlign='center';line(badge,x+w-37,y+h-26,'28px "Times New Roman",serif',gold);c.textAlign='left'}
  if(y+h>2350)warnings.push('photo below safe area: '+box.name);
 };
 const row=box=>{
  const m=byName(box.name);if(!m)return;const {x,y}=box,w=box.w||685,name=box.heading||m.ko,number=menuNumber(m);
  let price=box.hidePrice?'':box.priceMode==='first'?'S '+amounts(m.price)[0]:box.priceMode==='last'?'L '+amounts(m.price).at(-1):m.price;
  if(box.priceNames)price=[...new Set(box.priceNames.map(n=>byName(n)?.price).filter(Boolean))].join(' / ');
  const size=box.compact?36:38,pw=price?money(price,x+w,y+48,box.priceNames?42:48):0;
  let cursor=x;if(number&&number!=='—'){const label=number+'. ';line(label,cursor,y+47,'28px "Times New Roman",serif',gold);cursor+=width(label,'28px "Times New Roman",serif')+8}
  const en=box.roman||m.roman||roman[m.ko]||m.en,kWidth=width(name,`${size}px MenuMyeongjo,serif`),eWidth=width(en,'28px "Times New Roman",serif');
  const fit=Math.min(1,(x+w-pw-18-cursor)/(kWidth+eWidth+13));
  if(fit<.63)warnings.push('small title: '+name);
  line(name,cursor,y+47,`${Math.floor(size*fit)}px MenuMyeongjo,serif`);cursor+=kWidth*fit+13;line(en,cursor,y+47,`${Math.floor(28*fit)}px "Times New Roman",serif`);
  rule(x,y+68,w);
  const desc=box.description||m.en;single(desc,x,y+(box.compact?103:111),w,box.compact?26:29,'"Times New Roman",serif','#d4c9b5');
  single(m.th||'',x,y+(box.compact?139:158),w,26,'"Noto Serif Thai",serif','#bfae8b');
  let bottom=y+(box.compact?151:173);
  for(const [i,v]of(box.variants||[]).entries()){
   const amount=v.name?byName(v.name)?.price:amounts(m.price)[v.amount];if(!amount)continue;const baseline=y+208+i*55;
   const label=v.name?numberedMenuName(byName(v.name),v.label):v.label;
   single(label,x,baseline,w-160,29,'"Times New Roman",MenuMyeongjo,serif',gold);money(amount,x+w,baseline,42);bottom=baseline+15;
  }
  if(bottom>2350)warnings.push('text below safe area: '+name);
 };
 c.fillStyle='#11110f';c.fillRect(0,0,1600,2500);c.strokeStyle='#a88e59';c.strokeRect(48,48,1504,2404);
 for(const[x,y]of[[59,59],[1518,59],[59,2418],[1518,2418]])c.strokeRect(x,y,23,23);
 const logo=await loadImage('assets/myeongga-calligraphy-gold.svg');if(logo)c.drawImage(logo,630,87,340,112);else warnings.push('logo missing');
 c.textAlign='center';line('MYEONG GA · KOREAN TOWN',800,232,'20px "Times New Roman",serif',gold);c.textAlign='left';
 rule(91,plan.titleY,1418);rule(91,plan.titleY+110,1418);c.fillStyle='#b5965410';c.fillRect(91,plan.titleY,1418,110);
 const kw=width(plan.ko,'49px MenuMyeongjo,serif'),ew=width(plan.en,'31px "Times New Roman",serif'),start=(1600-kw-ew-35)/2;
 line(plan.ko,start,plan.titleY+71,'49px MenuMyeongjo,serif');line(plan.en,start+kw+35,plan.titleY+70,'31px "Times New Roman",serif',gold);
 await Promise.all(plan.photos.map(box=>photo(box)));
 for(const section of plan.sections||[])line(section.label,section.x,section.y,'19px "Times New Roman",serif',gold);
 plan.rows.forEach(row);
 rule(91,2378,1418);line('MYEONG GA · BANGKOK',91,2415,'17px "Times New Roman",serif',gold);line('PRICES IN THAI BAHT',800,2415,'17px "Times New Roman",serif',gold);line(plan.num,1480,2415,'17px "Times New Roman",serif',gold);
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',plan.ko+' · '+plan.items.map(m=>numberedMenuName(m,m.ko)+' '+m.price+' ฿').join(', '));canvas.dataset.layoutWarnings=JSON.stringify(warnings);return canvas;
}
