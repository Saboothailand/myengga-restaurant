(async()=>{
 const {businessHours,bookingSlots}=await import('/business-hours.mjs');let hoursConfig=businessHours();

 const {validBookingPhone,validBookingEmail,bookingValidation}=await import('/booking-validation.mjs?v=20261228-manual-confirmation');
 const {bookingRestaurants,bookingRestaurantLabels,bookingRestaurantName,defaultBookingRestaurant}=await import('/reservation-restaurants.mjs?v=20261228-restaurant-choice');
 const form=document.querySelector('#booking-form'),date=form.elements.date,status=document.querySelector('#booking-status'),submit=document.querySelector('#booking-submit');
 const hour=document.querySelector('#booking-hour'),minute=document.querySelector('#booking-minute');
 function syncTime(){form.elements.time.value=hour.value!==''&&minute.value!==''?hour.value+':'+minute.value:'';form.elements.time.dispatchEvent(new Event('input',{bubbles:true}));}
 function refreshTimes(){const previousHour=hour.value,previousMinute=minute.value,slots=bookingSlots(hoursConfig,date.value||today);hour.replaceChildren(new Option('', ''));for(const h of [...new Set(slots.map(t=>t.slice(0,2)))])hour.add(new Option(h,h));hour.value=[...hour.options].some(o=>o.value===previousHour)?previousHour:'';minute.replaceChildren(new Option('', ''));for(const m of ['00','30']){const o=new Option(m,m);o.disabled=!slots.includes(hour.value+':'+m);minute.add(o)}minute.value=slots.includes(hour.value+':'+previousMinute)?previousMinute:'';timeLabels();syncTime()}
 for(const input of [hour,minute]){input.addEventListener('input',syncTime);input.addEventListener('change',()=>{if(input===hour)refreshTimes();else syncTime()});}
 function timeLabels(){const labels=({ko:['시','분'],th:['ชั่วโมง','นาที'],en:['Hour','Minute']})[window.i18n.language]||['Hour','Minute'];for(const [i,input]of [hour,minute].entries()){input.setAttribute('aria-label',labels[i]);input.options[0].textContent=labels[i]}}
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 date.min=today;const maxDate=new Date(today+'T12:00:00');maxDate.setDate(maxDate.getDate()+365);date.max=[maxDate.getFullYear(),String(maxDate.getMonth()+1).padStart(2,'0'),String(maxDate.getDate()).padStart(2,'0')].join('-');let month=new Date(today+'T12:00:00');month.setDate(1);let ready=null,requestId=crypto.randomUUID();
 const tr=k=>window.i18n.t(k);
 const restaurantLabel=document.createElement('label'),restaurantCaption=document.createElement('span'),restaurant=document.createElement('select');
 restaurantCaption.id='booking-restaurant-label';
 restaurant.name='restaurant';restaurant.required=true;restaurant.setAttribute('aria-labelledby',restaurantCaption.id);
 for(const id of Object.keys(bookingRestaurants))restaurant.add(new Option('',id));
 restaurantLabel.append(restaurantCaption,restaurant);form.prepend(restaurantLabel);
 function showRestaurant(){
  const language=window.i18n.language;
  restaurantCaption.textContent=bookingRestaurantLabels[language]||bookingRestaurantLabels.en;
  for(const option of restaurant.options)option.textContent=bookingRestaurantName(option.value,language);
  const preview=document.querySelector('.seat-preview');
  const main=restaurant.value===defaultBookingRestaurant;
  if(!main)form.elements.space.value='any';
  form.elements.space.parentElement.style.display=main?'':'none';
  (preview.closest('.reservation-seat-details')||preview).style.display=main?'':'none';
 }
 restaurant.addEventListener('change',()=>{requestId=crypto.randomUUID();showRestaurant();showSeat()});
 document.addEventListener('languagechange',showRestaurant);showRestaurant();
 function validateContact(){const c=bookingValidation[window.i18n.language]||bookingValidation.ko;form.elements.phone.setCustomValidity(validBookingPhone(form.elements.phone.value)?'':c.phone);form.elements.email.required=false;form.elements.email.setCustomValidity(validBookingEmail(form.elements.email.value.trim())?'':c.email)}
 function contactLabels(){const c=bookingValidation[window.i18n.language]||bookingValidation.ko;let optional=form.elements.email.parentElement.querySelector('[data-booking-optional]');if(!optional){optional=document.createElement('small');optional.dataset.bookingOptional='';form.elements.email.before(optional)}optional.textContent=' ('+c.optional+')';for(const link of form.querySelectorAll('[data-booking-privacy]')){link.href='/'+window.i18n.language+'/privacy';link.textContent=c.privacy}validateContact()}
 for(const field of [form.elements.phone,form.elements.email])field.addEventListener('input',validateContact);
 document.addEventListener('languagechange',contactLabels);contactLabels();
 function draw(){refreshTimes();timeLabels();document.querySelectorAll('#booking-space option').forEach((o,i)=>o.textContent=tr(['좌석 무관','독립룸','다이닝 홀','3층 다목적 룸'][i]));const locale={ko:'ko-KR',th:'th-TH',en:'en-GB'}[window.i18n.language];document.querySelector('#calendar-month').textContent=new Intl.DateTimeFormat(locale,{year:'numeric',month:'long',calendar:'gregory'}).format(month);const week=document.querySelector('#calendar-week');week.replaceChildren();for(let i=0;i<7;i++){const n=document.createElement('span');n.textContent=new Intl.DateTimeFormat(locale,{weekday:'short'}).format(new Date(2026,10,22+i));week.append(n)}const grid=document.querySelector('#calendar-days');grid.replaceChildren();for(let i=0;i<month.getDay();i++)grid.append(document.createElement('span'));for(let day=1;day<=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();day++){const value=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`,b=document.createElement('button');b.type='button';b.textContent=day;b.disabled=value<today||value>date.max;b.classList.toggle('selected',date.value===value);b.setAttribute('aria-pressed',String(date.value===value));b.setAttribute('aria-label',value);b.onclick=()=>{date.value=value;date.dispatchEvent(new Event('change'));draw()};grid.append(b)}document.querySelector('#month-prev').disabled=month.getFullYear()===Number(today.slice(0,4))&&month.getMonth()===Number(today.slice(5,7))-1;}
 for(const [id,step] of [['month-prev',-1],['month-next',1]])document.querySelector('#'+id).onclick=()=>{month.setMonth(month.getMonth()+step);draw()};
 date.addEventListener('change',()=>{if(date.value){month=new Date(date.value+'T12:00:00');month.setDate(1)}draw()});
 form.addEventListener('input',()=>requestId=crypto.randomUUID());
 function connectionText(){
  if(ready===false)status.textContent=(bookingValidation[window.i18n.language]||bookingValidation.ko).unavailable;
  if(new URLSearchParams(location.search).get('reservation_embed')!=='1')return;
  document.querySelector('.reservation-connection')?.remove();
  if(ready!==false)return;
  const notice=document.createElement('div');notice.className='reservation-connection';
  const message=document.createElement('p');message.textContent=status.textContent;
  const call=document.createElement('a');call.href='tel:+6622294658';call.className='button gold';call.textContent=({ko:'전화로 예약하기',en:'Call to reserve',th:'โทรจองโต๊ะ'})[window.i18n.language]||'Call to reserve';
  notice.append(message,call);form.before(notice);
 }
 fetch('/api/booking-config').then(r=>{if(!r.ok)throw Error('booking_config');return r.json()}).then(c=>{ready=c.ready===true;hoursConfig=businessHours(c.businessHours);refreshTimes();submit.disabled=!ready;connectionText()}).catch(()=>{ready=false;submit.disabled=true;connectionText()});
 form.addEventListener('submit',async e=>{e.preventDefault();validateContact();if(!ready||!form.reportValidity())return;submit.disabled=true;status.textContent=tr('예약 요청을 보내고 있습니다.');const payload=Object.fromEntries(new FormData(form));payload.requestId=requestId;payload.consent=form.elements.consent.checked;payload.contactRetentionConsent=payload.consent;payload.language=document.documentElement.lang;try{const response=await fetch('/api/reservations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw Object.assign(Error(result.error||'send_failed'),{serverMessage:result.error});status.textContent=(bookingValidation[window.i18n.language]||bookingValidation.ko).received;const link=document.querySelector('#booking-calendar');link.hidden=false;link.href=URL.createObjectURL(new Blob([result.calendar],{type:'text/calendar;charset=utf-8'}));link.download='myeongga-reservation.ics';link.textContent=tr('캘린더에 추가');form.querySelectorAll('input,select,textarea').forEach(x=>x.disabled=true);}catch(error){status.textContent=error.serverMessage||tr('전송되지 않았습니다. 잠시 후 다시 시도해 주세요.');submit.disabled=false;}});
 const roomPhotos=[5,1,3,4].map(n=>({id:n===5?'image-5e5d28f9efb2':`image-room-floor-3-${n}`,src:`/assets/room-floor-3-${n}.jpg`,title:'3층 다목적 룸',category:'공간 안내'}));
 function openRoomPhotos(index=0){openAlbum(roomPhotos,index)}
 document.querySelectorAll('[data-space-photo]').forEach((button,i)=>button.onclick=()=>{if(button.dataset.spacePhoto==='space-group')return openRoomPhotos();openAlbum([...document.querySelectorAll('[data-space-photo]')].map(b=>({src:b.querySelector('img').getAttribute('src'),title:b.dataset.spacePhoto==='space-group'?'3층 다목적 룸':b.getAttribute('aria-label'),category:'공간 안내'})),i)});
 document.querySelectorAll('[data-room-photo]').forEach(b=>b.onclick=()=>openRoomPhotos(Number(b.dataset.roomPhoto)));
 const galleryButton=document.createElement('button');galleryButton.type='button';galleryButton.className='under-link seat-gallery-open';galleryButton.onclick=()=>openRoomPhotos();document.querySelector('#seat-choose').before(galleryButton);
 const seatItems=[
  {value:'room',title:'독립룸',image:'assets/room-floor-2-original.jpg',description:'오붓한 식사와 조용한 대화를 위한 자리.',note:''},
  {value:'hall',title:'다이닝 홀',image:'assets/interior-hall-original.jpg',description:'숯불구이를 함께 즐기는 편안한 식사 공간.',note:'명가 실내 자료 사진 · 현재 배치는 매장에 확인해 주세요.'},
  {value:'group',title:'3층 다목적 룸',image:'/assets/room-floor-3-5.jpg',description:"가족 식사부터 회식과 단체 모임까지. 공간을 연결해 다양하게 이용하는 3층 룸.",note:''}
 ];let seatIndex=0;
 function showSeat(){galleryButton.hidden=seatItems[seatIndex].value!=='group';galleryButton.textContent=tr('룸 사진 4장 보기');const s=seatItems[seatIndex],img=document.querySelector('#seat-preview-image');img.src=s.image;img.alt=tr(s.title);document.querySelector('#seat-preview-title').textContent=tr(s.title);document.querySelector('#seat-preview-description').textContent=tr(s.description);document.querySelector('#seat-preview-note').textContent=tr(s.note);document.querySelector('#seat-counter').textContent=`${seatIndex+1} / ${seatItems.length}`;document.querySelector('#seat-choose').textContent=tr(form.elements.space.value===s.value?'선택한 좌석':'이 좌석 선택');document.querySelectorAll('#seat-dots button').forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===seatIndex));b.setAttribute('aria-label',tr(seatItems[i].title))})}
 seatItems.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.onclick=()=>{seatIndex=i;showSeat()};document.querySelector('#seat-dots').append(b)});
 for(const [id,step] of [['seat-prev',-1],['seat-next',1]])document.querySelector('#'+id).onclick=()=>{seatIndex=(seatIndex+step+seatItems.length)%seatItems.length;showSeat()};
 form.elements.space.addEventListener('change',()=>{const i=seatItems.findIndex(s=>s.value===form.elements.space.value);if(i>=0)seatIndex=i;showSeat()});
 document.querySelector('#seat-choose').onclick=()=>{form.elements.space.value=seatItems[seatIndex].value;form.elements.space.dispatchEvent(new Event('input',{bubbles:true}));showSeat()};
 document.querySelectorAll('[data-reserve]').forEach(b=>b.addEventListener('click',()=>{const i=seatItems.findIndex(s=>s.value===form.elements.space.value);seatIndex=i<0?0:i;showSeat()}));
 document.querySelector('.seat-preview-stage').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seatIndex=(seatIndex+(e.key==='ArrowRight'?1:-1)+seatItems.length)%seatItems.length;showSeat()}});
 document.querySelector('.seat-preview-stage').tabIndex=0;
 let touchStart=0;const stage=document.querySelector('.seat-preview-stage');stage.addEventListener('touchstart',e=>touchStart=e.changedTouches[0].clientX,{passive:true});stage.addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-touchStart;if(Math.abs(delta)>45){seatIndex=(seatIndex+(delta<0?1:-1)+seatItems.length)%seatItems.length;showSeat()}},{passive:true});
 document.addEventListener('sitecontentready',e=>{for(const photo of roomPhotos){const field=e.detail.fields.find(f=>f.id===photo.id);if(field)photo.src=field.value[window.i18n.language]||field.value.ko}for(const seat of seatItems){const f=e.detail.fields.find(f=>f.type==='image'&&f.page==='index.html'&&f.label.includes(seat.title));if(f)seat.image=f.value[window.i18n.language]||f.value.ko}showSeat()});document.addEventListener('languagechange',showSeat);showSeat();

 document.addEventListener('languagechange',()=>{draw();connectionText()});draw();submit.disabled=true;
})();

// Deep link from the menu-book reservation page; reuse the existing booking dialog.
if(new URLSearchParams(location.search).get("reserve")==="1")document.querySelector("[data-reserve]")?.click();

if(new URLSearchParams(location.search).get('reservation_embed')==='1'){
 const dialog=document.querySelector('#reserve-dialog');
 const logo=document.createElement('img');logo.src='/assets/myeongga-calligraphy-gold.svg';logo.alt=window.i18n.t('명가 · Myeong Ga');logo.className='reservation-book-logo';dialog.prepend(logo);
 const language=window.__MG_PAGE?.language||document.documentElement.lang;
 dialog.querySelector('h2').textContent=({ko:'방문 예약하기',en:'Reserve a Table',th:'จองโต๊ะ'})[language]||'Reserve a Table';
 const preview=dialog.querySelector('.seat-preview'),details=document.createElement('details'),summary=document.createElement('summary');
 details.className='reservation-seat-details';summary.textContent=({ko:'좌석 사진 보기',en:'View seating photos',th:'ดูภาพที่นั่ง'})[language]||'View seating photos';
 preview.before(details);details.append(summary,preview);
 dialog.addEventListener('cancel',event=>event.preventDefault());
 if(!dialog.open)document.querySelector('[data-reserve]')?.click();
}
