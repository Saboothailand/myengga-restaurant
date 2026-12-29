export const sidebarGroups=[
 {id:'orders',ko:'주문·예약',th:'ออเดอร์และการจอง',en:'Orders & Bookings',items:['today','orders','kitchen','bookings','customers','business-cards']},
 {id:'operations',ko:'매장 운영',th:'งานหน้าร้าน',en:'Restaurant Operations',items:['tables','service','checklists','translate','textprint']},
 {id:'stock',ko:'메뉴·재고',th:'เมนูและสต็อก',en:'Menu & Stock',items:['menu','promotions','recipes','inventory','liquor']},
 {id:'accounting',ko:'매출·회계',th:'ยอดขายและบัญชี',en:'Sales & Accounting',items:['sales','profit','control','receipts','tax-invoices']},
 {id:'staff',ko:'직원 관리',th:'พนักงาน',en:'Staff',items:['employees','workforce','attendance','payroll']},
 {id:'website',ko:'홈페이지 관리',th:'จัดการเว็บไซต์',en:'Website',items:['pages','hero','bannergallery','magazine','stats']},
 {id:'help',ko:'설정·도움말',th:'ตั้งค่าและช่วยเหลือ',en:'Settings & Help',items:['settings','backups','manuals']}
];
export function mountSidebar(nav){
 const nodes=new Map([...nav.querySelectorAll('[data-tab],a[href]')].map(n=>[n.dataset.tab||(/\/admin\/recipes(?:$|\?)/.test(n.getAttribute('href'))?'recipes':new URL(n.href,location.href).searchParams.get('section')),n]));
 const key='myeongga-admin-sidebar-groups-v1';let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 let applying=false;const groups=[],automatic=new WeakMap();
 function current(){if(location.pathname.startsWith('/admin/recipes'))return 'recipes';const section=nav.querySelector('[data-tab].active')?.dataset.tab||new URLSearchParams(location.search).get('section')||'today';return section}
 for(const group of sidebarGroups){const details=document.createElement('details');details.className='admin-nav-group admin-category';details.dataset.category=group.id;const summary=document.createElement('summary'),label=document.createElement('span');label.setAttribute('data-admin-content','');for(const l of ['ko','th','en'])label.setAttribute('data-admin-'+l,group[l]);label.textContent=group.ko;summary.append(label);details.append(summary);for(const id of group.items){const n=nodes.get(id);if(n){n.dataset.navSection=id;details.append(n)}}nav.append(details);groups.push({group,details});details.addEventListener('toggle',()=>{if(automatic.has(details)&&automatic.get(details)===details.open){automatic.delete(details);return}if(applying)return;const active=group.items.includes(current());if(active&&!details.open){automatic.set(details,true);details.open=true;return}saved[group.id]=details.open;try{localStorage.setItem(key,JSON.stringify(saved))}catch{}})}
 for(const old of [...nav.children])if(!old.classList.contains('admin-category'))old.remove();
 function sync(){applying=true;const selected=current();for(const {group,details} of groups){const children=[...details.querySelectorAll('[data-nav-section]')];details.hidden=!children.some(n=>!n.hidden&&n.getAttribute('aria-hidden')!=='true');const mustOpen=group.items.includes(selected);const open=mustOpen||(Object.hasOwn(saved,group.id)?saved[group.id]:group.id==='orders');if(details.open!==open){automatic.set(details,open);details.open=open;}for(const n of children)if(n.tagName==='A'){const active=n.dataset.navSection===selected;n.classList.toggle('active',active);if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')}}queueMicrotask(()=>{applying=false})}
 sync();new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,attributeFilter:['class','hidden','aria-hidden']});
}
if(typeof document!=='undefined'){const nav=document.querySelector('.admin-navigation');if(nav)mountSidebar(nav)}
