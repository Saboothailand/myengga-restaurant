import {paintMenuPaper,menuPaperColor} from './menu-paper.mjs';
// Editable A4 portrait cover. The website food photograph and brush logo are reused unchanged.
export async function drawBookCover(loadImage){
 const [photo,logo]=await Promise.all([loadImage('assets/menu-001-v2.jpg'),loadImage('assets/myeongga-calligraphy-gold.svg')]);
 if(!photo||!logo)throw Error('Premium cover asset missing');
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=2263;
 const c=canvas.getContext('2d'),cream='#f0e7d3',gold='#e3d8c2';
 const text=(value,x,y,font,color=cream)=>{c.font=font;c.fillStyle=color;c.fillText(value,x,y)};
 const rule=y=>{c.strokeStyle='#d7cdb850';c.lineWidth=2;c.beginPath();c.moveTo(90,y);c.lineTo(1510,y);c.stroke()};
 paintMenuPaper(c,1600,2263);
 c.drawImage(logo,590,72,420,139);c.textAlign='center';
 text('MYEONG GA · KOREAN TOWN',800,262,'29px "Times New Roman",serif',gold);
 text('PREMIUM BEEF',800,415,'138px "Times New Roman",serif');
 text('프리미엄 소고기',800,486,'46px MenuMyeongjo,serif',gold);
 // Contain the entire original photograph: no crop or regenerated food details.
 const height=1600*photo.height/photo.width;c.drawImage(photo,0,520,1600,height);
 let fade=c.createLinearGradient(0,520,0,610);fade.addColorStop(0,menuPaperColor);fade.addColorStop(1,menuPaperColor+'00');c.fillStyle=fade;c.fillRect(0,520,1600,90);
 fade=c.createLinearGradient(0,520+height-100,0,520+height);fade.addColorStop(0,menuPaperColor+'00');fade.addColorStop(1,menuPaperColor);c.fillStyle=fade;c.fillRect(0,520+height-100,1600,100);
 text('Rich marbling. Deep flavor. A tender finish.',800,1640,'italic 43px "Times New Roman",serif',cream);
 text('깊은 풍미, 부드러운 여운.',800,1701,'37px MenuMyeongjo,serif',gold);
 rule(1760);c.textAlign='left';
 text('REGULAR PRICE',100,1830,'30px "Times New Roman",serif','#c7bfb0');
 text('정상가',100,1874,'29px MenuMyeongjo,serif','#c7bfb0');
 const old='1,350 THB';c.font='58px "Times New Roman",serif';const oldWidth=c.measureText(old).width;
 text(old,1510-oldWidth,1851,'58px "Times New Roman",serif','#c7bfb0');c.strokeStyle='#c7bfb0';c.lineWidth=3;c.beginPath();c.moveTo(1500-oldWidth,1832);c.lineTo(1515,1832);c.stroke();
 text('SPECIAL PRICE',100,1955,'42px "Times New Roman",serif',gold);
 text('특별 할인가',100,2010,'38px MenuMyeongjo,serif',gold);
 c.textAlign='right';text('980',1240,2100,'190px "Times New Roman",serif',gold);
 text('THB',1510,2090,'67px "Times New Roman",serif',gold);
 text('200 g',1510,2180,'49px "Times New Roman",serif',cream);
 c.textAlign='left';text('CHARCOAL GRILL · KOREAN BBQ',100,2190,'28px "Times New Roman",serif',gold);

 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','PREMIUM BEEF · 프리미엄 소고기 · 정상가 1,350 THB · 특별 할인가 980 THB · 200 g');
 return canvas;
}
