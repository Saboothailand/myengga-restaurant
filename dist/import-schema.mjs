export const importSchemas={
 staff:{file:'staff.csv',headers:['직원번호','직원이름','재직상태(재직/퇴사/중지)','역할(일반 직원/캐시어/매니저)','전화번호','사용언어(ko/th/en/my)','급여기준(월급/일급)','월기본급','일급','급여마감일','급여지급일','지급월(급여 마감 월/다음 달)','지급방식(은행 이체/현금)','은행명','계좌번호','예금주','사회보장등록','근무시작','근무종료','주휴무요일(예: 월|화)','입사일','퇴사일','워크퍼밋만료일'],example:['DEMO001','예시 직원','재직','일반 직원','','th','월급','15000','0','0','0','다음 달','은행 이체','예시 은행','00001234','예시 직원','등록 확인 필요','09:00','18:00','월|화','2026-12-01','','']},
 ingredients:{file:'ingredients.csv',headers:['재료명_ko','재료명_th','재료명_en','재료명_my','분류','기본단위(g/ml/개)','구매단위수량','구매가_THB','공급처','메모'],example:['예시 소금','','Example salt','','소스','g','1000','30','','예시만 삭제 후 사용']},
 recipe_ingredients:{file:'recipe_ingredients.csv',headers:['메뉴코드','파트명(없으면 공통)','재료명_ko','수량','단위','메모'],example:['M-0001','A 양념','예시 소금','10','g','예시']},
 recipe_steps:{file:'recipe_steps.csv',headers:['메뉴코드','파트명','순서','내용_ko','내용_th','내용_en','내용_my'],example:['M-0001','A 양념','1','재료를 섞는다','ผสมส่วนผสม','Mix ingredients','ပါဝင်ပစ္စည်းများ ရောမွှေပါ']}
};
// RFC 4180, including quoted commas/newlines, escaped quotes and UTF-8 BOM.
export function parseCSV(text){
 if(typeof text!=='string'||text.length>1000000)throw new Error('csv_size');
 text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=ch;continue}
 if(ch==='"'){if(cell||closed)throw new Error('csv_format');quoted=true}
 else if(ch===','){row.push(cell);cell='';closed=false}
 else if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x!==''))rows.push(row);row=[];cell='';closed=false}
 else {if(closed)throw new Error('csv_format');cell+=ch}}
 if(quoted)throw new Error('csv_format');row.push(cell);if(row.some(x=>x!==''))rows.push(row);if(rows.length>10001)throw new Error('csv_size');return rows;
}
