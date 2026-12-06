// Operator-facing companion to docs/kitchen-pc-setup.md. No production data/API calls.
const chrome='"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --kiosk-printing "https://myengga.m31.app/kitchen"';
const sections=[
 {id:'printer',title:'프린터 연결',lead:'Xprinter를 윈도우 기본 프린터로 먼저 지정합니다.',steps:[
 'Xprinter 전원과 80mm 감열지를 확인하고 USB로 PC에 연결합니다.',
 '실제 모델에 맞는 제조사 드라이버를 설치하고 Windows 테스트 페이지를 출력합니다.',
 'Windows 설정 → Bluetooth 및 장치 → 프린터 및 스캐너에서 ‘Windows에서 내 기본 프린터를 관리하도록 허용’을 끕니다.',
 'Xprinter를 기본 프린터로 설정합니다. 인쇄 기본 설정은 80mm 롤 · 세로 · 100% 배율 · 드라이버 여백 최소로 맞춥니다.',
 '크롬의 일반 인쇄 미리보기에서도 Xprinter를 고르고 머리글·바닥글(날짜·URL·페이지 번호)을 끕니다.',
 ],note:'프로그램은 프린터를 고르거나 커팅 명령을 보내지 않습니다. 기본 프린터·용지·커팅은 PC와 드라이버에서 설정합니다.'},
 {id:'chrome',title:'크롬 바로가기',lead:'전용 바로가기를 사용하면 인쇄 창 없이 주문서를 보냅니다.',steps:[
 'PC에 설치된 Google Chrome 실행 파일의 실제 위치를 확인합니다.',
 '크롬 바로가기를 만들고 우클릭 → 속성 → ‘대상’에 아래 실행 명령을 넣습니다.',
 '기존 크롬 창을 모두 종료한 다음 이 바로가기로 다시 엽니다. 이미 실행 중인 크롬에는 새 옵션이 적용되지 않을 수 있습니다.',
 '전체 화면이 필요하면 --kiosk 옵션도 추가합니다. 최초 설정·테스트는 일반 창 상태에서 마치는 것이 편합니다.',
 'Windows 로그인 후 자동 실행하려면 Win+R → shell:startup을 열고 이 바로가기를 복사합니다.',
 ],code:chrome,note:'chrome.exe 위치가 다른 PC에서는 경로 부분을 바꾸세요. Windows 자동 로그인 설정은 포함하지 않습니다.'},
 {id:'account',title:'주방 계정 만들기',lead:'일반 직원 계정 대신 주방 화면만 사용하는 계정을 만듭니다.',steps:[
 '관리자 → 주문 관리 → Kitchen orders에서 ‘주방 인쇄 설정’을 엽니다.',
 '새 주방 계정의 아이디·표시 이름·비밀번호를 입력하고 저장합니다. 비밀번호는 6–100자이며 직접 정합니다.',
 '인쇄 시점은 ‘캐시어 확정 시’가 기본입니다. 주문 접수 후 캐시어가 확정해야 주방 티켓이 만들어집니다.',
 '‘주문 즉시 인쇄’를 선택하면 접수·추가 주문 때 티켓을 먼저 만듭니다. 주문의 확정 절차는 유지되고 나중에 confirm으로 같은 수량을 다시 발행하지 않습니다.',
 '계정을 중지하거나 비밀번호를 바꾸거나 ‘모든 PC 강제 로그아웃’을 누르면 기존 주방 세션이 폐기됩니다.',
 ],link:{href:'/admin?section=kitchen',text:'주방 계정·인쇄 설정 열기'},note:'주방 로그인은 30일이며 사용 중 갱신됩니다. 주방 계정에는 주문 생성·정정·취소·정산·통계·관리자 권한이 없습니다.'},
 {id:'automatic',title:'자동 인쇄 켜기',lead:'설정을 확인한 다음 주방 PC에서 직접 켭니다. 새 PC에서는 꺼져 있습니다.',steps:[
 '전용 크롬 바로가기로 https://myengga.m31.app/kitchen을 엽니다.',
 '방금 만든 주방 전용 계정으로 로그인합니다.',
 '처음에는 자동 인쇄를 끄고 테스트 티켓을 수동으로 인쇄해 용지·언어·잘림을 확인합니다.',
 '‘이 PC 자동 인쇄’를 켭니다. 설정은 이 PC의 해당 브라우저에만 저장됩니다.',
 '‘마지막 갱신’ 시각과 서버 연결 상태를 확인합니다. 정상 연결 시 5초 간격으로 새 티켓을 확인합니다.',
 ],link:{href:'/kitchen',text:'주방 화면 열기'},note:'브라우저 데이터 삭제·시크릿 모드에서는 설정이 유지되지 않을 수 있습니다. 로그인 만료 경고가 보이면 자동 인쇄가 중지되므로 다시 로그인하세요.'},
 {id:'power',title:'전원·화면 설정',lead:'2in1 PC는 전원을 연결한 상태로 주방 전용으로 사용합니다.',steps:[
 'Windows 전원 설정에서 절전·최대 절전·자동 화면 잠금을 끕니다. 현장 운영 정책에 맞춰 직접 설정합니다.',
 '제조사 앱에서 배터리 보호·충전 한도 80% 설정을 지원하는지 확인합니다.',
 '크롬을 종료하지 않고 주방 화면을 계속 열어 둡니다. 브라우저의 탭 절전·메모리 절약으로 주방 탭이 비활성화되지 않는지 확인합니다.',
 '화면을 가린 상태에서도 실제로 출력되는지 시험합니다. OS 절전이나 크롬의 백그라운드 실행 제한은 페이지 코드로 해제할 수 없습니다.',
 ],note:'처음 사이트와 폰트를 읽기 전에는 인터넷 연결이 필요합니다. 폰트 미확인 표시가 뜨면 실제 출력물의 네 언어를 꼭 확인하세요.'},
 {id:'test',title:'첫 설치 테스트',lead:'아래 순서로 확인한 뒤 실제 주문에 사용하세요.',steps:[
 '한국어·태국어·영어·미얀마어 이름, 옵션·요청사항, 메모가 있는 테스트 주문을 접수합니다.',
 '기본 설정에서 접수 직후 출력되지 않고 캐시어 확정 후 한 장만 나오는지 확인합니다.',
 '네 언어, 큰 수량, S/L 옵션, 요청사항, 태국 성조·미얀마 결합 문자, 좌우 잘림을 확인합니다. 긴 메뉴명과 < > & 메모도 시험합니다.',
 '추가 주문은 추가분만, 정정은 수량 차이, 취소는 취소 표시가 나오는지 확인합니다.',
 '인터넷을 끊었다 다시 연결해 밀린 티켓을 순서대로 인쇄하는지 확인합니다.',
 '다른 PC와 같은 티켓을 동시에 자동 인쇄하지 않는지, 계정 강제 로그아웃 시 인쇄가 멈추는지 확인합니다.',
 ],note:'손님 메모는 번역하지 않습니다. ‘인쇄 요청 성공’은 브라우저 요청 상태이며 실물 출력 완료를 뜻하지 않습니다.'},
 {id:'troubleshooting',title:'오류·재인쇄',lead:'출력 여부가 불확실하면 프린터를 확인한 뒤 수동 재인쇄합니다.',issues:[
 ['아무것도 출력되지 않음','전원·감열지·USB·Windows 기본 프린터·크롬 전용 바로가기를 확인합니다. Windows 테스트 페이지부터 출력하세요.'],
 ['캐시어 확정 전에는 안 나옴','기본 설정은 정상입니다. 접수 직후 출력하려면 관리자에서 ‘주문 즉시 인쇄’를 선택하세요.'],
 ['인쇄 창이 계속 뜸','크롬을 모두 종료하고 --kiosk-printing이 들어간 바로가기로 다시 시작합니다.'],
 ['서버 연결 끊김','인터넷을 확인합니다. 연결이 돌아오면 자동으로 다시 조회합니다. 서버에서 인쇄 작업을 확보하지 못하면 출력하지 않습니다.'],
 ['폰트 미확인','최대 5초 대기 후 미확인 표시로 인쇄할 수 있습니다. 네트워크와 실제 한글·태국어·영어·미얀마어 출력물을 확인하세요.'],
 ['인쇄 실패 / unknown','자동으로 반복 출력하지 않습니다. 실물을 확인하고 해당 티켓의 ‘재인쇄’를 누르세요.'],
 ['인쇄 중 상태가 남음','이미 출력됐을 수 있습니다. 최소 2분 후 프린터를 확인하고, 재인쇄 버튼에서 미확인 작업을 해제한 다음 다시 인쇄합니다.'],
 ['글자가 잘리거나 너무 작음','용지 80mm 롤·100% 배율·드라이버 여백·크롬 머리글/바닥글을 확인합니다. 기종별 인쇄 가능 폭은 다릅니다.'],
 ['로그인 만료 / 세션 폐기','자동 인쇄가 멈춥니다. 관리자에게 계정 사용 상태를 확인하고 주방 계정으로 다시 로그인하세요.'],
 ],note:'종이에 이미 출력됐을 수 있는 작업은 중복을 막기 위해 자동 재출력하지 않습니다. 재인쇄 회차는 시도 횟수입니다.'},
];
const checklist=['Windows 테스트 페이지 출력','기본 프린터 Xprinter · 80mm 롤 · 100% 배율','크롬 머리글·바닥글 끄기','전용 바로가기 --kiosk-printing 적용','주방 전용 계정 로그인','네 언어·옵션·메모·잘림 실물 확인','캐시어 확정 후 한 장 출력','추가·정정·취소·통신 복구 확인','전원·절전 설정 확인'];
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
export function mountAdminManuals({host,status}){
 const root=node('article',undefined,'admin-manual');root.lang='ko';root.setAttribute('data-admin-data','');
 const hero=node('div',undefined,'manual-hero'),eyebrow=node('p','INSTALLATION & OPERATIONS','manual-eyebrow'),title=node('h2','주방 PC 설치 매뉴얼'),intro=node('p','2in1 윈도우 PC · USB Xprinter 80mm · Google Chrome');
 const actions=node('div',undefined,'manual-actions'),print=node('button','매뉴얼 인쇄');print.type='button';print.onclick=()=>window.print();
 const download=node('button','텍스트로 저장');download.type='button';download.onclick=()=>{
  const text=['명가 주방 PC 설치 매뉴얼',...sections.flatMap((s,i)=>['',`${i+1}. ${s.title}`,s.lead,...(s.steps||[]).map((v,j)=>(j+1)+') '+v),s.code||'',...(s.issues||[]).map(([a,b])=>a+': '+b),s.note||''])].join('\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/plain;charset=utf-8'})),a=node('a');a.href=url;a.download='Myeongga_Kitchen_PC_Manual.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 actions.append(print,download);hero.append(eyebrow,title,intro,actions);root.append(hero);
 const toc=node('nav',undefined,'manual-toc');toc.setAttribute('aria-label','설치 매뉴얼 목차');sections.forEach((s,i)=>{const a=node('a',(i+1)+'. '+s.title);a.href='#manual-'+s.id;toc.append(a)});root.append(toc);
 sections.forEach((s,i)=>{
  const section=node('section',undefined,'manual-section');section.id='manual-'+s.id;
  const heading=node('h3');heading.append(node('span',String(i+1).padStart(2,'0'),'manual-step-number'),document.createTextNode(s.title));section.append(heading,node('p',s.lead,'manual-lead'));
  if(s.steps){const ol=node('ol');s.steps.forEach(step=>ol.append(node('li',step)));section.append(ol)}
  if(s.code){const code=node('pre'),sample=node('code',s.code);code.append(sample);const copy=node('button','실행 명령 복사');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(s.code);status.textContent='크롬 실행 명령을 복사했습니다.'}catch{status.textContent='복사할 수 없습니다. 위 명령을 직접 선택해 복사하세요.'}};section.append(code,copy)}
  if(s.issues){const dl=node('dl',undefined,'manual-troubleshooting');s.issues.forEach(([title,text])=>{dl.append(node('dt',title),node('dd',text))});section.append(dl)}
  if(s.link){const a=node('a',s.link.text+' ↗','button');a.href=s.link.href;a.target='_blank';a.rel='noopener';section.append(a)}
  if(s.note)section.append(node('p',s.note,'manual-note'));root.append(section);
 });
 const checks=node('section',undefined,'manual-section manual-checklist');checks.append(node('h3','설치 완료 체크리스트'),node('p','직접 확인한 항목만 체크하세요. 이 브라우저에만 저장됩니다.'));
 let saved=[];try{saved=JSON.parse(localStorage.getItem('myengga-kitchen-setup-checks-v1')||'[]')}catch{}if(!Array.isArray(saved))saved=[];
 const progress=node('p',undefined,'manual-progress');
 const drawProgress=()=>{progress.textContent=checks.querySelectorAll('input:checked').length+' / '+checklist.length+'개 직접 확인'};
 checklist.forEach((text,i)=>{const label=node('label'),input=node('input');input.type='checkbox';input.checked=saved.includes(i);input.onchange=()=>{try{localStorage.setItem('myengga-kitchen-setup-checks-v1',JSON.stringify([...checks.querySelectorAll('input')].flatMap((x,j)=>x.checked?[j]:[])))}catch{status.textContent='체크 상태를 저장할 수 없습니다. 이 화면에서만 표시합니다.'}drawProgress()};label.append(input,document.createTextNode(text));checks.append(label)});checks.append(progress);drawProgress();root.append(checks);
 host.replaceChildren(root);
}
