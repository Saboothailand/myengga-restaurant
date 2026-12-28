const controls=document.querySelector('[data-invoice-print-controls]');
const print=controls.querySelector('button');
let timeout;
await Promise.race([
 Promise.allSettled([document.fonts?.ready,...Array.from(document.images,image=>image.decode?.())]),
 new Promise(resolve=>{timeout=setTimeout(resolve,4000)}),
]);
clearTimeout(timeout);

if(controls.dataset.format==='80'){
 const copies=[...document.querySelectorAll('.thermal-invoice-copy')];
 if(copies.length){
  const height=Math.ceil(Math.max(...copies.map(copy=>copy.getBoundingClientRect().height))/96*25.4)+8;
  const style=document.createElement('style');
  style.textContent='@page{size:80mm '+height+'mm;margin:0}';
  document.head.append(style);
 }
}
print.disabled=false;
print.addEventListener('click',()=>window.print());
