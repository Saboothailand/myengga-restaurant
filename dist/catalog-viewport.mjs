// Adapted from the supplied qr.m31.app reference:
// gmp-reference/src/lib/publishing/pb-a4-viewport.ts and pb-mobile-touch.ts.
// Keep menu artwork uncropped; width mode can scroll vertically.
export const CATALOG_TOUCH_BREAKPOINT=1024;
export const CATALOG_SWIPE_PX=22;
export function catalogPageSize(width,height,ratio,mode='width',factor=1){
 const available=Math.max(1,width);
 const pageWidth=mode==='page'?Math.max(1,Math.min(available,height/ratio)):mode==='width'?available:available*factor;
 return {width:pageWidth,height:pageWidth*ratio};
}
