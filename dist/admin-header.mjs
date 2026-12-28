function normalize(text){
 return text.normalize('NFKC').toLowerCase().trim();
}

function resultButton(label,action,description){
 const button=document.createElement('button');
 button.type='button';
 button.textContent=label;
 if(description){
  const detail=document.createElement('small');
  detail.textContent=description;
  button.append(detail);
 }
 button.onclick=action;
 return button;
}

export function mountAdminHeader({workspace,api,openSection}){
 const tools=document.querySelector('.admin-header-tools');
 const form=tools.querySelector('form');
 const input=form.querySelector('input');
 const results=form.querySelector('.admin-header-panel');
 const orderToggle=tools.querySelector('.admin-header-orders > button');
 const countLabel=orderToggle.querySelector('[role=status]');
 const orderPanel=tools.querySelector('#admin-new-orders');
 const sectionButtons=[...workspace.querySelectorAll('.admin-navigation [data-tab],.admin-navigation a[href="/admin/recipes"]')];
 const sections=sectionButtons.map(button=>{
  const parts=[...button.children].map(child=>window.MGAdminLanguage?.sourceText(child.firstChild)?.trim()||child.textContent.trim());
  return {parts,section:button.dataset.tab||'recipes'};
 });
 const timeOptions={timeZone:'Asia/Bangkok',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
 let orderSummary,loading=false,failed=false;

 function showOrders(open){
  orderPanel.hidden=!open;
  orderToggle.setAttribute('aria-expanded',String(open));
 }

 function selectSection(section,preview){
  if(section==='recipes'){location.href='/admin/recipes';return}if(!openSection(section,preview))return;
  const restoreFocus=form.contains(document.activeElement)||orderPanel.contains(document.activeElement);
  results.hidden=true;
  showOrders(false);
  if(restoreFocus){
   const title=workspace.querySelector('#title');
   title.tabIndex=-1;
   title.focus();
  }
 }

 function searchSections(){
  const terms=normalize(input.value).split(/\s+/).filter(Boolean);
  if(!terms.length)return [];
  return sections.flatMap(({parts,section})=>{
   const localized=parts.map(part=>window.MGAdminLanguage?.t(part)||part);
   const keywords=normalize([...parts,...localized,section].join(' '));
   const label=(document.documentElement.lang==='ko'?[localized[0],...parts.slice(1)]:localized.slice(0,1)).join(' · ');
   return terms.every(term=>keywords.includes(term))?[{label,section}]:[];
  });
 }

 function drawSearch(){
  showOrders(false);
  results.replaceChildren();
  results.hidden=!input.value.trim();
  if(results.hidden)return;
  const matches=searchSections();
  if(!matches.length){
   results.textContent='No matching sections.';
   return;
  }
  results.append(...matches.map(({label,section})=>resultButton(label,()=>selectSection(section))));
 }

 function drawOrders(){
  const count=orderSummary?String(orderSummary.count):'';
  if(countLabel.textContent!==count)countLabel.textContent=count;
  orderToggle.classList.toggle('has-orders',orderSummary?.count>0);
  if(orderPanel.contains(document.activeElement))return;
  orderPanel.replaceChildren();
  if(failed||!orderSummary?.orders.length){
   const message=document.createElement('p');
   message.textContent=failed?'Could not refresh new orders.':orderSummary?'No orders awaiting confirmation.':'Checking for new orders…';
   orderPanel.append(message);
  }
  const localTime=new Intl.DateTimeFormat(document.documentElement.lang,timeOptions);
  for(const order of orderSummary?.orders||[]){
   const updated=new Date(order.updatedAt);
   const detail=['Floor '+order.floor+' · Table '+order.tableNumber];
   if(!Number.isNaN(updated.getTime()))detail.push(localTime.format(updated));
   orderPanel.append(resultButton(order.number,()=>selectSection('orders',order),detail.join(' · ')));
  }
  orderPanel.append(resultButton('Open order board',()=>selectSection('orders')));
 }

 async function refreshOrders(){
  if(tools.hidden||document.visibilityState!=='visible'||loading)return;
  loading=true;
  try{
   orderSummary=await api('/api/admin/pos/new-orders',{cache:'no-store'});
   failed=false;
  }catch{
   failed=true;
  }finally{
   loading=false;
   if(!workspace.hidden)drawOrders();
  }
 }

 input.addEventListener('input',drawSearch);
 input.addEventListener('focus',drawSearch);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const match=searchSections()[0];
  if(match)selectSection(match.section);
 });
 orderToggle.addEventListener('click',()=>{
  const open=orderPanel.hidden;
  results.hidden=true;
  if(open){
   drawOrders();
   refreshOrders();
  }
  showOrders(open);
 });
 document.addEventListener('click',event=>{
  if(!form.contains(event.target))results.hidden=true;
  if(!event.target.closest('.admin-header-orders'))showOrders(false);
 });
 tools.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(!orderPanel.hidden){
   showOrders(false);
   orderToggle.focus();
  }else if(!results.hidden){
   input.focus();
   results.hidden=true;
  }
 });

 function updateAccess(){
  tools.hidden=workspace.hidden;
  if(!tools.hidden){
   refreshOrders();
   return;
  }
  input.value='';
  results.hidden=true;
  showOrders(false);
  orderSummary=undefined;
  failed=false;
  drawOrders();
 }
 new MutationObserver(updateAccess).observe(workspace,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',refreshOrders);
 document.addEventListener('adminlanguagechange',()=>{if(!results.hidden)drawSearch();drawOrders()});
 setInterval(refreshOrders,10000);
 updateAccess();
}
