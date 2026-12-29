import {base,clock,pad,minutes,dateKey,offset,plan,daily,focus,seconds,badges,calendarPlan} from './schedule.js'
import {icon as i} from './glyphs.js'
import {mountPractice} from './practice.js'
import {shareCalendar} from './calendar.js'
import {suggestWalk} from './walktime.js'

const $ = s=>document.querySelector(s)
const esc = s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const key='ritm.v1'
const root='https://training.everybodyloves.ru/day/'
const dataDefault=()=>({days:{},notes:[],off:[],times:{},wake:'08:00',quiet:0,walk:null})
let S=dataDefault(), saveError=false
try { S={...S,...JSON.parse(localStorage.getItem(key))} } catch { saveError=true }
let today=dateKey(), view='home', filter='all', cleanup, messageTimer, bannerTimer, lastMinute='', modal=''
const dialog=$('#dialog'), sheet=$('#sheet'), main=$('#main')
const labels={home:'Сегодня',practice:'Практики',notes:'Заметки',progress:'Прогресс',prefs:'Расписание'}
const kinds={
  water:['Вода','glass-water','Несколько глотков'],food:['Еда','utensils','Идея для меню'],
  move:['Разминка','person-standing','1 мин'],breathe:['Дыхание','wind','Вдох 4 с · выдох 4 с'],
  walk:['Прогулка','footprints','20 мин'],meditate:['Медитация','flower-2','2 мин'],
  sleep:['Сон','moon-star','Будильник'],note:['Заметка','notebook-pen','Напоминание']
}
const quick=['breathe','move','meditate','walk']
const dateString=(day,opts={weekday:'long',day:'numeric',month:'long'})=>new Date(day+'T12:00').toLocaleDateString('ru-RU',opts)
const cap=s=>s[0].toUpperCase()+s.slice(1)
const shortDate=day=>dateString(day,{day:'numeric',month:'short'})
const dur=s=>s<60?s+' с':Math.floor(s/60)+' мин'+(s%60?' '+s%60+' с':'')
const stopwatch=s=>[...s>=3600?[Math.floor(s/3600)]:[],Math.floor(s/60)%60,s%60].map(pad).join(':')
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)
const record=(d=today)=>S.days[d]??={done:{},skip:{},defer:{},ideas:{},sent:{}}
const list=(d=today)=>daily(S,d)
const item=id=>list().find(e=>e.id===id)
const note=id=>S.notes.find(n=>n.id===id)
const stats=()=>badges(S.days)
const symbol=(kind,size=22,custom='')=>`<span class="symbol ${kind}">${i(custom||kinds[kind][1],size)}</span>`
const control=(cmd,icon,text,extra='')=>`<button type="button" class="round ${extra}" data-do="${cmd}" aria-label="${esc(text)}" title="${esc(text)}">${i(icon)}</button>`
const btn=(cmd,txt,icon='',cls='primary')=>`<button type="button" class="btn ${cls}" data-do="${cmd}">${icon?i(icon,19):''}${esc(txt)}</button>`
const titleBar=(title,extra='')=>`<div class="titlebar"><h2>${esc(title)}</h2>${extra}</div>`
const topo=title=>`<div class="topo"><h2>${esc(title)}</h2>${control('close','x','Закрыть')}</div>`
const fieldTime=(name,value,label)=>`<input type="time" required pattern="([01][0-9]|2[0-3]):[0-5][0-9]" placeholder="чч:мм" aria-label="${esc(label)}" name="${name}" value="${value}">`
const close=()=>{cleanup?.();cleanup=null;dialog.close();sheet.innerHTML='';modal='';document.body.classList.remove('locked')}
function open(html,title='Подробности',type='sheet') {
  cleanup?.(); cleanup=null; modal=type
  dialog.setAttribute('aria-label',title)
  sheet.innerHTML=type==='practice'?html:`<div class="inside">${html}</div>`
  if(!dialog.open) dialog.showModal()
  document.body.classList.add('locked')
  dialog.scrollTop=0
}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
dialog.addEventListener('click',e=>{if(e.target===dialog&&modal==='sheet')close()})
function toast(txt,icon='check',delay=3300) {
  clearTimeout(messageTimer)
  $('#toast').className=''
  const el=dialog.open?($('#intoast')||document.createElement('div')):$('#toast')
  if(dialog.open){el.id='intoast';sheet.append(el)}
  el.innerHTML=`${i(icon,20)}<span>${esc(txt)}</span>`
  el.className='on'
  messageTimer=setTimeout(()=>{el.className=''},delay)
}
function save(){
  try {localStorage.setItem(key,JSON.stringify(S));saveError=false}
  catch {saveError=true}
}
function persist(){save();render()}
function go(page) {
  close();view=page;render();window.scrollTo(0,0)
}
function header(){
  const tabs=[['home','sun'],['practice','flower-2'],['notes','notebook-pen'],['progress','chart-no-axes-column']]
  $('#head').innerHTML=`<div class="bar">
    <button class="logo" data-do="go:home" aria-label="Ритм, сегодня">
      <svg width="40" height="38" viewBox="0 0 42 38" fill="none" aria-hidden="true">
        <circle cx="23" cy="12" r="8" fill="#ffb135"/>
        <path d="M3 23C9 23 10 14 17 15S25 27 38 14M5 31C14 31 12 23 20 25S30 31 37 23" stroke="currentColor" stroke-width="4.3" stroke-linecap="round"/>
      </svg>Ритм
    </button>
    <nav aria-label="Разделы">${tabs.map(([v,icon])=>`<button data-do="go:${v}" ${view===v?'aria-current="page"':''}>${i(icon)}${labels[v]}</button>`).join('')}</nav>
    <div class="tools">${control('alerts',S.quiet>Date.now()?'bell-off':'bell','Напоминания')+control('go:prefs','settings','Расписание и настройки',view==='prefs'?'selected':'')}</div>
  </div>`
}
function hero(events){
  const hour=new Date().getHours(), night=hour<6||hour>=19
  const greeting=hour<6?'Доброй ночи':hour<12?'Доброе утро':hour<18?'Добрый день':'Добрый вечер'
  const done=events.filter(e=>e.done).length,total=events.filter(e=>!e.skipped).length
  return `<section class="hero ${night?'night':''}">
    <div class="hero-inner">
      <div class="date">${cap(dateString(today))}</div>
      <h1>${greeting}!</h1>
      <button class="meter" data-do="go:progress" aria-label="Прогресс за день">
      <span>${total?`<b>${done} из ${total}</b> выполнено`:'Сегодня без плана'}</span>
      <span class="rail" style="--pct:${total?100*done/total:0}%"><span></span></span>
      </button>
    </div>
  </section>`
}
function callTo(e){
  return ({sleep:'Будильник',food:'Готово',water:'Выпил',walk:'Начать',note:'Готово'})[e.kind]||'Начать'
}
function label(e){
  return e.kind==='sleep'?'Время сна':e.kind==='move'?'Разминка':esc(e.title)
}
function nextCard(e,events) {
  if(S.walk)return activeWalk()
  if(!e){
    const finished=events.length&&events.every(e=>e.done||e.skipped)
    return `<section class="panel focus empty">${symbol('sleep',28)}<div><h2>${finished?'План на день закрыт':'На сегодня всё'}</h2><p>${finished?'Теперь можно отдохнуть.':'Ничего догонять не нужно. Если хочется, выбери короткую практику.'}</p></div></section>`
  }
  const now=e.time<=clock(),txt=e.kind==='sleep'?`Поставь будильник на ${S.wake} в «Часах», приглуши свет и отложи телефон.`:e.kind==='food'?'Можно попробовать '+e.body[0].toLowerCase()+e.body.slice(1):e.kind==='note'?'Напоминание из заметок':e.body
  return `<section class="panel focus">
    <div class="row spread"><span class="eyebrow">${i(now?'bell-ring':'clock-3',17)} ${now?'Сейчас':'Дальше'} <span>·</span> ${e.time}</span>${control('detail:'+e.id,'ellipsis','Действия с напоминанием','plain')}</div>
    <div class="intro">${symbol(e.kind,29)}<div><h2>${label(e)}</h2><p>${esc(txt)}</p></div></div>
    <div class="row buttons">${btn('start:'+e.id,callTo(e),e.kind==='sleep'?'alarm-clock':quick.includes(e.kind)?'play':'check')}${btn('defer:'+e.id,now?'+15 мин':'Позже','clock-3','soft')}</div>
  </section>`
}
function quickButtons(){
  return `<section class="quick">${titleBar('Быстрый старт')}
  <div class="tiles">${quick.map(k=>`<button data-do="quick:${k}" class="tile ${k}">${symbol(k,26)}<span>${kinds[k][0]}</span></button>`).join('')}</div></section>`
}
function eventRow(e,spot,readonly=false) {
  const hint=e.done?('Выполнено'+(e.done.seconds?' · '+dur(e.done.seconds):'')):e.skipped?'Пропущено':e.kind==='food'?esc(e.body):e.kind==='sleep'?'Будильник на '+S.wake:e.kind==='walk'&&record().forecast?esc(record().forecast.reason):kinds[e.kind][2]
  return `<div class="entry ${e.done?'done':e.skipped?'skipped':spot?'spot':''}">
   <button class="entrybody" data-do="detail:${e.id}" ${readonly?'disabled':''}>
    <time>${e.time}</time>${symbol(e.kind,20)}
    <span class="entrytext"><b>${label(e)}</b><small>${hint}</small></span>
   </button>
   ${readonly?'':`<button aria-label="${e.done?'Отменить':e.skipped?'Вернуть':'Отметить'} · ${esc(e.title)} ${e.time}" class="check" data-do="tick:${e.id}"><span>${e.done?i('check',16):e.skipped?i('undo-2',15):''}</span></button>`}
   </div>`
}
function planPanel(events,spot){
  const show=filter==='all'?events:events.filter(e=>!e.done&&!e.skipped&&(e.time>=clock()||e===spot))
  return `<section class="panel plan">
    ${titleBar('План на день',control('go:prefs','sliders-horizontal','Изменить план','plain'))}
    <div class="segments">${[['all','Весь день'],['next','Впереди']].map(([key,title])=>`<button data-do="filter:${key}" aria-pressed="${key===filter}">${title}</button>`).join('')}</div>
    <div class="entries">${show.map(e=>eventRow(e,e===spot)).join('')||`<p class="none">${events.length?'Впереди свободное время.':'Добавь дела в расписание.'}</p>`}</div>
  </section>`
}
function home(){
  const events=list(), spot=focus(events,clock())
  return `<div class="dashboard"><div class="left">${hero(events)}${nextCard(spot,events)}${quickButtons()}
    <button class="connect" data-do="alerts">${i('bell',20)}${S.quiet>Date.now()?'Напоминания на паузе':'Напоминания на iPhone'}${i('chevron-right',17)}</button>
    </div>${planPanel(events,spot)}</div>`
}
function render(){
  document.title='Ритм · '+labels[view]
  header()
  main.innerHTML=(saveError?'<p role="alert">Не удалось сохранить данные. Проверь свободное место и разрешения браузера.</p>':'')+({home,practice:practicePage,notes:notesPage,progress:progressPage,prefs:settings})[view]()
  updateTimer()
}

