function fmtDate(iso){
 const d=new Date(iso+"T12:00:00"); return d.toLocaleDateString("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric"});
}
function todayISO(){
 const d=new Date(),p=n=>String(n).padStart(2,"0");
 return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
}

function nextStrengthAfterC(){
 for(let k=1;k<=CYCLE.length;k++){const d=CYCLE[(state.cyclePos+k)%CYCLE.length];if(d!=="C")return d}
}
function startRecommended(){const n=nextDay();n==="C"?openC():openDay(n)}
function selectDay(day){
 const rec=nextDay();
 if(day===rec){openDay(day);return}
 if(rec==="C" && day===nextStrengthAfterC()){skipPrompt(day);return}
 jumpPrompt(day);
}
function selectC(){nextDay()==="C"?openC():jumpPrompt("C")}

function jumpPrompt(day){
 sheet.innerHTML=`<div class="handle"></div><h3>Перейти к ${day}?</h3><div class="sub">Сейчас приложение предлагает ${nextDay()}</div>
 <div class="notice">После ${day} цикл продолжится с этого места. Остальные черновики сохранятся.</div>
 <button class="btn primary full" onclick="jumpTo('${day}')">Перейти на ${day}</button>
 <button class="btn ghost full" style="margin-top:8px" onclick="closeModal()">Отмена</button>`;
 openModal();
}
function jumpTo(day){
 let idx=state.cyclePos;
 for(let k=0;k<CYCLE.length;k++){let j=(state.cyclePos+k)%CYCLE.length;if(CYCLE[j]===day){idx=j;break}}
 state.cyclePos=idx; save(); closeModal(); day==="C"?openC():openDay(day);
}

function showPlanInfo(){
 sheet.innerHTML=`<div class="handle"></div><h3>Порядок тренировок</h3><div class="sub">A1 → C → B1 → C → A2 → C → B2 → C</div>
 <div class="detailRows">${CYCLE.map((x,i)=>`<div class="detailRow"><b>${i+1}. ${x}</b><small>${x==="C"?"кардио + ноги + плечевое здоровье":defs[x].sub}</small></div>`).join("")}</div>
 <div class="notice">C можно пропустить. Тогда просто выбираешь следующий силовой день, приложение помечает C как пропущенный и после силовой снова предлагает C.</div>`;
 openModal();
}

function skipPrompt(day){
  sheet.innerHTML=`<div class="handle"></div><h3>Перейти к ${day}?</h3><div class="sub">Сейчас по плану стоит C</div>
  <div class="notice">В журнале появится отметка «C пропущен». Этот день не засчитается как тренировка.</div>
  <button class="btn green full" onclick="closeModal();openC()">Начать C</button>
  <button class="btn primary full" style="margin-top:8px" onclick="skipCAndOpen('${day}')">Перейти к ${day}</button>`;
  openModal();
}
function skipCAndOpen(day){
  state.history.push({date:todayISO(),day:"C",summary:"C пропущен",skipped:true,completion:0,details:[],createdAt:nowStamp()});
  state.roundStats.skipped=(state.roundStats.skipped||0)+1;
  state.cyclePos=(state.cyclePos+1)%CYCLE.length; save(); closeModal(); openDay(day);
}


function advancePlanAfterCompleted(){
  state.cyclePos=(state.cyclePos+1)%CYCLE.length;
  if(state.cyclePos===0){
    if((state.roundStats.completed||0)>=8 && (state.roundStats.skipped||0)===0){
      state.restDate=tomorrowISO();
    }
    state.roundStats={completed:0,skipped:0};
  }
}

function ignoreRest(){ state.restDate=null; save(); home(); }
function manualRest(){
  sheet.innerHTML=`<div class="handle"></div><h3>Записать выходной?</h3><div class="sub">${longToday()}</div>
  <div class="notice">Порядок тренировок не сдвинется. Ты просто фиксируешь день восстановления и завтра продолжаешь с того же места.</div>
  <button class="btn green full" onclick="closeModal();logManualRest()">Записать выходной</button>`;
  openModal();
}

