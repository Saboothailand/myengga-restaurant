import {contactConsent} from './customer-copy.mjs';
export const publicLabels={ 'text-73e65f002da6':{ko:'메뉴',en:'Menu',th:'เมนูอาหาร'},'text-94e354a5c499':{ko:'메뉴',en:'Menu',th:'เมนูอาหาร'},'text-409dbf50f0fe':{ko:'활동·소식',en:'News & Events',th:'ผลงานและกิจกรรม'},'text-a67756213a91':{ko:'활동·소식',en:'News & Events',th:'ผลงานและกิจกรรม'}};export const creditsDescription={ko:'외부 사진의 출처와 이용 조건입니다.',en:'Sources and rights information for externally sourced photographs.',th:'แหล่งที่มาและข้อมูลสิทธิ์ของภาพจากภายนอก'};for(const id of ['text-6405a5308b16','text-36c597bec206','text-e1017d997b48'])publicLabels[id]=creditsDescription;

export function copyrightCopy(year=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Bangkok',calendar:'gregory',year:'numeric'}).format(new Date()))){return {ko:`© ${year} 명가. 모든 권리 보유.`,th:`© ${year} มยองกา สงวนลิขสิทธิ์`,en:`© ${year} Myeongga. All rights reserved.`}}
for(const id of ['text-8297265c5626','text-cb5321588e62'])Object.defineProperty(publicLabels,id,{enumerable:true,get:()=>copyrightCopy()});

publicLabels['text-f4eb709d6ef6']=contactConsent;

// Approved activity descriptions, also applied when older CMS text is stored.
Object.assign(publicLabels,{
  "text-61e26dc2c7da": {
    "ko": "식탁을 넘어,",
    "en": "Beyond the dining table,",
    "th": "จากโต๊ะอาหาร"
  },
  "text-71f3800ee31c": {
    "ko": "다양한 한식·문화 활동으로.",
    "en": "sharing Korean food and culture through a variety of activities.",
    "th": "สู่กิจกรรมแบ่งปันอาหารและวัฒนธรรมเกาหลีที่หลากหลาย"
  },
  "text-7a66b1119dd8": {
    "ko": "9월 24일 송편 만들기 워크숍에서 윤대숙 강사가 송편에 담긴 의미와 만드는 법을 소개했습니다.",
    "en": "At a songpyeon-making workshop on 24 September, Yoon Dae-sook shared the meaning of songpyeon and demonstrated how to make it.",
    "th": "ในเวิร์กช็อปทำซงพยอนวันที่ 24 กันยายน คุณยุนแดซุกอธิบายความหมายของซงพยอนและสาธิตวิธีทำ"
  },
  "text-6dc52b7588c9": {
    "ko": "한식 체험 활동에서 연근대 김치와 돼지고기 수육을 함께 만들며 현지 재료와 한식의 만남을 나눴습니다.",
    "en": "A hands-on Korean cooking activity paired Swiss chard kimchi with boiled pork, bringing local ingredients and Korean cooking together.",
    "th": "กิจกรรมเรียนรู้การทำอาหารเกาหลีจับคู่กิมจิสวิสชาร์ดกับหมูต้ม เชื่อมวัตถุดิบท้องถิ่นกับอาหารเกาหลี"
  },
  "text-4d6499133462": {
    "ko": "한식 활동 기록 보기 ↗",
    "en": "Explore the cooking activities ↗",
    "th": "ดูบันทึกกิจกรรมอาหารเกาหลี ↗"
  },
  "text-07c01e1787e8": {
    "ko": "‘8도 김치와 한국요리’를 주제로 배추김치와 김치전을 만들며 한국의 맛과 조리법을 함께 나눴습니다.",
    "en": "A class on regional kimchi and Korean cooking brought participants together to make cabbage kimchi and kimchi pancakes.",
    "th": "คลาสกิมจิภูมิภาคและอาหารเกาหลีชวนผู้เข้าร่วมทำกิมจิผักกาดขาวและแพนเค้กกิมจิ พร้อมเรียนรู้รสชาติและวิธีปรุงอาหารเกาหลี"
  },
  "text-ed70081a6225": {
    "ko": "윤대숙 대표와 함께하는 한식 체험 활동",
    "en": "Hands-on Korean cooking with Yoon Dae-sook",
    "th": "กิจกรรมเรียนรู้การทำอาหารเกาหลีกับคุณยุนแดซุก"
  }
});
