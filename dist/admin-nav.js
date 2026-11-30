(() => {
 const sidebar=document.querySelector('.layout>aside'),header=document.querySelector('body>header'),main=document.querySelector('.layout>main');
 if(!sidebar||!header||!main)return;
 const narrow=matchMedia('(max-width:1100px)');
 sidebar.id='admin-sidebar';
 const toggle=document.createElement('button');
 toggle.type='button';toggle.className='admin-menu-toggle';
 toggle.setAttribute('aria-label','관리자 메뉴 열기');toggle.setAttribute('aria-controls',sidebar.id);toggle.setAttribute('aria-expanded','false');
 toggle.innerHTML='<span aria-hidden="true">☰</span>';
 (header.querySelector('.admin-header-left')||header).prepend(toggle);
 const bar=document.createElement('div');bar.className='admin-drawer-heading';
 const title=document.createElement('strong');title.textContent='관리 메뉴 · Menu';
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','관리자 메뉴 닫기');
 bar.append(title,close);sidebar.prepend(bar);
 const backdrop=document.createElement('button');backdrop.type='button';backdrop.className='admin-menu-backdrop';backdrop.setAttribute('aria-label','메뉴 바깥 영역 닫기');backdrop.tabIndex=-1;backdrop.hidden=true;document.body.append(backdrop);
 let open=false;
 function setOpen(next,restoreFocus=true){
  open=narrow.matches&&next;
  document.body.classList.toggle('admin-menu-open',open);
  toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'관리자 메뉴 닫기':'관리자 메뉴 열기');
  backdrop.hidden=!open;main.inert=open;sidebar.inert=narrow.matches&&!open;
  if(narrow.matches)sidebar.setAttribute('aria-hidden',String(!open));else sidebar.removeAttribute('aria-hidden');
  if(open)close.focus();else if(restoreFocus&&narrow.matches)toggle.focus();
 }
 toggle.onclick=()=>setOpen(!open);close.onclick=()=>setOpen(false);backdrop.onclick=()=>setOpen(false);
 sidebar.addEventListener('click',event=>{if(event.target.closest('a,[data-tab],[data-desk-view],#logout'))setOpen(false)});
 document.addEventListener('keydown',event=>{
  if(!open)return;
  if(event.key==='Escape'){event.preventDefault();setOpen(false);return}
  if(event.key==='Tab'){
   const links=[...sidebar.querySelectorAll('a[href],button:not(:disabled),[tabindex="0"]')].filter(e=>e.getClientRects().length&&!e.hidden);
   const first=links[0],last=links.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
  }
 });
 narrow.addEventListener('change',()=>setOpen(false,false));
 new MutationObserver(()=>{toggle.hidden=!!sidebar.closest('[hidden]');if(toggle.hidden)setOpen(false,false)}).observe(sidebar.parentElement,{attributes:true,attributeFilter:['hidden']});
 toggle.hidden=!!sidebar.closest('[hidden]');setOpen(false,false);
})();
