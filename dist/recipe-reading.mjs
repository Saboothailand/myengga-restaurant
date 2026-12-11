export function timingText(value){
 if(!value)return '';
 if(value.mode==='immediate')return '바로 넣기';
 if(value.mode==='duration')return value.amount+({minute:'분',hour:'시간',day:'일'}[value.unit]||'')+' 후 넣기 · 대기/숙성';
 return '';
}
export const TASTE=[['overall','맛 종합 평가'],['salty','짠맛'],['sweet','단맛'],['spicy','매운맛'],['umami','감칠맛'],['bland','싱거움'],['greasy','느끼함']];
export const recipeDate=value=>value?new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'medium'}).format(new Date(value))+' (태국 시간)':'날짜 미기록';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
export function tastingView(value){
 const box=el('section');box.append(el('h3','맛의 평가 · 1–10점'));
 const dl=el('dl');dl.className='recipe-tastes';for(const [key,label] of TASTE){dl.append(el('dt',label),el('dd',value?.[key]==null?'미평가':value[key]+' / 10'))}box.append(dl);
 box.append(el('h4','평가 메모'));const memo=el('p',value?.note||'메모 없음');memo.style.whiteSpace='pre-wrap';box.append(memo);return box;
}
export function recipeReading(data,{title,revision,date,resolve=()=>null}={}){
 const box=el('article');box.className='recipe-reading';box.append(el('h2',title||data.title?.ko||'레시피'),el('p','버전 '+revision+' · '+recipeDate(date)));
 if(data.content&&Object.values(data.content).some(Boolean)){box.append(el('h3','레시피 본문'));for(const [lang,text] of Object.entries(data.content)){if(text){const p=el('p',text);p.lang=lang;p.style.whiteSpace='pre-wrap';box.append(p)}}}
 for(const v of data.variants||[]){box.append(el('h3',(v.label||v.variantId)+' 재료'));const list=el('ul');for(const l of v.lines){const ref=l.name?l:resolve(l);list.append(el('li',(l.part?l.part+'파트 · ':'')+(ref?.name?.ko||l.refId)+' · '+l.quantity+' '+(ref?.unit||'')+(l.note?' · '+l.note:'')))}box.append(list)}
 box.append(el('h3','조리 순서'));const steps=el('ol');for(const step of data.steps||[]){const li=el('li');if(step.part)li.append(el('strong',step.part+'파트'));if(step.timing)li.append(el('p',timingText(step.timing)));for(const [lang,text] of Object.entries(step.text||{})){if(text){const p=el('p',text);p.lang=lang;p.style.whiteSpace='pre-wrap';li.append(p)}}if(step.image){const i=el('img');i.src=step.image;i.alt='조리 단계 사진';li.append(i)}steps.append(li)}box.append(steps);
 for(const src of data.images||[]){const i=el('img');i.src=src;i.alt='레시피 사진';box.append(i)}
 box.append(el('h3','주방 메모'));for(const [lang,text] of Object.entries(data.note||{})){if(text){const p=el('p',text);p.lang=lang;p.style.whiteSpace='pre-wrap';box.append(p)}}
 box.append(tastingView(data.tasting));return box;
}
