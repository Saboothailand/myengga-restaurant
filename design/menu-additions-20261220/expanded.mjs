export const expandedAdditions=[
 {id:'charcoal-story',ko:'숯불 위에 담은 명가의 정성',en:'Crafted over charcoal, served with heritage.',th:'ความใส่ใจของมยองกาบนเตาถ่าน',type:'A',image:'mb-add-01-hero-ai.jpg'},
 {id:'saenggalbi-signature',ko:'생갈비',en:'Fresh Beef Short Rib',th:'ซี่โครงเนื้อไม่หมัก',type:'A',image:'mb-add-02-saenggalbi-ai.jpg'},
 {id:'myeongga-table',ko:'명가에서 즐기는 순서',en:'The Myeongga Table',th:'ลำดับความอร่อยที่มยองกา',type:'A',image:'mb-add-03-table-ai.jpg'},
 {id:'lunch-set-expanded',ko:'불고기 한상',en:'Bulgogi Lunch Set',th:'ชุดบูลโกกิ',type:'A',image:'mb-add-04-lunch-ai.jpg'},
 {id:'lunch-menu-expanded',ko:'점심특선',en:'Lunch Specials',th:'เมนูพิเศษมื้อกลางวัน',type:'dark-B',image:'mb-add-04-lunch-ai.jpg'},
 {id:'signature-dishes-expanded',ko:'명가의 요리',en:'Myeongga Specialties',th:'อาหารจานพิเศษของมยองกา',type:'dark-B',image:'mb-add-05-dishes-ai.jpg'},
 {id:'seafood-dishes-expanded',ko:'명가의 해물 요리',en:'Seafood Specialties',th:'อาหารทะเลจานพิเศษ',type:'dark-B',image:'mb-add-05-dishes-ai.jpg'},
 {id:'hwayo-expanded',ko:'화요',en:'Hwayo',th:'ฮวาโย',type:'dark-B',image:'mb-add-06-sul-ai.jpg'},
 {id:'traditional-spirits-expanded',ko:'한국의 술',en:'Korean Spirits',th:'สุราเกาหลี',type:'dark-B',image:'mb-add-06-sul-ai.jpg'}
];
// Runs in the browser during the build. Clone the original sample; do not rewrite its source.
export function expandForReadability(plans){
 const original=[...document.querySelectorAll('.sheet')],result=original.slice(0,3).map(s=>s.cloneNode(true));
 const selectRows=(sheet,names)=>sheet.querySelectorAll('.menu-row').forEach(row=>{if(!names.includes(row.dataset.menu))row.remove()});
 const setHeading=(sheet,plan)=>{for(const lang of ['ko','en','th'])sheet.querySelector('.list-heading [lang='+lang+']').textContent=plan[lang]};
 const lunch=original[3],feature=lunch.querySelector('.feature-set'),set=lunch.cloneNode(true),trim=set.querySelector('.trim');
 const image=trim.querySelector('.visual');image.className='visual rib-photo lunch-feature-photo';
 const logo=trim.querySelector('.logo'),tag=trim.querySelector('.proof-tag'),footer=trim.querySelector('.page-foot');
 const copy=document.createElement('div');copy.className='hero-copy lunch-feature-copy';
 copy.innerHTML='<div class="hero-name"><div><h1 lang="ko">불고기 한상</h1><div class="english" lang="en">Bulgogi Lunch Set</div><div class="thai" lang="th">ชุดบูลโกกิ</div></div><span class="pending set-price">가격<br>[사장님 확인]</span></div><div class="gold-rule"></div>';
 copy.append(lunch.querySelector('.lunch-time').cloneNode(true));for(const p of feature.querySelectorAll(':scope>p'))copy.append(p.cloneNode(true));copy.append(lunch.querySelector('.list-note').cloneNode(true));
 trim.replaceChildren(image,logo,tag,copy,footer);result.push(set);
 const lunchMenu=lunch.cloneNode(true);lunchMenu.querySelector('.feature-set').remove();lunchMenu.classList.add('expanded-lunch-menu');result.push(lunchMenu);
 const dishes=original[4].cloneNode(true);selectRows(dishes,['갈비찜','육회','구절판']);dishes.classList.add('expanded-three');result.push(dishes);
 const seafood=original[4].cloneNode(true);selectRows(seafood,['간장게장','양념게장','해물탕']);seafood.classList.add('expanded-three','expanded-seafood');setHeading(seafood,plans[6]);result.push(seafood);
 const hwayo=original[5].cloneNode(true);selectRows(hwayo,['화요 17도','화요 25도','화요 41도']);hwayo.classList.add('expanded-three','expanded-hwayo');setHeading(hwayo,plans[7]);result.push(hwayo);
 const spirits=original[5].cloneNode(true);selectRows(spirits,['복분자','설중매','백세주','청하','막걸리']);spirits.classList.add('expanded-spirits');
 spirits.querySelector('.list-note').innerHTML='상표 없는 연출 사진<br><span lang="en">Unlabelled still life</span><br><span class="thai" lang="th">ภาพจัดฉากไม่มีฉลาก</span>';result.push(spirits);
 for(const sheet of original)sheet.remove();
 for(const [index,sheet]of result.entries()){
  sheet.dataset.addition=plans[index].id;sheet.setAttribute('aria-label','추가 '+(index+1)+'. '+plans[index].ko);
  sheet.querySelector('.page-foot>span:last-child').textContent='연출 이미지 · '+String(index+1).padStart(2,'0');
  document.body.append(sheet);
 }
 document.body.classList.add('expanded-sample');document.querySelector('.proof-nav>span').textContent='명가 · 추가 메뉴 샘플 / 9 pages';document.title='명가 · 추가 메뉴 샘플 9장';
}