function complete(e,sec=0,day=today){
  const r=record(day)
  if(r.done[e.id])return
  const prior=stats()
  delete r.skip[e.id]
  if(e.kind==='note'&&note(e.id))note(e.id).done=true
  r.done[e.id]={kind:e.kind,at:Date.now(),seconds:sec,title:e.title}
  const trophy=stats().find((b,k)=>b.earned&&!prior[k].earned)
  close();hideBanner();persist()
  toast(trophy?'Новое достижение · '+trophy.title:(sec?dur(sec)+' · ':'')+'Готово, отмечено',trophy?'trophy':'check',3800)
}
function tick(e){
  const r=record()
  if(e.done||e.skipped) {
    delete r.done[e.id];delete r.skip[e.id]
    if(e.kind==='note'&&note(e.id))note(e.id).done=false
    close();persist();toast('Вернул в план','undo-2')
  }else if(e.kind==='sleep') sleepView(e)
  else if(quick.includes(e.kind)) start(e)
  else complete(e)
}
function skip(e){
  record().skip[e.id]=true
  close();hideBanner();persist();toast('Пропустили на сегодня','leaf')
}
function defer(e,time){
  if(e.kind==='note'){
    const n=note(e.id)
    if(n){n.time=time;n.date=today}
  }else record().defer[e.id]=time
  if(e.kind==='walk'&&record().forecast?.time!==time)delete record().forecast
  delete record().sent[e.id]
  close();hideBanner();persist();toast('В приложении напомню в '+time,'clock-3')
}
function later(e){
  const now=new Date(),date=new Date(Math.max(+now,+new Date(today+'T'+e.time))+900000)
  if(dateKey(date)!==today)return detail(e,'Сегодня осталось меньше 15 минут. Выбери время вручную.')
  defer(e,clock(date))
}
function detail(e,msg=''){
  if(!e)return
  const active=!e.done&&!e.skipped, food=e.kind==='food', walking=e.kind==='walk'
  const noteText=e.kind==='note'
  const text=walking&&record().forecast?record().forecast.reason:e.body
  const showActions=active?`
    ${food?btn('idea:'+e.id,'Другая идея','refresh-cw','soft full'):''}
    ${btn('start:'+e.id,callTo(e),quick.includes(e.kind)?'play':'check','primary full')}
    <div class="row buttons">${btn('defer:'+e.id,'+15 минут','clock-3','soft')+btn('skip:'+e.id,'Пропустить','','soft')}</div>
    <form id="reschedule" data-id="${e.id}" class="line"><label>Сегодня в</label>${fieldTime('time',e.time,'Новое время')}<button class="text">Перенести</button></form>
    <p class="fine">Переносы и пропуски действуют только в приложении.</p>`:btn('tick:'+e.id,e.done?'Отменить отметку':'Вернуть в план','undo-2','soft full')
  open(`${topo(kinds[e.kind][0]+' · '+e.time)}
    <div class="intro">${symbol(e.kind,29)}<div>${noteText?'':`<h2>${label(e)}</h2>`}<p class="pre">${esc(text)}</p></div></div>
    ${msg?`<p>${esc(msg)}</p>`:''}
    ${noteText?btn('edit:'+e.id,'Открыть заметку','pencil','soft full'):''}
    ${walking?weatherBlock(e):''}${showActions}${helpFor(e.kind)}`,e.title)
}
function start(e) {
  if(!e)return
  if(e.done||e.skipped)return detail(e)
  if(e.kind==='walk') return walkView(e)
  if(e.kind==='sleep') return sleepView(e)
  if(!quick.includes(e.kind))return complete(e)
  const day=today
  open('',kinds[e.kind][0],'practice')
  cleanup=mountPractice(sheet,{kind:e.kind,day,onDone:(n,mode)=>{
    const position={seat:'сидя',stand:'стоя',mat:'на коврике'}[mode]
    complete(position?{...e,title:'Разминка '+position}:e,n,day)
  },onClose:close})
}
function relaxation(){
  open('','Звуки природы','practice')
  cleanup=mountPractice(sheet,{kind:'relax',day:today,onClose:close})
}
const advice={
  walk:['Как гулять','Начни с нескольких минут в удобном темпе. Если хочется, прибавь шаг так, чтобы можно было говорить целыми фразами. Перед возвращением немного замедлись.','Если закружилась голова, появилась боль в груди или стало тяжело дышать, остановись и обратись за медицинской помощью.','https://www.nhs.uk/live-well/exercise/walking-for-health/','Ходьба · NHS'],
  sleep:['Как подготовиться ко сну','Поставь будильник на привычное время подъёма. Приглуши свет и отложи телефон. Попробуй почитать пару страниц книги или немного посидеть в тишине.','По возможности сделай спальню тёмной, тихой и прохладной.','https://www.nhlbi.nih.gov/health/sleep-deprivation/healthy-sleep-habits','Режим сна · NIH'],
  water:['Как пить воду','Держи воду под рукой и пей регулярно в течение дня. Можно начать с нескольких глотков во время паузы. Учитывай жажду, жару и активность.','Если врач ограничил количество жидкости, придерживайся его рекомендаций.','https://www.nhs.uk/live-well/eat-well/water-drinks-nutrition/','Вода и напитки · NHS'],
  food:['Как собрать тарелку','Выбери овощи или фрукты, добавь источник белка, например яйцо, рыбу или фасоль. Для сытости подойдут картофель или крупа.','Идеи можно менять по вкусу. Учитывай аллергию и ограничения. Баланс складывается за весь день.','https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eating-a-balanced-diet/','Сбалансированное питание · NHS']
}
function helpFor(kind){
  if(!advice[kind])return ''
  const [title,first,second,href,name]=advice[kind]
  return `<details class="advice"><summary>${i('book-open',19)}${title}${i('chevron-down',18)}</summary><p>${first}</p><p>${second}</p><a class="fine" target="_blank" rel="noreferrer" href="${href}">${name}</a></details>`
}
function quickStart(kind){
  const e=list().filter(e=>e.kind===kind&&!e.done&&!e.skipped).sort((a,b)=>Math.abs(minutes(a.time)-minutes(clock()))-Math.abs(minutes(b.time)-minutes(clock())))[0]
  start(e||{id:'extra-'+uid(),kind,title:kinds[kind][0],time:clock()})
}
function sleepView(e){
  open(`${topo('Время сна')}
  <div class="centered">${symbol('sleep',39)}<div class="bigtime">${S.wake}</div><h3>Подъём завтра</h3></div>
  <p>Открой «Часы» на iPhone и поставь будильник на ${S.wake}. Можно сказать Siri «Разбуди меня в ${S.wake}».</p>
  <p class="fine">«Ритм» напоминает о будильнике. Сигнал ставишь ты в «Часах».</p>
  ${helpFor('sleep')}
  <form id="wakeup" class="line"><label>Мой подъём</label>${fieldTime('wake',S.wake,'Мой подъём')}<button class="text">Сохранить</button></form>
  ${btn('done:'+e.id,'Будильник поставлен','check','primary full')}
  ${btn('defer:'+e.id,'Ещё 15 минут','clock-3','soft full')}`,'Время сна')
}
function practicePage(){
  const hints={breathe:'Вдох 4 секунды, выдох 4 секунды. Без задержек.',move:'Сидя, стоя или на коврике. Три движения с показом техники.',meditate:'Новая тема каждый день и подсказки по ходу практики.',walk:'Подбор времени по погоде и таймер прогулки.'}
  return `<div class="subpage"><div class="pagehead"><h1>Практики</h1></div>
    ${S.walk?activeWalk():''}
    <button class="listen" data-do="relax">${symbol('walk',24,'headphones')}<span><b>Звуки природы</b><small>Дождь, море и лес · 5–20 мин</small></span>${i('play',23)}</button>
    <div class="grid2">${quick.map(k=>`<button class="panel practice-card ${k}" data-do="quick:${k}">${symbol(k,32)}
    <h2>${kinds[k][0]}</h2><p>${hints[k]}</p><b>${i('play',18)} ${k==='walk'?'Таймер':k==='meditate'?'1–3 мин':k==='breathe'?'32 с – 2 мин':'30 с – 2 мин'}</b></button>`).join('')}</div>
    </div>`
}
function activeWalk(){
  return `<section class="panel focus"><div class="intro">${symbol('walk',29)}
    <div><h2 class="elapsed"></h2><p>${S.walk.start?'Прогулка идёт':'Прогулка на паузе'}</p></div></div>
    ${btn('walk','Открыть таймер','timer','primary full')}</section>`
}
function updateTimer(){
  if(!S.walk)return
  const s=seconds(S.walk)
  document.querySelectorAll('.elapsed').forEach(el=>el.textContent=stopwatch(s))
  const bar=$('#walkprogress')
  if(bar)bar.value=s
  const completeBtn=$('[data-do="walkfinish"]')
  if(completeBtn)completeBtn.disabled=!s
}
function weatherBlock(e) {
  if(e.id!=='walk'||e.done||e.skipped)return ''
  return `<div class="weather">
    <button class="text" data-do="weather">${i('cloud-sun',21)} Подобрать время по погоде</button>
    <p class="fine">С разрешения на геолокацию учту дневной свет и твой план. <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> получит координаты с точностью до 0,1° и IP. «Ритм» не хранит координаты.</p>
    <div id="forecast" role="status"></div>
  </div>`
}
async function weather(){
  const el=$('#forecast'), day=today
  if(!el)return
  const button=$('[data-do="weather"]')
  button.disabled=true;el.textContent='Подбираю 20 минут засветло…'
  try{
    const {coords}=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{timeout:10000,maximumAge:600000}))
    const result=await suggestWalk({lat:coords.latitude,lon:coords.longitude,day,now:clock(),otherTimes:list().filter(x=>x.kind!=='walk'&&!x.skipped&&!x.done).map(x=>x.time)})
    if(!el.isConnected||day!==today)return
    if(!result){el.textContent='Сегодня не получилось подобрать 20 минут для прогулки. Можно выбрать время вручную.';return}
    el.innerHTML=`<p><b>${result.time}</b> · ${esc(result.reason)}</p>${result.weather?'<a class="fine" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Прогноз Open-Meteo</a>':''}
    <button class="btn primary full">Напомнить в ${result.time} в приложении</button>`
    el.querySelector('button').onclick=()=>{
      if(day!==today||result.time<=clock())return toast('Время уже прошло, обнови прогноз','clock-3')
      record().forecast=result;defer(item('walk'),result.time)
    }
  }catch{el.textContent='Геолокация недоступна. Можно оставить время из плана или выбрать его вручную.'}
  finally{button.disabled=false}
}
function walkView(e=item('walk')){
  const w=S.walk
  open(`${topo('Прогулка')}
  <div class="centered">${symbol('walk',38)}<div class="bigtime elapsed">00:00</div>
  <progress id="walkprogress" max="1200" value="0" aria-label="Цель 20 минут"></progress>
  <p>${w?(w.start?'Время идёт, даже когда экран заблокирован.':'Таймер на паузе.'):'Ориентир — 20 минут. Можно закончить раньше.'}</p></div>
  ${w?`<div class="row buttons">${btn('walktoggle',w.start?'Пауза':'Продолжить',w.start?'pause':'play','soft')}${btn('walkfinish','Завершить','check')}</div>
    ${btn('walkdiscard','Сбросить таймер','','link full')}`:`${btn('walkstart:'+e.id,'Начать прогулку','play','primary full')}
    ${e.id==='walk'?`<p>Сегодня в ${e.time}. ${esc(record().forecast?.reason||'Можно изменить время в плане.')}</p>`:''}
    ${weatherBlock(e)}`}${helpFor('walk')}`,'Прогулка')
  updateTimer()
}
function toggleWalk(){
  const w=S.walk
  if(w.start){w.elapsed+=Math.max(0,Date.now()-w.start);w.start=null}
  else w.start=Date.now()
  persist();walkView()
}
function finishWalk(){
  const w=S.walk
  if(!w||!seconds(w))return
  S.walk=null
  complete({id:w.id,kind:'walk',title:'Прогулка'},seconds(w),w.day)
}
function notesPage(){
  const ordered=[...S.notes].sort((a,b)=>Number(a.done)-Number(b.done)||((a.date||'z')+a.time).localeCompare((b.date||'z')+b.time)||b.created-a.created)
  return `<div class="subpage"><div class="pagehead"><h1>Заметки</h1>${btn('new','Создать','plus')}</div>
    ${ordered.length?`<div class="grid2">${ordered.map(n=>`<article class="panel note-card ${n.done?'done':''}">
      <button class="note-open" data-do="edit:${n.id}"><span class="pre">${esc(n.text)}</span>
      <small>${i(n.done?'circle-check':n.date?'bell':'notebook-pen',17)}
      ${n.done?'Выполнено':n.date?(n.date===today?'Сегодня':shortDate(n.date))+' · '+n.time:'Без напоминания'}</small></button>
      <div class="row">${btn('notecheck:'+n.id,n.done?'Вернуть':'Готово',n.done?'undo-2':'check','soft')}${n.date&&!n.done?control('export:'+n.id,'calendar-plus','Добавить в календарь','plain'):''}${control('edit:'+n.id,'pencil','Изменить','plain')}</div>
    </article>`).join('')}</div>`:`<section class="panel blank centered">${symbol('note',38)}<h2>Что хочется запомнить?</h2><p>Запиши мысль или добавь дело на конкретное время. Оно появится в плане на нужный день.</p>${btn('new','Новая заметка','plus','soft')}</section>`}
    <p class="fine">Заметки хранятся на этом устройстве. Для сигнала при закрытом приложении отдельно добавь заметку в календарь.</p>
  </div>`
}
function editNote(n){
  const d=new Date(Date.now()+3600000)
  open(`${topo(n?'Заметка':'Новая заметка')}
  <form id="noteform" data-id="${n?.id||''}">
    <textarea name="text" aria-label="Текст заметки" required rows="5" maxlength="1600" placeholder="Например, забрать посылку…">${esc(n?.text)}</textarea>
    <label class="line">${i('bell',20)} Напомнить<input type="checkbox" class="switch" name="remind" ${n?.date?'checked':''}></label>
    <div id="note-time" ${n?.date?'':'hidden'}>
      <div class="row timepair"><input type="date" name="date" aria-label="Дата" value="${n?.date||dateKey(d)}">${fieldTime('time',n?.time||clock(d),'Время напоминания')}</div>
      <p class="fine">Подсказка появится в открытом «Ритме». После сохранения предложу добавить сигнал в календарь iPhone.</p>
    </div>
    <button type="submit" class="btn primary full">Сохранить</button>
    ${n?btn('delete:'+n.id,'Удалить заметку','trash-2','link danger full'):''}
  </form>`,'Заметка','form')
  const form=$('#noteform')
  form.elements.remind.onchange=()=>{$('#note-time').hidden=!form.elements.remind.checked}
}
function clearNoteRecord(n){
  if(!n?.date||!S.days[n.date])return
  const r=record(n.date)
  for(const field of ['done','sent','skip','defer'])delete r[field][n.id]
}
function saveNote(form){
  const f=new FormData(form),n=note(form.dataset.id),alarm=f.has('remind')
  const text=f.get('text').trim(),date=alarm?f.get('date'):'',time=alarm?f.get('time'):''
  if(!text)return toast('Добавь текст заметки','pencil')
  const same=n&&n.date===date&&n.time===time
  const timestamp=+new Date(date+'T'+time)
  if(alarm&&(!date||!time||!Number.isFinite(timestamp)||(!same&&timestamp<=Date.now())))return toast('Выбери дату и время в будущем','clock-3')
  if(!same)clearNoteRecord(n)
  const next={text,date,time,id:n?.id||'n-'+uid(),created:n?.created||Date.now(),done:same?!!n.done:false}
  if(n)Object.assign(n,next);else S.notes.push(next)
  close();persist()
  if(alarm&&!next.done)open(`${topo('Заметка сохранена')}<p>${cap(dateString(date))} в ${time} напомню в открытом приложении.</p>
    <p>Для сигнала при закрытом «Ритме» добавь файл события в календарь iPhone. Он содержит текст заметки.</p>
    <p class="fine">Изменения и удаление заметок в календарь не передаются. Старое событие удали вручную.</p>
    ${btn('export:'+next.id,'В календарь','calendar-plus','primary full')+btn('close','Готово','','soft full')}`)
  else toast('Заметка сохранена')
}
function noteCheck(n){
  n.done=!n.done
  clearNoteRecord(n)
  if(n.done&&n.date)record(n.date).done[n.id]={kind:'note',at:Date.now(),seconds:0}
  persist();toast(n.done?'Заметка выполнена':'Вернул заметку')
}

