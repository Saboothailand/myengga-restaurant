import {need} from './security.mjs';
export function tableLayout(body,previous={}){
 const room=body.room===undefined?(previous.room||''):body.room;
 need(typeof room==='string'&&room.length<=40,400,'방 이름은 40자 이하로 입력해 주세요.');
 const lists={};
 for(const [key,max] of [['adjacentNumbers',20],['connectedRooms',40]]){
  const values=body[key]===undefined?(previous[key]||[]):body[key];
  need(Array.isArray(values)&&values.length<=24&&values.every(v=>typeof v==='string'&&v.trim().length>0&&v.length<=max),400,'붙임 테이블과 연결 가능한 방 목록을 확인해 주세요.');
  lists[key]=[...new Set(values.map(v=>v.trim()))];
 }
 const seats=body.seats===undefined?previous.seats:body.seats;need(seats===undefined||seats===null||(Number.isInteger(seats)&&seats>=1&&seats<=200),400,'좌석 수는 1~200으로 입력하세요.');
 return {room:room.trim(),...lists,...(seats===undefined?{}:{seats})};
}
export function tableSnapshot(table){return {floor:table.floor,number:table.number,...tableLayout(table)}}
