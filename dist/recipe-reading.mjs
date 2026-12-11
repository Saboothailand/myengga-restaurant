export function timingText(value,language='ko'){
 if(!value)return '';
 if(value.mode==='immediate')return language==='en'?'Add immediately':'바로 넣기';
 if(value.mode==='duration')return language==='en'?`Add after ${value.amount} ${value.unit}${value.amount===1?'':'s'} · rest/age`:value.amount+({minute:'분',hour:'시간',day:'일'}[value.unit]||'')+' 후 넣기 · 대기/숙성';
 return '';
}
export const TASTE=[['overall','맛 종합 평가'],['salty','짠맛'],['sweet','단맛'],['spicy','매운맛'],['umami','감칠맛'],['bland','싱거움'],['greasy','느끼함']];
const TASTE_EN={overall:'Overall taste',salty:'Saltiness',sweet:'Sweetness',spicy:'Spiciness',umami:'Umami',bland:'Blandness',greasy:'Greasiness'};
export const recipeDate=(value,language='ko')=>value?new Intl.DateTimeFormat(language==='en'?'en-GB':'ko-KR',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'medium'}).format(new Date(value))+(language==='en'?' (Thailand time)':' (태국 시간)'):(language==='en'?'Date not recorded':'날짜 미기록');
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
// Fallbacks are explicitly marked, never presented as completed automatic translations.
export function recipeText(words,language){
 if(typeof words==='string')return words;
 if(words?.[language]?.trim())return words[language];
 const source=words?.ko||words?.en||words?.th||words?.my||'';
 return source?source+(language==='en'?' [Original]':' [원문]'):'';
}
export function tastingView(value,language='ko'){
 const english=language==='en',box=el('section');box.append(el('h3',english?'Taste evaluation · 1–10':'맛의 평가 · 1–10점'));
 const dl=el('dl');dl.className='recipe-tastes';for(const [key,label] of TASTE){dl.append(el('dt',english?TASTE_EN[key]:label),el('dd',value?.[key]==null?(english?'Not rated':'미평가'):value[key]+' / 10'))}box.append(dl);
 box.append(el('h4',english?'Evaluation notes (original)':'평가 메모'));const memo=el('p',value?.note||(english?'No notes':'메모 없음'));memo.style.whiteSpace='pre-wrap';box.append(memo);return box;
}
export function partLabel(id,parts=[],language='ko'){const name=parts.find(p=>p.id===id)?.name;return id+(language==='en'?' part':'파트')+(name?' · '+name:'')}
export function recipeReading(data,{title,revision,date,resolve=()=>null,language,code=data.code}={}){
 const english=language==='en',text=(ko,en)=>english?en:ko;
 const box=el('article');box.className='recipe-reading';if(language)box.lang=language;
 if(code)box.append(el('p',String(code).replace(/^R(?=\d+$)/,'M-')));const titleWords=title||data.title;box.append(el('h2',typeof titleWords==='string'?titleWords:(language?recipeText(titleWords,language):titleWords?.ko)||text('레시피','Recipe')),el('p','V'+revision+' · '+recipeDate(date,language)));
 if(data.prepTimeMinutes)box.append(el('p',text('조리 시간: ','Preparation time: ')+data.prepTimeMinutes+text('분',' min')));
 const appendWords=(parent,words)=>{if(language){const content=recipeText(words,language);if(content){const p=el('p',content);p.lang=words?.[language]?language:(words?.ko?'ko':'en');p.style.whiteSpace='pre-wrap';parent.append(p)}}else for(const [lang,content] of Object.entries(words||{})){if(content){const p=el('p',content);p.lang=lang;p.style.whiteSpace='pre-wrap';parent.append(p)}}};
 if(data.content&&Object.values(data.content).some(Boolean)){box.append(el('h3',text('레시피 본문','Recipe')));appendWords(box,data.content)}
 for(const v of data.variants||[]){box.append(el('h3',(v.label==='기본'?text('기본','Standard'):(v.label||text('기본','Standard')))+' · '+text('재료','Ingredients')));const list=el('ul');for(const l of v.lines){const ref=l.name?l:resolve(l),name=language?recipeText(ref?.name,language):ref?.name?.ko;list.append(el('li',(l.part?partLabel(l.part,data.parts,language)+' · ':'')+(name||text('(보관된 재료)','(archived ingredient)'))+' · '+l.quantity+' '+(ref?.unit==='ea'?text('개','pcs'):ref?.unit||'')+(l.note?' · '+l.note:'')))}box.append(list)}
 box.append(el('h3',text('조리 순서','Steps')));const steps=el('ol');for(const step of data.steps||[]){const li=el('li');if(step.part)li.append(el('strong',partLabel(step.part,data.parts,language)));if(step.timing)li.append(el('p',timingText(step.timing,language)));appendWords(li,step.text);if(step.image){const i=el('img');i.src=step.image;i.alt=text('조리 단계 사진','Step photo');li.append(i)}steps.append(li)}box.append(steps);
 for(const src of [...new Set([data.image,...(data.images||[])].filter(Boolean))]){const i=el('img');i.src=src;i.alt=text('레시피 사진','Recipe photo');box.append(i)}
 box.append(el('h3',text('주방 메모','Kitchen notes')));if(Array.isArray(data.kitchenNotes)){const notes=el('ol');for(const memo of data.kitchenNotes)notes.append(el('li',memo));box.append(notes)}else appendWords(box,data.note);
 box.append(tastingView(data.tasting,language));return box;
}