function progressPage(){
  const week=Array.from({length:7},(_,k)=>offset(today,k-6))
  const values=week.map(day=>Object.values(S.days[day]?.done||{}))
  const sessions=values.flat()
  const sum=kind=>sessions.filter(e=>kind.includes(e.kind)).reduce((n,e)=>n+e.seconds,0)
  const max=Math.max(5,...values.map(v=>v.length))
  const ts=stats()
  return `<div class="subpage">
    <div class="pagehead"><h1>Прогресс</h1><span>${shortDate(week[0])} — ${shortDate(today)}</span></div>
    <div class="panel week"><h2>За семь дней</h2>
      <div class="numbers"><div><b>${sessions.length}</b>дел</div><div><b>${dur(sum(['walk']))}</b>прогулки</div><div><b>${dur(sum(['move','breathe','meditate']))}</b>практики</div></div>
      <div class="chart">${week.map((d,k)=>`<button data-do="day:${d}" aria-label="${shortDate(d)} · ${values[k].length}"><small>${values[k].length}</small><span><em style="height:${100*values[k].length/max}%"></em></span>${dateString(d,{weekday:'short'})}</button>`).join('')}</div>
    </div>
    ${titleBar('Достижения',`<b>${ts.filter(b=>b.earned).length} из ${ts.length}</b>`)}
    <div class="awards">${ts.map(b=>`<article class="panel award ${b.earned?'earned':''}">
      ${symbol(b.kind,28,b.icon)}<h3>${b.title}</h3><p>${b.desc}</p>
      <span>${b.earned?i('circle-check',17)+' Получено':b.value+' из '+b.max}</span></article>`).join('')}</div>
    </div>`
}
function showDay(day) {
  const values=Object.values(S.days[day]?.done||{}).sort((a,b)=>a.at-b.at)
  open(`${topo(cap(dateString(day)))}${values.map(e=>`<div class="line">${symbol(e.kind)}<b>${esc(e.title||kinds[e.kind][0])}</b><small>${e.seconds?dur(e.seconds):''}</small>${i('check',18)}</div>`).join('')||'<p>На этот день отметок нет.</p>'}`)
}
function settings(){
  const sorted=base.slice().sort((a,b)=>(S.times[a.id]||a.time).localeCompare(S.times[b.id]||b.time))
  return `<div class="subpage prefs"><div class="pagehead">${control('go:home','chevron-left','Сегодня')}<h1>Расписание</h1></div>
    <section class="panel">
    <button class="line full" data-do="alerts">${i('bell')}<b>Напоминания на iPhone</b>${i('chevron-right',18)}</button>
    <div class="line">${symbol('sleep',20,'alarm-clock')}<b>Подъём</b>${fieldTime('wake',S.wake,'Мой подъём')}</div>
    <p class="fine">Вечером напомню поставить будильник вручную. Время везде местное.</p></section>
    ${titleBar('Каждый день',btn('resetplan','Сбросить','','link'))}
    <section class="panel"><div class="edits">${sorted.map(e=>`<div class="editline">
      ${symbol(e.kind,20)}<b>${label(e)}</b>
      ${fieldTime(e.id,S.times[e.id]||e.time,e.title)}
      <input type="checkbox" class="switch" aria-label="Включить · ${esc(e.title)} ${e.time}" name="${e.id}" ${S.off.includes(e.id)?'':'checked'}>
    </div>`).join('')}</div>
    <p class="fine">Изменения сохраняются сразу на этом устройстве. После изменений обнови события в календаре отдельно.</p>
    ${btn('alerts','Настроить уведомления','bell','soft full')}</section>
    <section class="panel info"><h2>О приложении</h2>
    <p>В Safari нажми «Поделиться», затем «На экран Домой». Начни пользоваться «Ритмом» с новой иконки. Данные в браузере и установленном приложении могут различаться.</p>
    <p>План, заметки и прогресс хранятся на устройстве. Очистка данных сайта удалит их. Онлайн нужен для первой загрузки, прогноза и подписки на календарь.</p>
    <p>Еда и время занятий — просто идеи. Учитывай свои ограничения. Дыши без усилия и остановись, если некомфортно.</p>
    <div class="links"><a href="https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eating-a-balanced-diet/" target="_blank" rel="noreferrer">Питание · NHS</a><a href="https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/" target="_blank" rel="noreferrer">Дыхание · NHS</a><a href="https://www.nhs.uk/mental-health/self-help/tips-and-support/mindfulness/" target="_blank" rel="noreferrer">Практики внимания · NHS</a></div>
    <div class="links"><a target="_blank" rel="noreferrer" href="https://www.ouh.nhs.uk/media/i1jharcr/85296exercises.pdf">Разминка сидя · NHS</a><a target="_blank" rel="noreferrer" href="https://roh.nhs.uk/services-information/therapy/otago-strength-and-balance-exercises">Стоя с опорой · NHS</a><a target="_blank" rel="noreferrer" href="https://www.nhs.uk/live-well/exercise/strength-exercises/">Приседания · NHS</a><a target="_blank" rel="noreferrer" href="https://www.uhsussex.nhs.uk/resources/bed-exercises/">Лёжа · NHS</a></div>
    <a class="btn soft full" href="/" target="_blank" rel="noopener">${i('dumbbell',20)} Тренировки</a></section></div>`
}
function changePlan(input){
  const id=input.name
  if(!input.value||!input.validity.valid){
    input.value=id==='wake'?S.wake:(S.times[id]||base.find(e=>e.id===id).time)
    return toast('Введи время в формате чч:мм','clock-3')
  }
  if(id==='wake')S.wake=input.value
  else{
    if(input.getAttribute('type')==='time')S.times[id]=input.value
    else S.off=input.checked?S.off.filter(x=>x!==id):[...new Set([...S.off,id])]
    delete record().defer[id];delete record().sent[id]
    if(id==='walk')delete record().forecast
  }
  save();toast('Расписание сохранено')
}
const feedURL=()=>root+(S.fullFeed?'reminders.ics':'gentle.ics')
function alerts(){
  const url=feedURL(),muted=S.quiet>Date.now()
  const changed=plan(S).some(e=>e.time!==base.find(b=>b.id===e.id).time)||S.off.length||S.wake!=='08:00'
  open(`${topo('Напоминания')}
    <h3>Когда «Ритм» открыт</h3>
    <p>${muted?'Пауза до '+clock(new Date(S.quiet))+'.':'Покажу тихую подсказку в нужную минуту. Можно отложить или пропустить.'}</p>
    ${btn('mute',muted?'Снять паузу':'Пауза на час',muted?'bell':'bell-off','soft full')}
    <hr><h3>Когда приложение закрыто</h3>
    <p>Выбери один план для «Календаря» iPhone.</p>
    <div class="segments"><button data-do="feed:gentle" aria-pressed="${!S.fullFeed}">8 сигналов</button><button data-do="feed:full" aria-pressed="${!!S.fullFeed}">12 сигналов</button></div>
    <p>${S.fullFeed?'С 08:15 до 23:00. Отдельные паузы на воду и две разминки.':'С 09:00 до 23:00. Вода вместе с разминкой и дыханием.'} Вечером напомню про будильник на 08:00.</p>
    <p class="fine">${changed?'<b>У тебя свой график. Для него выбери файл ниже.</b> ':''}Подписка не учитывает личные изменения, заметки, отметки и паузы.</p>
    <a class="btn primary full" href="${url.replace('https:','webcal:')}">${i('calendar-plus',19)} Подписаться в календаре</a>
    ${btn('copy','Скопировать адрес подписки','copy','link full')}
    <p class="fine">Проверь «Календарь» → «Календари» → ⓘ рядом с «Ритм» → «Напоминания», а также разреши уведомления календаря в настройках iPhone.</p>
    <hr><h3>Свой график</h3>
    <p>Импортируй файл в отдельный календарь вместо подписки. В нём только ежедневные дела в твоё время. Для заметки нажми значок календаря рядом с ней.</p>
    ${btn('export:plan','Сохранить график .ics','download','soft full')}
    <p class="fine">Если в меню нет импорта, можно открыть вложение .ics в «Почте». После изменений удали прежние события перед повторным импортом.</p>
    ${btn('go:prefs','Изменить расписание','sliders-horizontal','link full')}`,'Напоминания')
}
async function exportFile(id){
  const n=note(id)
  const events=n?[{...n,title:n.text.split('\n')[0].slice(0,100),body:n.text,url:root+'#notes'}]:calendarPlan(plan(S),S.wake)
  if(!events.length)return toast('Сначала включи дела в расписании','calendar-days')
  try {
    const result=await shareCalendar(events)
    if(result!=='cancelled')toast('Добавь файл .ics в календарь для сигнала','calendar-plus')
  }catch{toast('Не получилось сохранить файл календаря','calendar-days')}
}
function confirmAction(title,text,yes,run){
  open(`${topo(title)}<p>${esc(text)}</p><button class="btn primary full" id="confirm">${esc(yes)}</button>${btn('close','Отмена','','soft full')}`)
  $('#confirm').onclick=()=>{close();run()}
}
function hideBanner(){clearTimeout(bannerTimer);$('#reminder').innerHTML=''}
function remind(e){
  hideBanner()
  $('#reminder').innerHTML=`<div class="banner">${control('dismiss','x','Закрыть','plain')}
    <button class="row" data-do="detail:${e.id}">${symbol(e.kind)}<span><b>${e.time} · ${label(e)}</b>${e.kind!=='note'?`<small>${esc(e.body)}</small>`:''}</span></button>
    <div class="row buttons">${btn('start:'+e.id,callTo(e))}${btn('defer:'+e.id,'+15 мин','','soft')}</div>
  </div>`
  bannerTimer=setTimeout(hideBanner,35000)
}
function pulse(){
  const day=dateKey(), t=clock()
  if(today!==day){
    today=day;hideBanner();lastMinute=''
    if(!['form','practice'].includes(modal))close()
    render()
  }
  updateTimer()
  if(document.hidden)return
  if(lastMinute!==t){
    if(lastMinute&&view==='home')render()
    lastMinute=t
  }
  if(dialog.open||S.quiet>Date.now()||S.walk||$('#reminder').firstChild)return
  // Give an interrupted session a few minutes to return, without a backlog.
  const due=list().filter(e=>!e.done&&!e.skipped && e.time<=t &&
    minutes(t)-minutes(e.time)<(e.kind==='note'?10:3) &&
    +new Date(day+'T'+e.time)>=S.quiet && record().sent[e.id]!==e.time).at(-1)
  if(due){record().sent[due.id]=due.time;save();remind(due)}
}
function act(cmd){
  const [action,id]=cmd.split(':'),e=id&&item(id),n=id&&note(id)
  if(action!=='dismiss')hideBanner()
  switch(action){
    case 'go': return go(id)
    case 'close': return close()
    case 'dismiss': return hideBanner()
    case 'alerts': return alerts()
    case 'filter': filter=id;return render()
    case 'quick': return quickStart(id)
    case 'relax':return relaxation()
    case 'start': return start(e)
    case 'tick': return e&&tick(e)
    case 'done': return e&&complete(e)
    case 'day': return showDay(id)
    case 'detail': return detail(e)
    case 'idea':record().ideas[id]=((record().ideas[id]||0)+1)%7;persist();return detail(item(id))
    case 'defer':return e&&later(e)
    case 'skip':return e&&skip(e)
    case 'weather':return weather()
    case 'walk':return walkView()
    case 'walkstart':
      S.walk={id,day:today,elapsed:0,start:Date.now()};persist();return walkView()
    case 'walktoggle':return toggleWalk()
    case 'walkfinish':return finishWalk()
    case 'walkdiscard':return confirmAction('Сбросить таймер?','Время этой прогулки не попадёт в прогресс.','Сбросить',()=>{S.walk=null;persist()})
    case 'new': return editNote()
    case 'edit':return editNote(n)
    case 'notecheck':return noteCheck(n)
    case 'delete':return confirmAction('Удалить заметку?','Текст и напоминание в приложении будут удалены.','Удалить',()=>{clearNoteRecord(n);S.notes=S.notes.filter(x=>x!==n);persist()})
    case 'export':return exportFile(id)
    case 'feed':S.fullFeed=id==='full';save();return alerts()
    case 'copy':return Promise.resolve().then(()=>navigator.clipboard.writeText(feedURL())).then(()=>toast('Адрес скопирован')).catch(()=>open(topo('Адрес подписки')+'<p class="pre">'+feedURL()+'</p>'))
    case 'mute':S.quiet=S.quiet>Date.now()?0:Date.now()+3600000;persist();return alerts()
    case 'resetplan':return confirmAction('Базовый план','Вернутся все 12 дел и стандартное время. Отметки и заметки сохранятся.','Вернуть план',()=>{S.times={};S.off=[];S.wake='08:00';record().defer={};delete record().forecast;persist()})
  }
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-do]')
  if(b&&!b.disabled)act(b.dataset.do)
})
document.addEventListener('change',ev=>{
  if(ev.target.closest('.prefs'))changePlan(ev.target)
})
document.addEventListener('submit',ev=>{
  ev.preventDefault()
  const f=ev.target
  if(f.id==='noteform')return saveNote(f)
  if(f.id==='wakeup'){S.wake=f.elements.wake.value;persist();sleepView(item('sleep'));return}
  if(f.id==='reschedule'){
    const t=f.elements.time.value
    if(t<=clock())return toast('Выбери время позже текущего','clock-3')
    if(f.dataset.id==='walk')delete record().forecast
    defer(item(f.dataset.id),t)
  }
})
function route(){
  const hash=location.hash.slice(1)
  if(hash)history.replaceState(null,'',location.pathname+location.search)
  if(hash==='notes')go('notes')
  else if(hash==='alerts')alerts()
  else if(item(hash))detail(item(hash))
}
window.addEventListener('hashchange',route)
document.addEventListener('visibilitychange',pulse)
window.addEventListener('pageshow',pulse)
window.addEventListener('storage',ev=>{
  if(ev.key===key&&ev.newValue){
    S=JSON.parse(ev.newValue)
    if(modal==='sheet')close()
    render()
  }
})
render();route();pulse()
setInterval(pulse,1000)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>toast('Офлайн-режим пока недоступен','cloud-moon'))
