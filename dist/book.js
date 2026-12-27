import {mountMenuFlipbook} from './flipbook-runtime.mjs?v=20261227-desktop-fit';
const language=window.__MG_PAGE?.language||document.documentElement.lang||'ko';
const labels={ko:['표지','프리미엄 소고기','소고기','숯불구이','돼지고기','구이','탕류 1','탕류 2','찌개 · 구이','면류','밥 · 국','요리','별미','회 · 별미','음료 · 주류'],en:['Cover','Premium Beef','Beef','Korean BBQ','Pork','Grill','Soups 1','Soups 2','Stews & Grill','Noodles','Rice & Soup','Specialties','More Specialties','Sashimi & Specialties','Beverages & Spirits'],th:['ปก','เนื้อพรีเมียม','เนื้อวัว','ปิ้งย่างเกาหลี','เนื้อหมู','ปิ้งย่าง','ซุป 1','ซุป 2','สตูว์และปิ้งย่าง','เส้น','ข้าวและซุป','อาหารจานพิเศษ','อาหารจานพิเศษเพิ่มเติม','ซาชิมิและอาหารพิเศษ','เครื่องดื่มและสุรา']};
const query=new URLSearchParams(location.search);
if(query.get('embedded')==='1')document.documentElement.classList.add('embedded-book');
function moveThemeControl(){const group=document.querySelector('header .theme-switch');if(group)document.querySelector('.book-actions').append(group);}
if(document.readyState==='complete')moveThemeControl();else document.addEventListener('DOMContentLoaded',moveThemeControl,{once:true});
async function boot(){
 const status=document.getElementById('book-status'),surface=document.getElementById('book');status.textContent=({ko:'불러오는 중…',en:'Loading…',th:'กำลังโหลด…'})[language]||'Loading…';status.classList.add('book-loading');
 try{
  const response=await fetch('/api/publishing/view/myeongga/menu-book');if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();await mountMenuFlipbook({data,language,labels:labels[language]||labels.en});
 }catch{
  status.classList.remove('book-loading');surface.setAttribute('aria-busy','false');status.textContent=({ko:'메뉴를 불러오지 못했습니다.',en:'Failed to load the menu.',th:'โหลดเมนูไม่สำเร็จ'})[language]||'Failed to load the menu.';
  const retry=document.createElement('button');retry.textContent=({ko:'다시 시도',en:'Retry',th:'ลองอีกครั้ง'})[language]||'Retry';retry.onclick=boot;surface.replaceChildren(retry);
 }
}
boot();
