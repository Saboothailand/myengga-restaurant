// Live menu data drives both the website preview and the downloadable menu book.
const roman={삼겹살:'Samgyupsal',항정살:'Hangjungsal',고추장삼겹살:'Gochujang Pork',목살:'Mok Sal',보쌈:'Bossam',돼지생갈비:'Dwaeji Saenggalbi',돼지갈비:'Dwaeji Galbi',물냉면:'Mul Naengmyeon',비빔냉면:'Bibim Naengmyeon',회냉면:'Hoe Naengmyeon',칡냉면:'Chik Naengmyeon',잔치국수:'Janchi Guksu',콩국수:'Kong Guksu',칼국수:'Kalguksu',소주:'Soju',맥주:'Beer','삿포로 맥주':'Sapporo',막걸리:'Makgeolli',백세주:'Baekseju',복분자:'Bokbunja',설중매:'Seoljungmae',청하:'Chungha','오렌지 주스':'Orange Juice',인삼차:'Insam Cha',둥굴레차:'Dungulle Cha',소다:'Soda','콜라 / 사이다':'Cola / Saida',공깃밥:'Rice',물:'Water'};
const titles={pork:['돼지고기','PORK SELECTION','03'],soups:['탕류','KOREAN SOUPS','04'],noodles:['면류','NOODLES','07'],drinks:['음료 및 주류','BEVERAGES & SPIRITS','11']};
const labels={돼지고기:'pork',탕:'soups',면:'noodles','음료 · 주류':'drinks'};
const drinkLeft=['소주','맥주','막걸리','화요 17도','화요 25도','화요 41도','백세주','복분자','설중매'];
const drinkRight=['오렌지 주스','인삼차','둥굴레차','소다','콜라 / 사이다','공깃밥','청하','물'];
export function menuBoardPlan(category){
 const key=category.slug||labels[category.label];if(!titles[key])return null;
 const items=category.items,byNo=n=>items.find(m=>m.no===String(n));
 const expected=key==='pork'?[15,16,17,18,19,20,21]:key==='soups'?[30,31,32,33,34,35]:key==='noodles'?[50,51,52,53,54,55,56]:null;
 const chosen=expected?expected.map(byNo).filter(Boolean):[...drinkLeft,...drinkRight,'삿포로 맥주'].map(name=>items.find(m=>m.ko===name)).filter(Boolean);
 if(expected&&chosen.length!==expected.length)return null;
 return {key,category:category.label,items:chosen,remaining:items.filter(m=>!chosen.includes(m))};
}
export async function menuBoardFonts(){
 await Promise.all([document.fonts.load('38px MenuMyeongjo','명가 차림표'),document.fonts.load('28px "Noto Serif Thai"','เมนู ฿')]);
 await document.fonts.ready;
}
export async function drawMenuBoard(plan,loadImage){
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=2500;
 const c=canvas.getContext('2d'),cream='#eee6d5',gold='#c6ad78',muted='#d4c9b5';
 const rule=(x,y,w)=>{c.strokeStyle='#86714a';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke()};
 const line=(value,x,y,font,color=cream)=>{c.font=font;c.fillStyle=color;c.fillText(value,x,y)};
 const wrap=(value,x,y,w,font,lineHeight=37)=>{c.font=font;let row='',dy=0;for(const word of String(value).split(' ')){const next=row?row+' '+word:word;if(row&&c.measureText(next).width>w){c.fillText(row,x,y+dy);dy+=lineHeight;row=word}else row=next}if(row)c.fillText(row,x,y+dy);return dy+lineHeight};
 const money=(value,right,y,size=48)=>{const s=String(value).replaceAll(/\bS\b/g,'S').replaceAll(/\bL\b/g,'L');c.font=`${size}px "Times New Roman",Times,serif`;const width=c.measureText(s).width;c.textAlign='right';c.fillStyle=cream;c.fillText(s,right-32,y);c.font=`${Math.round(size*.84)}px "Noto Serif Thai",serif`;c.fillText('฿',right,y);c.textAlign='left';return width+37};
 const photo=async(m,x,y,w,h)=>{if(!m)return;const img=await loadImage(m.image);if(!img)return;const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale;c.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);c.strokeStyle='#89734b55';c.strokeRect(x,y,w,h);c.fillStyle='#11110fea';c.beginPath();c.arc(x+w-37,y+h-36,24,0,Math.PI*2);c.fill();c.strokeStyle=gold;c.stroke();c.textAlign='center';line(m.no,x+w-37,y+h-26,'28px "Times New Roman",serif',gold);c.textAlign='left'};
 const byNo=n=>plan.items.find(m=>m.no===String(n)),byName=name=>plan.items.find(m=>m.ko===name);
 const row=(m,x,y,w=685,{no=true,price=m?.price,small=false,heading}={})=>{
  if(!m)return;const name=heading||m.ko,number=no&&m.no!=='—'?m.no+'. ':'';
  const pw=price?money(price,x+w,y+48,small?42:48):0;
  let cursor=x;c.font='28px "Times New Roman",serif';if(number){line(number,cursor,y+47,'28px "Times New Roman",serif',gold);cursor+=c.measureText(number).width+8}
  const en=heading==='화요'?'Hwayo':m.roman||roman[m.ko]||m.en;
  let koSize=38;c.font=`${koSize}px MenuMyeongjo,serif`;const koWidth=c.measureText(name).width;
  c.font='28px "Times New Roman",serif';const enWidth=c.measureText(en).width;
  const available=x+w-pw-18-cursor;const fit=Math.min(1,available/(koWidth+enWidth+13));
  line(name,cursor,y+47,`${Math.floor(koSize*fit)}px MenuMyeongjo,serif`);cursor+=koWidth*fit+13;
  line(en,cursor,y+47,`${Math.floor(28*fit)}px "Times New Roman",serif`);
  rule(x,y+68,w);c.fillStyle=muted;wrap(m.description?.en||window.MENU_DESCRIPTIONS?.[m.ko]?.en||m.en,x,y+111,w,'30px "Times New Roman",serif');
  line(m.th||'',x,y+159,'27px "Noto Serif Thai",serif','#bfae8b');
 };
 c.fillStyle='#11110f';c.fillRect(0,0,1600,2500);c.strokeStyle='#a88e59';c.strokeRect(48,48,1504,2404);
 for(const [x,y] of [[59,59],[1518,59],[59,2418],[1518,2418]])c.strokeRect(x,y,23,23);
 const logo=await loadImage('assets/myeongga-calligraphy-gold.svg');if(logo)c.drawImage(logo,630,87,340,112);
 c.textAlign='center';line('MYEONG GA · KOREAN TOWN',800,232,'20px "Times New Roman",serif',gold);c.textAlign='left';
 let titleY=295;
 if(['soups','noodles'].includes(plan.key)){const top=plan.key==='soups'?[30,31]:[50,51];await photo(byNo(top[0]),91,295,696,380);await photo(byNo(top[1]),813,295,696,380);titleY=703}
 const [ko,en,num]=titles[plan.key];rule(91,titleY,1418);rule(91,titleY+110,1418);c.fillStyle='#b5965410';c.fillRect(91,titleY,1418,110);
 c.font='49px MenuMyeongjo,serif';const kw=c.measureText(ko).width;c.font='31px "Times New Roman",serif';const ew=c.measureText(en).width;const start=(1600-kw-ew-35)/2;line(ko,start,titleY+71,'49px MenuMyeongjo,serif');line(en,start+kw+35,titleY+70,'31px "Times New Roman",serif',gold);
 if(['soups','noodles'].includes(plan.key)){
  const start=842,step=plan.key==='soups'?233:200;
  plan.items.forEach((m,i)=>{const isChicken=m.ko==='삼계탕',amounts=m.price.match(/\d[\d,]*/g)||[];row(m,91,start+i*step,685,{price:isChicken?amounts.at(-1):m.price});if(isChicken&&amounts.length>1){line('Small / 소',91,start+215,'31px "Times New Roman",MenuMyeongjo,serif',gold);money(amounts[0],776,start+215,42)}});
  const pics=plan.key==='soups'?[32,33,34,35]:[52,53,54,55];for(let i=0;i<pics.length;i++)await photo(byNo(pics[i]),824,start+i*366,685,347);
 }else if(plan.key==='pork'){
  for(let i=0;i<3;i++)await photo(byNo([15,17,18][i]),91,435+i*410,685,390);
  for(let i=0;i<3;i++)row(byNo(19+i),91,1689+i*208);
  for(let i=0;i<4;i++)row(byNo(15+i),824,435+i*231);
  for(let i=0;i<4;i++)await photo(byNo([16,20,19,21][i]),824+(i%2)*351,1393+Math.floor(i/2)*422,334,404);
 }else{
  let y=447;for(const name of ['소주','맥주','막걸리','화요','백세주','복분자','설중매']){
   if(name==='화요'){
    const entries=[17,25,41].map(n=>byName('화요 '+n+'도')).filter(Boolean);if(!entries.length)continue;
    row(entries[0],91,y,672,{no:false,price:'',heading:'화요'});
    entries.forEach((m,i)=>{line(m.ko.replace('화요 ','').replace('도','°'),91,y+210+i*55,'31px "Times New Roman",serif',gold);money(m.price,763,y+210+i*55,42)});y+=375;
   }else{const m=byName(name);row(m,91,y,672,{no:false});if(name==='맥주'&&byName('삿포로 맥주')){line('Sapporo / 삿포로',91,y+211,'30px "Times New Roman",MenuMyeongjo,serif',gold);money(byName('삿포로 맥주').price,763,y+211,42);y+=255}else y+=215}
  }
  drinkRight.forEach((name,i)=>row(byName(name),837,447+i*215,672,{no:false}));
 }
 rule(91,2378,1418);line('MYEONG GA · BANGKOK',91,2415,'17px "Times New Roman",serif',gold);line('PRICES IN THAI BAHT',800,2415,'17px "Times New Roman",serif',gold);line(num,1480,2415,'17px "Times New Roman",serif',gold);
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',plan.category+' · '+plan.items.map(m=>m.ko+' '+m.price+' ฿').join(', '));return canvas;
}