async function exportBackup(){
  const payload=JSON.stringify({app:"max-training",version:3,exportedAt:new Date().toISOString(),state},null,2);
  const name=`training-backup-${todayISO()}.json`;
  const file=new Blob([payload],{type:"application/json"});
  try{
    const backup=new File([file],name,{type:"application/json"}); if(navigator.canShare?.({files:[backup]})){
      await navigator.share({title:"Резервная копия тренировок",files:[backup]});
      return;
    }
  }catch(err){if(err&&err.name==="AbortError")return;}
  const url=URL.createObjectURL(file),a=document.createElement("a");
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}


function copyData(value){ return JSON.parse(JSON.stringify(value)); }
function esc(value){
  return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function inputNumber(value){
  if(value===undefined || value===null || value==="") return undefined;
  const n=Number(String(value).replace(",","."));
  return Number.isFinite(n)?n:undefined;
}
function prepareExercise(exercise){
  const e=copyData(exercise);
  if(!Array.isArray(e.alts)) e.alts=[];
  if(!Array.isArray(e.steps)) e.steps=["Выполняй движение контролируемо и без боли."];
  if(!Array.isArray(e.errors)) e.errors=[];
  if(!e._instanceId) e._instanceId=`${e.id||"exercise"}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
  return e;
}
function draftKey(kind,day){ return `${kind}:${day}`; }
function draftTime(draft){
  const date=new Date(draft.updatedAt||draft.startedAt||Date.now());
  return date.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
}

function resumeDraft(key){
  const draft=state.workoutDrafts[key];
  if(!draft)return home();
  draft.kind==="strength"?openDay(draft.day):openC();
}
function deleteDraft(key){
  const draft=state.workoutDrafts[key];
  if(!draft)return;
  const label=draft.kind==="strength"?draft.day:"C";
  if(!confirm(`Удалить черновик тренировки ${label}? Введённые данные пропадут.`))return;
  delete state.workoutDrafts[key];
  if(currentDraftKey===key){resetWorkout();}
  save();home();
}
function deleteCurrentDraft(){ if(currentDraftKey) deleteDraft(currentDraftKey); }
function persistCurrentDraft(){
  if(!currentDraftKey)return;
  if(currentDay==="C") persistCDraft();
  else if(currentDay) persistStrengthDraft();
}
function persistStrengthDraft(){
  if(!currentDraftKey || !currentDay || currentDay==="C")return;
  const old=state.workoutDrafts[currentDraftKey]||{};
  state.workoutDrafts[currentDraftKey]={
    kind:"strength",day:currentDay,exercises:copyData(workoutExercises),session:copyData(session),
    restUntil,startedAt:old.startedAt||Date.now(),updatedAt:Date.now()
  };
  save();
}
function persistCDraft(){
  if(!currentDraftKey || currentDay!=="C")return;
  const old=state.workoutDrafts[currentDraftKey]||{};
  state.workoutDrafts[currentDraftKey]={kind:"cardio",day:"C",data:copyData(cSession),restUntil,startedAt:old.startedAt||Date.now(),updatedAt:Date.now()};
  save();
}


const $=id=>document.getElementById(id);
const app=$('app'), nav=$('nav'), modal=$('modalWrap'), sheet=$('sheet');
const KEY="maxTrainingApp", VERSION="2.0.0";
let currentPage="home", toastTimeout, storageLocked=false;
let currentDay=null, currentDraftKey=null, workoutExercises=[], session={}, cSession={}, catalogChoices=[];
let restUntil=0, previous=null, state, savedText, stale=false;

function isCurrent(){
  if(stale)return false;
  if(localStorage.getItem(KEY)===savedText)return true;
  stale=true;
  closeModal();
  nav.hidden=true;
  app.innerHTML=`<h2>Журнал изменён в другой вкладке</h2>
    <p>Запись из этой вкладки приостановлена, чтобы сохранить свежие данные. Можно скачать копию этой вкладки перед перезагрузкой.</p>
    <button class="btn primary full" onclick="location.reload()">Открыть свежий журнал</button>
    <button class="btn full" onclick="exportBackup()">Скачать копию этой вкладки</button>`;
  window.scrollTo(0,0);
  return false;
}
window.addEventListener("storage",e=>{
  if(e.storageArea===localStorage&&(e.key===KEY||e.key===null)&&state)isCurrent();
});

function normalize(data={}){
  const s={history:[],measurements:[],morningLog:[],custom:{},createdSeq:1,cyclePos:0,roundStats:{completed:0,skipped:0},workoutDrafts:{},exerciseRecords:{},customExercises:[],bests:{},...data};
  for(const name of ["history","measurements","morningLog","customExercises"]){
    if(!Array.isArray(s[name]))throw Error("Некорректный формат данных");
  }
  for(const name of ["workoutDrafts","exerciseRecords","bests","roundStats"]){
    if(!s[name]||Array.isArray(s[name])||typeof s[name]!=="object")s[name]={};
  }
  const validExercise=e=>typeof e?.ru==="string"&&Number.isInteger(e.sets)&&e.sets>0&&e.sets<=100;
  if(!s.customExercises.every(validExercise))throw Error("Некорректное упражнение");
  for(const [key,d] of Object.entries(s.workoutDrafts)){
    const c=d?.day==="C";
    if(d?.kind!==(c?"cardio":"strength")||!CYCLE.includes(d?.day)||key!==draftKey(c?"cardio":"strength",d.day)||(!c&&(!Array.isArray(d.exercises)||!d.exercises.every(validExercise))))throw Error("Неизвестный черновик");
    const data=c?d.data:d.session;
    if(!data||typeof data!=="object"||Object.values(data).some(item=>item?.sets!=null&&!Array.isArray(item.sets)))throw Error("Некорректный черновик");
  }
  if(s.measurements.some(m=>typeof m?.date!=="string")||s.morningLog.some(m=>typeof m?.date!=="string"))throw Error("Некорректная запись");
  s.cyclePos=Number.isInteger(s.cyclePos)&&s.cyclePos>=0?s.cyclePos%CYCLE.length:0;
  s.history.forEach((h,i)=>{
    if(!h?.date||!h.day||typeof h.date!=="string")throw Error("Нет даты тренировки");
    if((h.details!=null&&(!Array.isArray(h.details)||h.details.some(row=>!Array.isArray(row))))||(h.exerciseData!=null&&(!Array.isArray(h.exerciseData)||h.exerciseData.some(e=>typeof e?.name!=="string"||(e.id!=null&&typeof e.id!=="string")))))throw Error("Некорректная тренировка");
    if(!h.createdAt)h.createdAt=new Date(h.date+"T08:00:00").getTime()+60000*(i+1);
    h.completion??=h.skipped?0:100;
  });
  s.createdSeq=Math.max(Number(s.createdSeq)||1,s.history.length+1);
  return s;
}
function save(){
  try{
    if(storageLocked) throw Error();
    if(!isCurrent())return false;
    const text=JSON.stringify(state);
    localStorage.setItem(KEY,text);savedText=text;
    if($("saveState"))$("saveState").textContent="Сохранено";
    return true;
  }catch{
    if($("saveState"))$("saveState").textContent="Не сохранено";
    notify("Не удалось сохранить данные. Сделай резервную копию.");
    return false;
  }
}
function nowStamp(){state.createdSeq++;return Math.max(Date.now(),(+state.history.at(-1)?.createdAt||0)+1)}
function sortedHistory(){return [...state.history].reverse().sort((a,b)=>b.createdAt-a.createdAt)}
function nextDay(){return CYCLE[state.cyclePos]}
function localDay(offset){
  const d=new Date();d.setDate(d.getDate()+offset);
  return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join("-");
}
const tomorrowISO=()=>localDay(1), pad=n=>String(n).padStart(2,"0");
const longToday=()=>new Date().toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"});
function shortDate(t){
  const d=new Date(t+"T12:00:00");
  return d.toLocaleDateString("ru-RU",{day:"numeric",month:"short",...(d.getFullYear()!==new Date().getFullYear()?{year:"numeric"}:{})}).replace(/\.(?= |$)/g,"");
}
const num=n=>n==null?"—":Number(n).toLocaleString("ru-RU",{maximumFractionDigits:3});
const ending=(n,f)=>f[n%100>10&&n%100<15?2:n%10===1?0:n%10>=2&&n%10<=4?1:2];
const setsLabel=n=>n+" "+ending(n,["подход","подхода","подходов"]);
const pctOf=(n,max)=>Math.min(100,Math.max(0,Math.round(100*n/(max||1))))||0;
const meter=p=>`<div class="bar"><i style="width:${pctOf(p,100)}%"></i></div>`;
const icon=(name,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[name]||""}</svg>`;
const round=(ico,action,label)=>`<button class="round" aria-label="${esc(label)}" title="${esc(label)}" onclick="${action}">${icon(ico)}</button>`;
function notify(msg){
  clearTimeout(toastTimeout);
  const el=$("toast");el.textContent=msg;el.classList.add("on");
  toastTimeout=setTimeout(()=>el.classList.remove("on"),3200);
}
function openModal(){
  sheet.insertAdjacentHTML("afterbegin",round("x","closeModal()","Закрыть"));
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;document.body.classList.add("modalOpen");
}
function closeModal(){modal.close();document.body.classList.remove("modalOpen")}
modal.addEventListener("close",()=>{if(!modal.open)document.body.classList.remove("modalOpen")});
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
function setNav(active){
  if(modal.open)closeModal();
  currentPage=active;
  nav.hidden=active==="workout";
  nav.innerHTML=nav.hidden?"":[["home","house","Главная"],["morning","sun","Утро"],["progress","chart-no-axes-combined","Прогресс"],["achievements","trophy","Ачивки"]]
    .map(([id,ico,name])=>`<button ${active===id?'aria-current="page"':""} onclick="go('${id}')">${icon(ico,22)}${name}</button>`).join("");
  window.scrollTo(0,0);
}
function go(page){
  if(currentDraftKey){persistCurrentDraft();resetWorkout()}
  ({home,morning:morningPage,progress:progressPage,achievements:achievementsPage})[page]();
}
function head(title,subtitle=longToday()){
  return `<header class="top"><div><div class="stamp"><i class="mark"></i>${subtitle}</div><h1>${title}</h1></div>${round("settings-2","settings()","Настройки и резервная копия")}</header>`;
}
function heading(name,right=""){return `<div class="line heading"><h2>${name}</h2>${right}</div>`}
const names={A1:"Спина и бицепс",A2:"Спина и бицепс",B1:"Плечи и трицепс",B2:"Плечи и трицепс",C:"Ноги и кардио",REST:"Выходной"};
function home(){
  if(stale)return;
  if(currentDraftKey){persistCurrentDraft();resetWorkout()}
  if(stale)return;
  setNav("home");
  const n=nextDay(), rest=state.restDate===todayISO();
  const drafts=Object.entries(state.workoutDrafts).sort((a,b)=>b[1].updatedAt-a[1].updatedAt);
  const active=drafts.find(([,d])=>d.day===n);
  const recent=sortedHistory().slice(0,3);
  const units=n==="C"?"Ротация · ноги · дорожка":`${defs[n].ex.length} упражнений · ${setsLabel(defs[n].ex.reduce((sum,e)=>sum+e.sets,0))}`;
  app.innerHTML=head("Тренировки")+`
    ${drafts.filter(([key])=>rest||key!==active?.[0]).map(([key,d])=>draftCard(key,d)).join("")}
    ${rest?`<section class="panel rest"><div class="stamp">${icon('moon')} План на сегодня</div><h2>День отдыха</h2>
      <p>Цикл завершён. Следующая тренировка — ${n}.</p>
      <button class="btn primary full" onclick="logManualRest()">Записать выходной</button>
      <button class="btn ghost full" onclick="ignoreRest()">Перейти к тренировкам</button></section>`:`
    <section class="hero ${n==="C"?"aqua":""}">
      <img src="dumbbell.webp" alt="" width="560" height="560">
      <div class="stamp"><span class="dot"></span>${active?"Черновик":"По плану"} · ${pad(state.cyclePos+1)} / 08</div>
      <b class="code">${n}</b><h2>${names[n]}</h2>
      <div class="heroSub">${active?`Заполнено ${draftPercent(active[1])}% · ${draftTime(active[1])}`:units}</div>
      <div class="cta"><button class="btn primary" onclick="startRecommended()">${icon("play",17)} ${active?"Продолжить":"Начать тренировку"}</button>
      ${active?round("trash-2",`deleteDraft('${active[0]}')`,"Удалить черновик"):round("list","dayPreview('"+n+"')","Что в программе")}</div>
    </section>`}
    ${n==="C"&&!rest?`<button class="link wide" onclick="skipPrompt('${nextStrengthAfterC()}')">Пропустить C и перейти к ${nextStrengthAfterC()} ${icon("arrow-right",16)}</button>`:""}
    ${heading(`<button class="inline" onclick="showPlanInfo()">Мой цикл ${icon("info",16)}</button>`,`<button class="link" onclick="manualRest()">${icon("moon",15)} Выходной</button>`)}
    <div class="cycle">${CYCLE.map((day,i)=>`<button class="${i===state.cyclePos?"now":i<state.cyclePos?"past":""}" aria-label="День ${i+1}, ${day}, ${names[day]}" onclick="dayPreview('${day}')">${day}</button>`).join("")}</div>
    ${weekHTML()}
    ${heading("Ближайшая ачивка",`<button class="link" onclick="go('achievements')">Все ${icon("chevron-right",15)}</button>`)}
    ${nextAwardHTML()}
    ${recent.length?heading("Последние записи",`<button class="link" onclick="openJournal()">Журнал ${icon('chevron-right',16)}</button>`)+`<section class="panel rows">${recent.map(historyRow).join("")}</section>`:""}`;
}
function draftCard(key,d){
  return `<section class="draft"><button onclick="resumeDraft('${key}')"><b>Продолжить ${d.day} ${icon("arrow-right",17)}</b><small>Черновик · ${draftTime(d)} · ${draftPercent(d)}%</small></button>${round("trash-2",`deleteDraft('${key}')`,"Удалить черновик "+d.day)}</section>`;
}
function dayPreview(day){
  const c=day==="C", d=defs[day], last=pastWorkout(state.history,day);
  sheet.innerHTML=`<h3>${day} · ${names[day]}</h3>
    <p>${c?"Ротация плеча, ноги и дорожка. Скручивания по желанию.":d.desc}</p>
    ${last?`<button class="link" onclick="historyDetail(${state.history.indexOf(last)})">${icon("history",16)} Прошлая ${day} · ${shortDate(last.date)} ${icon("chevron-right",14)}</button>`:""}
    <div class="detailRows">${(c?cRoutine:d.ex).map(e=>`<div class="mini"><b>${e.ru||e.name}</b> <span>${e.dose||e.sets+" × "+e.target}</span></div>`).join("")}</div>
    <button class="btn primary full" onclick="closeModal();${c?"selectC()":`selectDay('${day}')`}">${state.workoutDrafts[draftKey(c?"cardio":"strength",day)]?"Продолжить":"Открыть"} ${day}</button>`;
  openModal();
}
function logManualRest(){
  if(!state.history.some(h=>h.day==="REST"&&h.date===todayISO()))
    state.history.push({date:todayISO(),day:"REST",summary:"Выходной",completion:100,details:[],createdAt:nowStamp()});
  if(state.restDate===todayISO())state.restDate=null;
  save();home();
}
function weekHTML(){
  const dates=Array.from({length:7},(_,i)=>localDay(i-6));
  const training=state.history.filter(h=>dates.includes(h.date)&&hasWorkoutData(h));
  const mornings=new Set(state.morningLog.filter(m=>dates.includes(m.date)&&m.done>0).map(m=>m.date));
  const c=training.filter(h=>h.day==="C").length;
  return heading("За 7 дней",`<button class="link" onclick="go('progress')">Прогресс ${icon('arrow-up-right',16)}</button>`)+`
  <section class="panel week"><div class="days">${dates.map((dt,i)=>{
    const d=new Date(dt+"T12:00:00"), list=training.filter(h=>h.date===dt);
    const flags=[list.some(h=>h.day!=="C"),list.some(h=>h.day==="C"),mornings.has(dt)];
    return `<button aria-label="${fmtDate(dt)}" class="${i===6?"today":""}" onclick="showDate('${dt}')"><span>${d.toLocaleDateString('ru-RU',{weekday:'short'})}</span><b>${d.getDate()}</b><div>${flags.map((on,j)=>on?`<i class="dot tone${j}"></i>`:"").join("")}</div></button>`;
  }).join("")}</div><div class="legend">${["Силовые","Дни C","Утро"].map((x,i)=>`<span><i class="dot tone${i}"></i>${x} <b>${[training.length-c,c,mornings.size][i]}</b></span>`).join("")}</div></section>`;
}
function showDate(dt){
  const items=sortedHistory().filter(h=>h.date===dt);
  const m=state.morningLog.find(m=>m.date===dt&&m.done);
  sheet.innerHTML=`<h3>${fmtDate(dt)}</h3>${m?`<p>Утро · ${m.done} из ${m.total}</p>`:""}
    ${items.map(historyRow).join("")}${!items.length&&!m?'<p>На эту дату записей нет.</p>':""}`;
  openModal();
}
function settings(){
  sheet.innerHTML=`<h3>Настройки</h3><div class="sub">Тренировки · v${VERSION}</div>
    <h4>Резервная копия</h4><p>Журнал и черновики хранятся на этом устройстве. Сохрани файл перед переносом или очисткой браузера.</p>
    <button class="btn primary full" onclick="exportBackup()">${icon("download",18)} Сохранить копию</button>
    <button class="btn full" onclick="$('backup').click()">${icon("upload",18)} Восстановить из файла</button>
    <input id="backup" type="file" accept="application/json,.json" hidden onchange="importBackup(event)">
    <h4>Версия приложения</h4><button class="btn full" onclick="checkForUpdate(this)">${icon("refresh-cw",18)} Проверить обновление</button>`;
  openModal();
}
async function importBackup(event){
  const file=event.target.files?.[0];event.target.value="";
  if(!file)return;
  try{
    const json=JSON.parse(await file.text()),data=json.state||json;
    if((json.app&&json.app!=="max-training")||!Array.isArray(data.history)||!Array.isArray(data.measurements))throw Error();
    const incoming=normalize(data);
    buildAwards(incoming);
    if(!confirm(`Заменить журнал и черновики данными из файла? В нём ${incoming.history.length} записей.`))return;
    if(!isCurrent())return;
    const before=state,text=JSON.stringify(incoming);
    try{
      state=incoming;
      progressPage();
      localStorage.setItem(KEY,text);
      savedText=text;storageLocked=false;
    }catch(error){
      state=before;
      if(before)home();else boot();
      throw error;
    }
    notify("Журнал восстановлен");
  }catch{alert("Не удалось восстановить копию. Проверь файл и свободное место.")}
}
async function checkForUpdate(button){
  button.disabled=true;button.textContent="Проверяю…";
  try{
    const reg=await navigator.serviceWorker.getRegistration();
    await reg.update();
    if(reg.installing)await new Promise(resolve=>{
      const worker=reg.installing;
      worker.addEventListener("statechange",()=>{if(["activated","redundant"].includes(worker.state))resolve()});
      setTimeout(resolve,10000);
    });
    location.reload();
  }catch{button.disabled=false;button.textContent="Проверь подключение и повтори"}
}
function boot(){
  try{
    savedText=localStorage.getItem(KEY);
    state=normalize(JSON.parse(savedText||"null")||{});
    home();
  }
  catch{
    storageLocked=true;
    app.innerHTML=`<h2>Журнал не открылся</h2><p>Данные на устройстве сохранены. Можно скачать исходный файл и выбрать резервную копию.</p>
      <button class="btn full" onclick="downloadRaw()">Скачать исходные данные</button>
      <input type="file" accept=".json" onchange="importBackup(event)">`;
    return;
  }
}
function downloadRaw(){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([localStorage.getItem(KEY)],{type:"application/json"}));
  a.download="training-original.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
// Each field is already saved on input. Never rewrite a stale tab on pagehide.
window.addEventListener("pageshow",()=>{if(state&&!storageLocked)isCurrent()});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden||storageLocked||!isCurrent())return;
  if(currentDraftKey)updateTimer();
  else if(currentPage==="home")home();
});
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>notify("Офлайн-режим пока недоступен"));
}
boot();
