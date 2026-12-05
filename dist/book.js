import {createBookViewer} from './book-viewer.mjs?v=20261205-page-footer';
const language=window.__MG_PAGE?.language||document.documentElement.lang||'ko';
const labels={ko:['표지','프리미엄 소고기','소고기','숯불구이','돼지고기','구이','탕류 1','탕류 2','찌개 · 구이','면류','밥 · 국','요리','별미','회 · 별미','음료 · 주류'],en:['Cover','Premium Beef','Beef','Korean BBQ','Pork','Grill','Soups 1','Soups 2','Stews & Grill','Noodles','Rice & Soup','Specialties','More Specialties','Sashimi & Specialties','Beverages & Spirits'],th:['ปก','เนื้อพรีเมียม','เนื้อวัว','ปิ้งย่างเกาหลี','เนื้อหมู','ปิ้งย่าง','ซุป 1','ซุป 2','สตูว์และปิ้งย่าง','เส้น','ข้าวและซุป','อาหารจานพิเศษ','อาหารจานพิเศษเพิ่มเติม','ซาชิมิและอาหารพิเศษ','เครื่องดื่มและสุรา']};
const titles=labels[language]||labels.en,$=id=>document.getElementById(id),surface=$('book'),select=$('book-category');
const status={ko:['불러오는 중…','페이지를 불러오지 못했습니다. 다시 시도해 주세요.','다시 시도','QR 코드'],en:['Loading…','Unable to load this page. Please try again.','Retry','QR code'],th:['กำลังโหลด…','โหลดหน้าไม่สำเร็จ กรุณาลองอีกครั้ง','ลองอีกครั้ง','QR']};
const t=status[language]||status.en;let current=0,request=0;
for(let i=0;i<titles.length;i++)select.add(new Option(`${i+1}. ${titles[i]}`,i));
const viewer=createBookViewer({root:$('book-viewer'),viewport:$('book-viewport'),surface,language,onNavigate:delta=>show(current+delta)});
$('qr-link').textContent=t[3];
$('book-footer').setAttribute('aria-label',({ko:'페이지 이동',en:'Page navigation',th:'เปลี่ยนหน้า'})[language]||'Page navigation');
$('options-label').textContent=({ko:'확대 · 보기 설정',en:'Zoom · View options',th:'ซูม · ตัวเลือกการแสดงผล'})[language]||'View options';
const query=new URLSearchParams(location.search);
if(query.get('embedded')==='1'){
 document.documentElement.classList.add('embedded-book');

}
// Keep theme switching available in view options after the theme script mounts it.
function moveThemeControl(){const group=document.querySelector('header .theme-switch');if(group)document.querySelector('.book-actions').append(group);}
if(document.readyState==='complete')moveThemeControl();else document.addEventListener('DOMContentLoaded',moveThemeControl,{once:true});
$('download').onclick=()=>{location.href='/downloads/Myeongga_Menu_15Pages.pdf?v=20261205-fonts';};
function pageURL(index){return `/assets/menu-book-20261205-fonts/page-${String(index+1).padStart(2,'0')}.jpg`;}
function show(index){
 if(index<0||index>=titles.length)return;
 current=index;const token=++request;select.value=String(index);$('page-number').textContent=`${index+1} / ${titles.length}`;
 $('previous').disabled=index===0;$('next').disabled=index===titles.length-1;
 surface.setAttribute('aria-busy','true');$('book-status').textContent=t[0];
 const img=new Image();img.alt=`${titles[index]} — ${index+1} / ${titles.length}`;img.draggable=false;img.width=1323;img.height=1871;
 img.onload=()=>{if(token!==request)return;img.width=img.naturalWidth;img.height=img.naturalHeight;surface.replaceChildren(img);surface.setAttribute('aria-busy','false');$('book-status').textContent='';viewer.layout(true);if(index+1<titles.length){const preload=new Image();preload.src=pageURL(index+1);}};
 img.onerror=()=>{if(token!==request)return;surface.setAttribute('aria-busy','false');$('book-status').textContent=t[1];const retry=document.createElement('button');retry.textContent=t[2];retry.onclick=()=>show(index);surface.replaceChildren(retry);};
 img.src=pageURL(index);
}
$('previous').onclick=()=>show(current-1);$('next').onclick=()=>show(current+1);select.onchange=()=>show(Number(select.value));
document.addEventListener('keydown',event=>{if(event.target.matches('input,select,textarea,button,a,[contenteditable=true]'))return;if(event.key==='ArrowRight'){event.preventDefault();show(current+1);}if(event.key==='ArrowLeft'){event.preventDefault();show(current-1);}});
show(0);
