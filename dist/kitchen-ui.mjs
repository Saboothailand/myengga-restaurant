export const kitchenLanguages=[['ko','한국어'],['th','ไทย'],['en','English'],['my','မြန်မာ']];
const rows={
 language:['언어','ภาษา','Language','ဘာသာစကား'],
 title:['주방 주문','ออเดอร์ครัว','Kitchen orders','မီးဖိုချောင် အော်ဒါများ'],
 loginTitle:['주방 전용 로그인','เข้าสู่ระบบครัว','Kitchen sign in','မီးဖိုချောင် ဝင်ရန်'],
 loginHint:['주방 계정으로 로그인해 주세요.','กรุณาเข้าสู่ระบบด้วยบัญชีครัว','Sign in with your kitchen account.','မီးဖိုချောင် အကောင့်ဖြင့် ဝင်ပါ။'],
 id:['아이디','รหัสบัญชี','Account ID','အကောင့် ID'],password:['비밀번호','รหัสผ่าน','Password','စကားဝှက်'],login:['로그인','เข้าสู่ระบบ','Sign in','ဝင်မည်'],logout:['로그아웃','ออกจากระบบ','Sign out','ထွက်မည်'],
 auto:['이 PC 자동 인쇄','พิมพ์อัตโนมัติบนคอมพิวเตอร์นี้','Automatic printing on this PC','ဤကွန်ပျူတာတွင် အလိုအလျောက် ပုံနှိပ်ရန်'],
 setup:['최초 설치 시 기본 프린터·80mm 용지·크롬 kiosk-printing 설정을 확인한 후 켜세요.','ก่อนเปิดใช้ครั้งแรก ตรวจสอบเครื่องพิมพ์เริ่มต้น กระดาษ 80 มม. และ Chrome kiosk-printing','Before enabling, check the default printer, 80 mm paper and Chrome kiosk-printing setup.','မဖွင့်မီ မူလပရင်တာ၊ 80 mm စက္ကူနှင့် Chrome kiosk-printing ကို စစ်ဆေးပါ။'],
 waiting:['대기','รอดำเนินการ','Waiting','စောင့်ဆိုင်းဆဲ'],completed:['완료','เสร็จแล้ว','Completed','ပြီးဆုံး'],empty:['티켓이 없습니다.','ไม่มีใบออเดอร์','No tickets.','အော်ဒါလက်မှတ် မရှိပါ။'],print:['인쇄','พิมพ์','Print','ပုံနှိပ်'],reprint:['재인쇄','พิมพ์ซ้ำ','Reprint','ပြန်ပုံနှိပ်'],
 sessionExpired:['주방 로그인이 만료되었습니다. 자동 인쇄를 멈춥니다.','เซสชันครัวหมดอายุ หยุดพิมพ์อัตโนมัติแล้ว','Kitchen session expired. Automatic printing has stopped.','မီးဖိုချောင် ဝင်ထားသည့်အချိန် ကုန်ဆုံးပါပြီ။ အလိုအလျောက် ပုံနှိပ်မှု ရပ်ထားသည်။'],
 revoked:['주방 세션이 폐기되었습니다. 다시 로그인하세요.','เซสชันครัวถูกยกเลิก กรุณาเข้าสู่ระบบอีกครั้ง','Kitchen session was revoked. Sign in again.','မီးဖိုချောင် အသုံးပြုခွင့် ပယ်ဖျက်ထားသည်။ ပြန်ဝင်ပါ။'],
 credentials:['주방 아이디·비밀번호를 확인하세요.','ตรวจสอบรหัสบัญชีครัวและรหัสผ่าน','Check your kitchen account ID and password.','မီးဖိုချောင် အကောင့် ID နှင့် စကားဝှက်ကို စစ်ဆေးပါ။'],
 loggedOut:['로그아웃했습니다. 자동 인쇄가 중지되었습니다.','ออกจากระบบแล้ว หยุดพิมพ์อัตโนมัติแล้ว','Signed out. Automatic printing has stopped.','ထွက်ပြီးပါပြီ။ အလိုအလျောက် ပုံနှိပ်မှု ရပ်ထားသည်။'],
 requestFailed:['주방 요청을 처리하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.','ดำเนินการคำขอครัวไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง','Could not complete the kitchen request. Check the connection and try again.','မီးဖိုချောင် တောင်းဆိုချက် မပြီးမြောက်ပါ။ ချိတ်ဆက်မှုကို စစ်ဆေးပြီး ထပ်ကြိုးစားပါ။'],
 tooMany:['요청이 많습니다. 잠시 후 다시 시도해 주세요.','มีคำขอมากเกินไป กรุณาลองใหม่ภายหลัง','Too many requests. Please try again shortly.','တောင်းဆိုမှု များနေသည်။ ခဏစောင့်ပြီး ထပ်ကြိုးစားပါ။'],
 reconcile:['이전 인쇄 결과가 서버 상태와 다릅니다. 해당 티켓을 확인하세요.','ผลพิมพ์ก่อนหน้าไม่ตรงกับสถานะเซิร์ฟเวอร์ โปรดตรวจสอบใบออเดอร์','The previous print result differs from server state. Check the ticket.','ယခင် ပုံနှိပ်ရလဒ်သည် ဆာဗာအခြေအနေနှင့် မကိုက်ညီပါ။ အော်ဒါလက်မှတ်ကို စစ်ဆေးပါ။'],
 busy:['다른 PC 또는 이전 작업이 처리 중입니다.','คอมพิวเตอร์อื่นหรืองานก่อนหน้ากำลังดำเนินการ','Another PC or previous job is processing this ticket.','အခြားကွန်ပျူတာ သို့မဟုတ် ယခင်အလုပ်က ဆောင်ရွက်နေသည်။'],
 storage:['PC 저장소 오류: 자동 인쇄를 켤 수 없습니다.','พื้นที่จัดเก็บมีปัญหา เปิดพิมพ์อัตโนมัติไม่ได้','PC storage error: automatic printing cannot be enabled.','ကွန်ပျူတာ သိုလှောင်မှု အမှားကြောင့် အလိုအလျောက် ပုံနှိပ်မှု ဖွင့်၍မရပါ။'],
 printFailed:['인쇄 실패: {message}','พิมพ์ไม่สำเร็จ: {message}','Printing failed: {message}','ပုံနှိပ်မှု မအောင်မြင်ပါ: {message}'],
 confirmPrint:['프린터를 확인했습니까? 이 티켓을 수동 인쇄/재인쇄할까요?','ตรวจสอบเครื่องพิมพ์แล้วหรือยัง ต้องการพิมพ์หรือพิมพ์ซ้ำด้วยตนเองหรือไม่?','Have you checked the printer? Print or reprint this ticket manually?','ပရင်တာကို စစ်ဆေးပြီးပြီလား။ ဤအော်ဒါကို ကိုယ်တိုင် ပုံနှိပ်/ပြန်ပုံနှိပ်မည်လား။'],
 confirmRelease:['출력이 이미 되었을 수 있습니다. 2분 경과한 미확인 작업을 해제하고 재인쇄할까요?','งานนี้อาจพิมพ์แล้ว ปลดงานที่ไม่ยืนยันเกิน 2 นาทีและพิมพ์ซ้ำหรือไม่?','This may already have printed. Release the unconfirmed job after 2 minutes and reprint?','ပုံနှိပ်ပြီး ဖြစ်နိုင်သည်။ ၂ မိနစ်ကျော် အတည်မပြုရသေးသော အလုပ်ကို ဖြေလွှတ်၍ ပြန်ပုံနှိပ်မည်လား။'],
 table:['{floor}층 · {table}번 · {time}','ชั้น {floor} · โต๊ะ {table} · {time}','Floor {floor} · Table {table} · {time}','အထပ် {floor} · စားပွဲ {table} · {time}'],
 font:['폰트 미확인: 실제 출력 내용을 확인하세요.','ยังไม่ยืนยันแบบอักษร โปรดตรวจสอบกระดาษที่พิมพ์','Font not verified: check the physical printout.','ဖောင့်ကို အတည်မပြုရသေးပါ။ ပုံနှိပ်စာရွက်ကို စစ်ဆေးပါ။'],
 printed:['인쇄 요청 성공 (실물 출력은 프린터에서 확인)','ส่งคำขอพิมพ์สำเร็จ (ตรวจสอบกระดาษที่เครื่องพิมพ์)','Print request succeeded (check paper output at the printer)','ပုံနှိပ်တောင်းဆိုမှု အောင်မြင်သည် (ပရင်တာတွင် စာရွက်ထွက်မှု စစ်ဆေးပါ)'],
 printing:['인쇄 중 / 중단된 작업은 2분 뒤 확인 후 재인쇄','กำลังพิมพ์ / งานที่หยุดให้ตรวจสอบหลัง 2 นาทีก่อนพิมพ์ซ้ำ','Printing / check interrupted jobs after 2 minutes before reprinting','ပုံနှိပ်နေသည် / ရပ်သွားသောအလုပ်ကို ၂ မိနစ်အကြာ စစ်ဆေးပြီးမှ ပြန်ပုံနှိပ်ပါ'],
 queued:['인쇄 대기','รอพิมพ์','Queued to print','ပုံနှိပ်ရန် စောင့်နေသည်'],failed:['인쇄 실패','พิมพ์ไม่สำเร็จ','Print failed','ပုံနှိပ်မှု မအောင်မြင်ပါ'],unknown:['인쇄 결과 확인 필요','ต้องตรวจสอบผลการพิมพ์','Print result needs checking','ပုံနှိပ်ရလဒ်ကို စစ်ဆေးရန်လိုသည်'],
 connected:['마지막 갱신 {time} · 서버 연결됨','อัปเดตล่าสุด {time} · เชื่อมต่อเซิร์ฟเวอร์แล้ว','Last updated {time} · Connected to server','နောက်ဆုံး ပြင်ဆင်ချိန် {time} · ဆာဗာနှင့် ချိတ်ဆက်ထားသည်'],
 offline:['연결/인쇄 확인 필요: {message} · 연결 복구 후 다시 확인합니다.','ตรวจสอบการเชื่อมต่อหรือการพิมพ์: {message} · จะตรวจสอบอีกครั้งเมื่อเชื่อมต่อได้','Check connection/printing: {message} · Will check again when connected.','ချိတ်ဆက်မှု/ပုံနှိပ်မှုကို စစ်ဆေးပါ: {message} · ချိတ်ဆက်မှုပြန်ရလျှင် ထပ်စစ်မည်။'],
 New:['신규 주문','ออเดอร์ใหม่','New order','အော်ဒါအသစ်'],Addition:['추가 주문','ออเดอร์เพิ่ม','Additional order','ထပ်တိုးအော်ဒါ'],Correction:['주문 수정','แก้ไขออเดอร์','Order correction','အော်ဒါ ပြင်ဆင်မှု'],Cancellation:['주문 취소','ยกเลิกออเดอร์','Order cancellation','အော်ဒါ ပယ်ဖျက်မှု'],
};
export const kitchenMessages=Object.fromEntries(Object.entries(rows).map(([key,values])=>[key,Object.fromEntries(kitchenLanguages.map(([lang],i)=>[lang,values[i]]))]));
export function kitchenText(key,language='ko',parameters={}){return (kitchenMessages[key]?.[language]||kitchenMessages[key]?.ko||key).replace(/\{(\w+)\}/g,(_,name)=>String(parameters[name]??''))}
export function kitchenError(message,language='ko'){const aliases={'폰트 미확인: 프린터의 언어 표시를 확인하세요.':'font','인쇄 창을 열 수 없습니다.':'requestFailed','인쇄 iframe을 열 수 없습니다.':'requestFailed'};const key=aliases[message]||Object.keys(kitchenMessages).find(key=>Object.values(kitchenMessages[key]).includes(message));return kitchenText(key||'requestFailed',language)}
export function isKitchenSessionLoss({path,status,authenticated,remembered}){return status===401&&path!=='login'&&(authenticated||remembered)}
