// Restrained charcoal paper and a geometric deboss pattern, shared by the menu and cover.
export const menuPaperColor='#282624';
export function paintMenuPaper(c,width,height){
 c.save();const paper=c.createLinearGradient(0,0,width,height);paper.addColorStop(0,'#302e2b');paper.addColorStop(.48,menuPaperColor);paper.addColorStop(1,'#211e1c');c.fillStyle=paper;c.fillRect(0,0,width,height);
 const r=57,stepX=r*1.5,stepY=Math.sqrt(3)*r;
 for(let col=-1;col<width/stepX+1;col++)for(let row=-1;row<height/stepY+1;row++){
  const x=col*stepX,y=row*stepY+(col%2?stepY/2:0),edge=Math.min(x,width-x,y,height-y),strength=edge<260?.13:.028;
  const hex=offset=>{c.beginPath();for(let n=0;n<6;n++){const a=n*Math.PI/3,px=x+Math.cos(a)*(r-8)+offset,py=y+Math.sin(a)*(r-8)+offset;if(n)c.lineTo(px,py);else c.moveTo(px,py)}c.closePath()};
  c.globalAlpha=strength;c.lineWidth=1.5;c.strokeStyle='#090a08';hex(0);c.stroke();c.globalAlpha=strength*.24;c.strokeStyle='#aaa58d';hex(1.5);c.stroke();
  c.globalAlpha=strength*.45;c.strokeStyle='#090a08';c.beginPath();c.moveTo(x-r+8,y);c.lineTo(x+r-8,y);c.moveTo(x-(r-8)/2,y-(r-8)*Math.sqrt(3)/2);c.lineTo(x+(r-8)/2,y+(r-8)*Math.sqrt(3)/2);c.moveTo(x+(r-8)/2,y-(r-8)*Math.sqrt(3)/2);c.lineTo(x-(r-8)/2,y+(r-8)*Math.sqrt(3)/2);c.stroke();
 }
 // Fine paper fibres remain subordinate to readable menu copy.
 c.globalAlpha=.035;let seed=1947;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<18000;i++){c.fillStyle=i%2?'#e3dbc7':'#000';c.fillRect(random()*width,random()*height,1,1+random()*2)}
 c.globalAlpha=1;c.strokeStyle='#b3a17a';c.lineWidth=1;c.strokeRect(48,48,width-96,height-96);c.strokeStyle='#b3a17a3d';c.strokeRect(59,59,width-118,height-118);c.restore();
}
