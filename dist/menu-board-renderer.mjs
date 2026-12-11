import {paintMenuPaper} from './menu-paper.mjs';
import {menuNumber,numberedMenuName} from './menu-number.mjs';
export async function menuBoardFonts(){
 await Promise.all([document.fonts.load('38px MenuMyeongjo','명가 차림표'),document.fonts.load('28px "Noto Serif Thai"','เมนู ฿')]);await document.fonts.ready;
}
const roman={등심:'Deung Shim',생갈비:'Saeng Galbi',양념갈비:'Yangnyeom Galbi',안창살:'Anchangsal',갈비찜:'Galbi Jjim',곱창:'Gopchang',막창:'Mak Chang','L.A. 갈비':'L.A. Galbi',우설:'Woo Sul',갈비살:'Galbi Sal',차돌박이:'Chadol Bagee',떡갈비:'Ddeok Galbi',야채불고기:'Veg. Bulgogi',불고기:'Bulgogi',숯불고기:'Sut Bulgogi',육회:'Yuk-Hoe',삼겹살:'Samgyupsal',항정살:'Hangjungsal',고추장삼겹살:'Gochujang Pork',목살:'Mok Sal',보쌈:'Bossam',돼지생갈비:'Dwaeji Saenggalbi',돼지갈비:'Dwaeji Galbi','아롱사태 수육':'Arong Suyuk',오리주물럭:'Ori Jumulluk',닭주물럭:'Dak Jumulluk',닭불고기:'Dak Bulgogi',새우구이:'Saewoo BBQ',시사모구이:'Sisamo BBQ',오징어구이:'Ojinguh BBQ',오징어숙회:'Ojinguh Sukhwe',닭개장:'Dak Gye Jang',우거지탕:'Ugeoji Tang',콩나물김치국:'Kongnamul Kimchiguk',황태찌개:'Hwangtae Jjigae',해물탕:'Haemul Tang',감자탕:'Gamjatang',된장찌개:'Doenjang Jjigae',순두부찌개:'Sundubu Jjigae',김치찌개:'Kimchi Jjigae',콩비지찌개:'Kongbiji Jjigae',도가니탕:'Dogani Tang',부대찌개:'Budae Jjigae',해물된장:'Haemul Doenjang',생선구이:'Saengseon Gui',물냉면:'Mul Naengmyeon',비빔냉면:'Bibim Naengmyeon',회냉면:'Hoe Naengmyeon',칡냉면:'Chik Naengmyeon',잔치국수:'Janchi Guksu',콩국수:'Kong Guksu',칼국수:'Kalguksu',알밥:'Albap',육회비빔밥:'Yukhoe Bibimbap',비빔밥:'Bibimbap',돌솥비빔밥:'Dolsot Bibimbap',불고기비빔밥:'Bulgogi Bibimbap',김치돌솥비빔밥:'Kimchi Dolsot Bibimbap',오징어비빔밥:'Ojinguh Bibimbap',미역국:'Miyeok Guk',제육볶음:'Jeyuk Bokkeum',두부김치:'Dubu Kimchi',잡채:'Japchae',낙지볶음:'Nakji Bokkeum',오징어볶음:'Ojinguh Bokkeum',파전:'Pajeon',녹두전:'Nokdu Jeon',김치전:'Kimchi Jeon',구절판:'Gujeolpan',떡볶이:'Tteokbokki',치즈떡볶이:'Cheese Tteokbokki',떡만두국:'Tteok Mandutguk',떡라면:'Tteok Ramyeon',짜장면:'Jjajangmyeon',김밥:'Gimbap',갈비김밥:'Galbi Gimbap',회무침:'Hwe Muchim',회덮밥:'Hwedeopbap',보리비빔밥:'Bori Bibimbap',연어장:'Yeoneo Jang',간장새우:'Ganjang Saewoo',소주:'Soju',맥주:'Beer','삿포로 맥주':'Sapporo',막걸리:'Makgeolli',백세주:'Baekseju',복분자:'Bokbunja',설중매:'Seoljungmae',청하:'Chungha','오렌지 주스':'Orange Juice',인삼차:'Insam Cha',둥굴레차:'Dungulle Cha',소다:'Soda','콜라 / 사이다':'Cola / Saida',공깃밥:'Rice',물:'Water'};
const amounts=price=>String(price).match(/\d[\d,]*(?:\.\d{1,2})?/g)||[];
export async function drawMenuBoard(plan,loadImage,{paper=paintMenuPaper,approvedPhoto,logoImage}={}){
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=2500;
 const c=canvas.getContext('2d'),cream='#ffffff',gold='#ffffff',warnings=[],textBounds=[];
 const byName=name=>plan.items.find(m=>m.ko===name);
 const line=(value,x,y,font,color=cream)=>{c.font=font;c.fillStyle=color;const m=c.measureText(String(value));textBounds.push({text:String(value),left:x-m.actualBoundingBoxLeft,right:x+m.actualBoundingBoxRight,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent,font,color});c.fillText(String(value),x,y)};
 const width=(value,font)=>{c.font=font;return c.measureText(String(value)).width};
 const rule=(x,y,w)=>{c.strokeStyle='#d7cdb850';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke()};
 const money=(value,right,y,size=48)=>{const s=String(value);const w=width(s,`${size}px "Times New Roman",Times,serif`);c.textAlign='right';line(s,right-32,y,`${size}px "Times New Roman",Times,serif`);line('฿',right,y,`${Math.round(size*.84)}px "Noto Serif Thai",serif`);c.textAlign='left';return w+37};
 const single=(text,x,y,w,size,family,color)=>{const fit=Math.min(1,w/Math.max(1,width(text,`${size}px ${family}`)));line(text,x,y,`${Math.floor(size*fit)}px ${family}`,color)};
 const photo=async box=>{
  const m=byName(box.name),img=approvedPhoto?await approvedPhoto(box):m&&await loadImage(m.image);if(!img){warnings.push('missing photo: '+box.name);return}
  const {x,y,w,h}=box,recenter=m.image==='assets/saenggalbi-v2.jpg',scale=Math.max(w/img.width,h/img.height)*(recenter?1.3:1),sw=w/scale,sh=h/scale;
  if(approvedPhoto)c.drawImage(img,x,y,w,h);else if(box.fit==='contain'||['assets/yukhoe-selected-v2-20261211.jpg','assets/bossam-original-20261211.jpg','assets/arong-suyuk-selected-20261211.jpg','assets/ddeokgalbi-selected-20261211.jpg'].includes(m.image)||m.image?.includes('assets/menu-vessels-20261211/')){const fit=Math.min((w-4)/img.width,(h-4)/img.height),dw=img.width*fit,dh=img.height*fit;c.fillStyle='#1f1e1b';c.fillRect(x,y,w,h);c.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}else c.drawImage(img,(img.width-sw)*(recenter?1:.5),(img.height-sh)/2,sw,sh,x,y,w,h);c.strokeStyle='#89734b55';c.strokeRect(x,y,w,h);
  const badge=menuNumber(m);
  if(badge&&badge!=='—'){
   c.save();const cx=x+w-40,cy=y+h-40;c.fillStyle='#151515';c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();c.arc(cx,cy,36,0,Math.PI*2);c.fill();c.stroke();
   const size=Math.min(46,46*60/Math.max(1,width(badge,'bold 46px Arial,sans-serif')));c.font=`bold ${size}px Arial,sans-serif`;c.textAlign='left';c.textBaseline='alphabetic';const m=c.measureText(badge);const tx=cx-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2,ty=cy+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;line(badge,tx,ty,c.font,'#ffffff');c.restore();
  }
  if(y+h>2350)warnings.push('photo below safe area: '+box.name);
 };
 const row=box=>{
  const m=byName(box.name);if(!m)return;const {x,y}=box,w=box.w||685,name=box.heading||m.ko,number=menuNumber(m);
  let price=box.hidePrice?'':box.priceMode==='first'?'S '+amounts(m.price)[0]:box.priceMode==='last'?'L '+amounts(m.price).at(-1):m.price;
  if(box.priceNames)price=[...new Set(box.priceNames.map(n=>byName(n)?.price).filter(Boolean))].join(' / ');
  const compact=!!box.compact,baseline=y+(compact?36:43),numberSize=compact?46:54;
  const label=number&&number!=='—'?number+'. ':'';
  const numberWidth=label?width(label,`${numberSize}px "Times New Roman",serif`)+8:0;
  const priceSize=box.priceNames?51:compact?52:58,pw=price?money(price,x+w,baseline,priceSize):0;
  const available=w-numberWidth-pw-18,koSize=Math.min(compact?44:50,available/Math.max(1,width(name,'50px MenuMyeongjo,serif'))*50);
  if(koSize<36)warnings.push('small Korean title: '+name);
  let cursor=x;if(label){line(label,cursor,baseline,`${numberSize}px "Times New Roman",serif`);cursor+=numberWidth}
  line(name,cursor,baseline,`${koSize}px MenuMyeongjo,serif`);
  rule(x,y+(compact?45:55),w);
  const en=box.roman||m.roman||roman[m.ko]||m.en;
  const fitted=(value,base,size,family)=>{const fit=Math.min(size,size*w/Math.max(1,width(value,`${size}px ${family}`)));if(fit<size*.82)warnings.push('small line: '+name+' / '+value);line(value,x,base,`${fit}px ${family}`,'#ffffff')};
  if(compact)fitted(en+' · '+(box.description||m.en),y+82,32,'"Times New Roman",serif');
  else{fitted(en,y+82,36,'"Times New Roman",serif');fitted(box.description||m.en,y+118,36,'"Times New Roman",serif')}
  fitted(m.th||'',y+(compact?129:163),compact?29:31,'"Noto Serif Thai",serif');
  let bottom=y+(compact?147:176);
  for(const [i,v]of(box.variants||[]).entries()){
   const amount=v.name?byName(v.name)?.price:amounts(m.price)[v.amount];if(!amount)continue;const baseline=y+216+i*57;
   const label=v.name?numberedMenuName(byName(v.name),v.label):v.label;
   single(label,x,baseline,w-180,34,'"Times New Roman",MenuMyeongjo,serif','#ffffff');money(amount,x+w,baseline,49);bottom=baseline+15;
  }
  if(bottom>2350)warnings.push('text below safe area: '+name);
 };
 paper(c,1600,2500);
 const logo=logoImage||await loadImage('assets/myeongga-calligraphy-gold.svg');if(logo)c.drawImage(logo,630,87,340,112);else warnings.push('logo missing');
 c.textAlign='center';line('MYEONG GA · KOREAN TOWN',800,232,'24px "Times New Roman",serif',gold);c.textAlign='left';
 rule(91,plan.titleY,1418);rule(91,plan.titleY+110,1418);c.fillStyle='#805a3b30';c.fillRect(91,plan.titleY,1418,110);
 const kw=width(plan.ko,'60px MenuMyeongjo,serif'),ew=width(plan.en,'38px "Times New Roman",serif'),start=(1600-kw-ew-35)/2;
 line(plan.ko,start,plan.titleY+71,'60px MenuMyeongjo,serif');line(plan.en,start+kw+35,plan.titleY+70,'38px "Times New Roman",serif',gold);
 await Promise.all(plan.photos.map(box=>photo(box)));
 for(const box of plan.artworks||[]){const img=await loadImage(box.image);if(!img){warnings.push('missing artwork: '+box.alt);continue}const fit=Math.min(box.w/img.width,box.h/img.height),w=img.width*fit,h=img.height*fit;c.drawImage(img,box.x+(box.w-w)/2,box.y+(box.h-h)/2,w,h)}
 for(const section of plan.sections||[])line(section.label,section.x,section.y,'23px "Times New Roman",serif',gold);
 plan.rows.forEach(row);
 rule(91,2378,1418);line('MYEONG GA · BANGKOK',91,2415,'22px "Times New Roman",serif',gold);line('PRICES IN THAI BAHT',800,2415,'22px "Times New Roman",serif',gold);line(plan.num,1480,2415,'22px "Times New Roman",serif',gold);
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',plan.ko+' · '+plan.items.map(m=>numberedMenuName(m,m.ko)+' '+m.price+' ฿').join(', '));canvas.dataset.layoutWarnings=JSON.stringify(warnings);canvas.dataset.textBounds=JSON.stringify(textBounds);return canvas;
}
