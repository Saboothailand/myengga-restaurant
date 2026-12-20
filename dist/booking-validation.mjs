export const validBookingPhone=value=>typeof value==='string'&&value.length<=40&&/^[+0-9 -]+$/.test(value)&&value.replace(/\D/g,'').length>=9;
export const validBookingEmail=value=>typeof value==='string'&&value.length<200&&(value===''||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
export const bookingValidation={
 ko:{phone:'전화번호는 숫자 9자리 이상이며 숫자, +, 공백, -만 사용할 수 있습니다.',email:'이메일 형식을 확인해 주세요.',optional:'선택',privacy:'개인정보 처리방침',fields:'예약 정보를 확인해 주세요.',date:'예약 가능한 방문 날짜와 시간을 선택해 주세요.'},
 th:{phone:'กรุณากรอกหมายเลขโทรศัพท์อย่างน้อย 9 หลัก โดยใช้เฉพาะตัวเลข + ช่องว่าง และ -',email:'กรุณาตรวจสอบรูปแบบอีเมล',optional:'ไม่บังคับ',privacy:'นโยบายความเป็นส่วนตัว',fields:'กรุณาตรวจสอบข้อมูลการจอง',date:'กรุณาเลือกวันและเวลาที่สามารถจองได้'},
 en:{phone:'Enter at least 9 digits using only numbers, +, spaces and -.',email:'Enter a valid email address.',optional:'Optional',privacy:'Privacy Policy',fields:'Please check the reservation details.',date:'Choose an available reservation date and time.'}
};
