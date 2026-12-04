// Table identity remains the numeric number; layout is descriptive metadata.
export function layoutText(table,lang='ko'){
 const parts=[],room=table.room||'',joined=table.adjacentNumbers||[],rooms=table.connectedRooms||[];
 const labels={ko:['방 ','번과 붙어 있음','방 연결 가능: '],th:['ห้อง ','โต๊ะติดกัน: ','เปิดเชื่อมห้องได้: '],my:['အခန်း ','ကပ်လျက်စားပွဲ: ','အခန်းချိတ်ဆက်နိုင်သည်: '],en:['Room ','Adjacent tables: ','Rooms can connect: ']}[lang]||['Room ','Adjacent tables: ','Rooms can connect: '];
 if(room)parts.push(labels[0]+room);
 if(joined.length)parts.push(lang==='ko'?joined.join(', ')+labels[1]:labels[1]+joined.join(', '));
 if(rooms.length>1)parts.push(labels[2]+rooms.join(' + '));
 return parts.join(' · ');
}
