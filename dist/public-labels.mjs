import {contactConsent} from './customer-copy.mjs';
export const publicLabels={ 'text-73e65f002da6':{ko:'메뉴',en:'Menu',th:'เมนูอาหาร'},'text-94e354a5c499':{ko:'메뉴',en:'Menu',th:'เมนูอาหาร'},'text-409dbf50f0fe':{ko:'활동·소식',en:'News & Events',th:'ผลงานและกิจกรรม'},'text-a67756213a91':{ko:'활동·소식',en:'News & Events',th:'ผลงานและกิจกรรม'}};export const creditsDescription={ko:'외부 사진의 출처와 이용 조건입니다.',en:'Sources and rights information for externally sourced photographs.',th:'แหล่งที่มาและข้อมูลสิทธิ์ของภาพจากภายนอก'};for(const id of ['text-6405a5308b16','text-36c597bec206','text-e1017d997b48'])publicLabels[id]=creditsDescription;

export function copyrightCopy(year=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Bangkok',calendar:'gregory',year:'numeric'}).format(new Date()))){return {ko:`© ${year} 명가. 모든 권리 보유.`,th:`© ${year} มยองกา สงวนลิขสิทธิ์`,en:`© ${year} Myeongga. All rights reserved.`}}
for(const id of ['text-8297265c5626','text-cb5321588e62'])Object.defineProperty(publicLabels,id,{enumerable:true,get:()=>copyrightCopy()});

publicLabels['text-f4eb709d6ef6']=contactConsent;
