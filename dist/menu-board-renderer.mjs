import {paintMenuPaper} from './menu-paper.mjs';
import {menuNumber,numberedMenuName} from './menu-number.mjs';
export async function menuBoardFonts(){
 await Promise.all([document.fonts.load('38px MenuMyeongjo','명가 차림표'),document.fonts.load('28px "Noto Serif Thai"','เมนู ฿')]);await document.fonts.ready;
}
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
  const fitted=(value,base,size,family)=>{const fit=Math.min(size,size*w/Math.max(1,width(value,`${size}px ${family}`)));if(fit<size*.82)warnings.push('small line: '+name+' / '+value);line(value,x,base,`${fit}px ${family}`,'#ffffff')};
  // Display the English name/description once; omit the duplicate pronunciation line.
  fitted(box.description||m.en,y+82,compact?32:36,'"Times New Roman",serif');
  fitted(m.th||'',y+(compact?129:127),compact?29:31,'"Noto Serif Thai",serif');
  let bottom=y+(compact?147:140);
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
