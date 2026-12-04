// Minimal black invitation paper with a single fine ivory frame.
export const menuPaperColor='#0b0b0b';
export function paintMenuPaper(c,width,height){
 c.save();c.fillStyle=menuPaperColor;c.fillRect(0,0,width,height);
 c.strokeStyle='#eee6d6';c.lineWidth=2.4;c.strokeRect(48,48,width-96,height-96);c.restore();
}
