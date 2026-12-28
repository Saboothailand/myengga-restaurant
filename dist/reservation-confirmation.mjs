import {bookingRestaurantName,defaultBookingRestaurant} from './reservation-restaurants.mjs?v=20261228-restaurant-choice';
const website='https://myeong-ga.com';
const copy={
 ko:{
  title:'예약이 확정되었습니다',subject:'예약 확정 안내',
  greeting:name=>name+'님, 안녕하세요.',
  thanks:restaurant=>restaurant+'를 선택해 주셔서 감사합니다. 아래와 같이 예약이 확정되었습니다.',
  closing:restaurant=>restaurant+'에서 정성껏 모시겠습니다. 방문을 기다리겠습니다.',
  labels:['예약자','방문 날짜','방문 시간','인원','예약번호'],people:n=>n+'명',
  location:'방콕 코리안타운 · 수쿰윗 소이 12',timezone:'방콕 시간 · UTC+7',
 },
 en:{
  title:'Your reservation is confirmed',subject:'Reservation confirmed',
  greeting:name=>'Hello '+name+',',
  thanks:restaurant=>'Thank you for choosing '+restaurant+'. Your reservation is confirmed with the details below.',
  closing:restaurant=>'We look forward to welcoming you to '+restaurant+'.',
  labels:['Guest','Date','Time','Party size','Confirmation number'],people:n=>n+(n===1?' guest':' guests'),
  location:'Korean Town, Sukhumvit Soi 12, Bangkok',timezone:'Bangkok time · UTC+7',
 },
 th:{
  title:'ยืนยันการจองเรียบร้อยแล้ว',subject:'ยืนยันการจอง',
  greeting:name=>'สวัสดีคุณ '+name,
  thanks:restaurant=>'ขอบคุณที่เลือกร้าน'+restaurant+' ทางร้านยืนยันการจองตามรายละเอียดด้านล่างนี้',
  closing:restaurant=>'ทางร้านยินดีต้อนรับและหวังว่าจะได้พบคุณที่'+restaurant,
  labels:['ชื่อผู้จอง','วันที่','เวลา','จำนวนผู้เข้าร่วม','หมายเลขการจอง'],people:n=>n+' ท่าน',
  location:'โคเรียนทาวน์ สุขุมวิท ซอย 12 กรุงเทพฯ',timezone:'เวลากรุงเทพฯ · UTC+7',
 },
};
const oneLine=value=>String(value??'').replace(/[\s\p{Cc}]+/gu,' ').trim();
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function reservationConfirmation(booking,id){
 const language=Object.hasOwn(copy,booking.language)?booking.language:'en';
 const text=copy[language],name=oneLine(booking.name);
 const restaurant=bookingRestaurantName(booking.restaurant,language),restaurantEn=bookingRestaurantName(booking.restaurant,'en');
 const location=(!booking.restaurant||booking.restaurant===defaultBookingRestaurant)?text.location:'';
 const values=[name,oneLine(booking.date),oneLine(booking.time)+' ('+text.timezone+')',text.people(booking.guests),oneLine(id)];
 const details=text.labels.map((label,index)=>[label,values[index]]);
 return {language,restaurant,restaurantEn,website,subject:'['+restaurant+'] '+text.subject,title:text.title,greeting:text.greeting(name),thanks:text.thanks(restaurant),closing:text.closing(restaurant),location,details};
}

export function confirmationText(c){
 return [c.greeting,c.thanks,'──────────',c.title,...c.details.map(([label,value])=>label+': '+value),'──────────',c.closing,[c.restaurant,c.location].filter(Boolean).join(' | '),c.website].join('\n\n');
}

export function confirmationGmail(c,recipient){
 const url=new URL('https://mail.google.com/mail/u/0/');
 url.search=new URLSearchParams({view:'cm',fs:'1',to:recipient,su:c.subject,body:confirmationText(c)});
 return url.href;
}

export function confirmationHTML(c){
 const rows=c.details.map(([label,value])=>`<tr><th scope="row" style="text-align:left;vertical-align:top;padding:9px 12px;color:#274737;font-size:13px;border-bottom:1px solid #ded9cb;">${escape(label)}</th><td style="padding:9px 12px;color:#192d24;border-bottom:1px solid #ded9cb;overflow-wrap:anywhere;">${escape(value)}</td></tr>`).join('');
 return `<div lang="${c.language}" style="margin:0 auto;max-width:560px;border:1px solid #d8d2c4;background:#fffdf7;color:#192d24;font:15px/1.6 Arial,sans-serif;"><div style="padding:18px 24px;background:#18382b;color:#fffdf7;"><p style="margin:0;color:#e8cf9b;letter-spacing:2px;font-size:12px;">${escape(c.restaurantEn.toUpperCase())}</p><h2 style="margin:4px 0 0;font-size:24px;">${escape(c.title)}</h2></div><div style="padding:16px 24px;"><p style="margin:0 0 8px;">${escape(c.greeting)}</p><p style="margin:0 0 14px;">${escape(c.thanks)}</p><table style="width:100%;border-collapse:collapse;background:#f3f1e8;">${rows}</table><p style="margin:15px 0 0;">${escape(c.closing)}</p><p style="margin:8px 0 0;color:#375749;"><a href="${c.website}" style="color:#244b39;">${escape(c.restaurant)}</a>${c.location?' · '+escape(c.location):''}</p></div></div>`;
}
