export function mountAdminPromotions({host}){
 const intro=document.createElement('section');intro.className='card';
 const title=document.createElement('h2');title.textContent='Course & Set · 관리자 검토';
 const note=document.createElement('p');note.textContent='11개 코스·세트의 구성, 정상가·세트가·절약 금액과 선택 메뉴·업그레이드를 확인하세요. 할인율은 관리자 확인 버튼으로만 표시하며 인쇄물에서는 숨깁니다. 한국어·영어·태국어 전환을 지원합니다. 현재 검토 시안이며 실제 주문이나 공개 차림표의 가격은 변경하지 않습니다.';
 const link=document.createElement('a');link.href='/api/admin/promotions/preview';link.target='_blank';link.rel='noopener';link.className='button';link.textContent='전체 화면으로 보기 · 인쇄 / PDF ↗';
 intro.append(title,note,link);
 const frame=document.createElement('iframe');frame.src='/api/admin/promotions/preview';frame.title='명가 Course & Set 프로모션 검토';frame.style.cssText='width:100%;height:82vh;min-height:600px;border:1px solid #766344;border-radius:4px;background:#22221f';
 host.append(intro,frame);
}
