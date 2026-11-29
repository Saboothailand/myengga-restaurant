(()=>{
if(location.hash==='#menu')location.replace('menu.html');
const hero=$('.hero'),slides=$$('.hero-slide'),dots=$$('.slide-dot');let slideIndex=0,timer=null,paused=reducedMotion.matches,focusPaused=false;
function scheduleSlide(){clearTimeout(timer);const stopped=paused||focusPaused||document.hidden;hero.classList.toggle('paused',stopped);if(!stopped)timer=setTimeout(()=>showSlide((slideIndex+1)%slides.length),7000)}
function showSlide(index){slideIndex=index;slides.forEach((s,i)=>{const active=i===index;s.classList.toggle('current',active);s.setAttribute('aria-hidden',String(!active));s.inert=!active});dots.forEach((d,i)=>{d.classList.toggle('active',i===index);d.setAttribute('aria-pressed',String(i===index))});scheduleSlide()}
dots.forEach((d,i)=>d.addEventListener('click',()=>showSlide(i)));function updatePause(){const b=$('.slide-pause');b.setAttribute('aria-pressed',String(paused));b.setAttribute('aria-label',t(paused?'배너 자동 재생 시작':'배너 자동 재생 일시정지'));b.textContent=paused?t('재생'):'Ⅱ';scheduleSlide()}
$('.slide-pause').addEventListener('click',()=>{paused=!paused;if(!paused)focusPaused=false;updatePause()});hero.addEventListener('focusin',()=>{focusPaused=true;scheduleSlide()});hero.addEventListener('focusout',e=>{if(!hero.contains(e.relatedTarget)){focusPaused=false;scheduleSlide()}});document.addEventListener('visibilitychange',scheduleSlide);reducedMotion.addEventListener('change',()=>{paused=reducedMotion.matches;updatePause()});updatePause();

document.addEventListener('languagechange',()=>{dots.forEach((d,i)=>d.setAttribute('aria-label',t(['첫 번째 배너 보기','두 번째 배너 보기','세 번째 배너 보기'][i])));updatePause()});})();
