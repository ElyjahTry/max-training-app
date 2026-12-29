// The fields are always today's draft. The comparison never enters it implicitly.
const cardioFields={minutes:"Время, мин",speed:"Скорость, км/ч",incline:"Наклон, %",distance:"Дистанция, км"};
const cExercises=cRoutine.slice(0,2).map((x,i)=>({...x,ru:x.name,sets:i?3:2,target:x.dose.split("×")[1]}));
const filled=v=>v!==""&&v!=null;
const performed=x=>inputNumber(x?.r)>0;
const countSets=data=>(data?.sets||[]).filter(performed).length;
const liveData=()=>currentDay==="C"?cSession:session;
function cData(source){
  const data=copyData(source||{});
  cExercises.forEach((_,i)=>{
    const row=data[i]||{};
    // Only one reference was editable per C exercise before v2.
    if(!row.sets)data[i]={sets:filled(row.w)||filled(row.r)?[{w:row.w,r:row.r}]:[]};
  });
  return data;
}
function stats(exercises,data,isC){
  const done=exercises.reduce((n,_,i)=>n+countSets(data[i]),0);
  const target=exercises.reduce((n,e)=>n+e.sets,0);
  const walked=isC&&(inputNumber(data[3]?.minutes)>0||inputNumber(data[3]?.distance)>0);
  const planned=exercises.reduce((n,e,i)=>n+Math.min(e.sets,countSets(data[i])),0);
  return {done,target,walked,pct:pctOf(planned+Number(walked),target+Number(isC))};
}
function draftPercent(d){
  return d.day==="C"?stats(cExercises,cData(d.data),true).pct:stats(d.exercises,d.session||{},false).pct;
}
function resetWorkout(){
  currentDraftKey=null;currentDay=null;workoutExercises=[];session={};cSession={};previous=null;restUntil=0;
}
function openC(){openDay("C")}
function openDay(day){
  if(currentDraftKey)persistCurrentDraft();
  resetWorkout();setNav("workout");
  currentDay=day;
  const c=day==="C";
  currentDraftKey=draftKey(c?"cardio":"strength",day);
  const draft=state.workoutDrafts[currentDraftKey];
  previous=pastWorkout(state.history,day);
  restUntil=draft?.restUntil||0;
  if(c){workoutExercises=copyData(cExercises);cSession=cData(draft?.data)}
  else{
    workoutExercises=(draft?.exercises||defs[day].ex).map(prepareExercise);
    session=copyData(draft?.session||{});
  }
  renderStrengthWorkout();persistCurrentDraft();
}
function renderStrengthWorkout(){
  const c=currentDay==="C",idx=state.history.indexOf(previous);
  app.innerHTML=`<header class="tracker">
    <div class="line"><div class="inline">${round("arrow-left","home()","На главную")}
      <div><h1>${currentDay} <span id="sessionCount"></span></h1><small id="saveState">Сохранено</small></div></div>
      <button class="timer" onclick="timerSheet()">${icon("timer",18)}<span id="timeLeft">Отдых</span></button>
    </div><div class="bar"><i id="sessionBar"></i></div></header>
    <div class="worktitle line"><h2>${names[currentDay]}</h2>${round("list","openOutline()","К упражнениям")}</div>
    ${previous?`<button class="compare" onclick="historyDetail(${idx})">${icon("history",18)}<div><b>Прошлая ${currentDay} · ${shortDate(previous.date)}${totalLabel(previous)}</b>
      <small>Серые цифры — прошлый результат</small><small>Значок ${icon("copy",12)} справа заполнит пустые поля</small></div>${icon("chevron-right",17)}</button>`:`<div class="sub firstDay">Первая ${currentDay} в журнале. Прошлые значения появятся здесь после сохранения.</div>`}
    <div id="exerciseList">${workoutExercises.map(exerciseCard).join("")}${c?cardioHTML():""}</div>
    <div class="workoutTools">${c?"":`<button class="btn full" onclick="addExerciseSheet()">${icon("plus",18)} Добавить упражнение</button>`}
    <button class="link danger" onclick="deleteCurrentDraft()">${icon("trash-2",16)} Удалить черновик</button></div>
    <div class="finish"><button class="btn primary full" onclick="reviewWorkout()">Завершить тренировку ${icon("check",18)}</button></div>`;
  workoutExercises.forEach((_,i)=>updateExProgress(i));updateSessionProgress();updateTimer();
}
function openOutline(){
  const c=currentDay==="C";
  sheet.innerHTML=`<h3>${currentDay} · Упражнения</h3><p>${c?"Сначала короткие упражнения, в конце дорожка.":defs[currentDay].desc}</p>
  ${workoutExercises.map((e,i)=>`<button class="outlineRow" onclick="toExercise(${i})"><span>${i+1}.</span> ${esc(liveData()[i]?.alt?.ru||e.ru)} <b>${countSets(liveData()[i])}/${e.sets}</b></button>`).join("")}
  ${c?`<button class="outlineRow" onclick="toExercise(2)">Скручивания и дорожка ${icon("chevron-right")}</button>`:""}`;
  openModal();
}
function toExercise(i){closeModal();$("ex"+i)?.scrollIntoView({block:"start"})}
function lastFor(i){
  const e=workoutExercises[i], chosen=liveData()[i]?.alt;
  const occurrence=workoutExercises.slice(0,i).filter((x,j)=>x.id===e.id&&(liveData()[j]?.alt?.ru||x.ru)===(chosen?.ru||e.ru)).length;
  return pastExercise(previous,e,chosen,occurrence);
}
function isAssisted(e,alt){
  return !!e.reverse&&(!alt||/гравитрон|противовес|assisted/i.test(alt.ru+" "+alt.en+" "+alt.equip));
}
function comparisonBox(e,i,last,alt,reverse){
  if(!last){
    const ref=!alt&&e.prev&&e.prev!=="пока нет данных"?`План · ${esc(e.prev)}`:"";
    return previous?`<div class="sub ref">В прошлой ${currentDay} нет подходов${ref?" · "+ref:""}</div>`:ref?`<div class="ref sub">${ref}</div>`:"";
  }
  const numbers=last.sets.filter(Boolean).map(s=>s.w).filter(filled);
  const weights=numbers.length?` · ${num(Math.min(...numbers))}${Math.min(...numbers)===Math.max(...numbers)?"":"–"+num(Math.max(...numbers))} кг`:"";
  const old=last.legacy?`Ориентир${weights} × ${last.sets[0].r}`:setsLabel(last.count)+weights;
  const note=last.canIncrease?`<span class="marked">${icon("bookmark-check",15)} ${reverse?"Уменьшить противовес":"Увеличить вес"}</span>`:"";
  return `<button class="last" onclick="pastSheet(${i})">${icon("history",15)} <span>${last.legacy?"":"Было · "}<b>${old}</b></span>${icon("chevron-right",15)}</button>${note}`;
}
function pastSheet(i){
  const e=workoutExercises[i],alt=liveData()[i]?.alt,last=lastFor(i);
  if(!last)return;
  const series=sortedHistory().map(h=>h.day===currentDay?{h,record:pastExercise(h,e,alt)}:null).filter(x=>x?.record);
  const weights=series.flatMap(x=>x.record.sets.filter(Boolean).map(r=>r.w)).filter(filled);
  const reverse=isAssisted(e,alt),best=weights.length?(reverse?Math.min:Math.max)(...weights):null;
  const cfg=!alt&&[...defs.A1.ex,...defs.B1.ex].some(x=>x.id===e.id&&x.ru===e.ru)?progressionCfg[e.id]:null;
  const next=best!=null&&cfg?cfg.steps.find(w=>reverse?w<best:w>best):null;
  sheet.innerHTML=`<h3>${esc(alt?.ru||e.ru)}</h3><p>${currentDay} · ${reverse?"Противовес":"Вес"} в кг × повторы</p>
  ${best!=null?`<div class="notice">${reverse?"Минимальный противовес":"Максимальный вес"} <b>${num(best)} кг</b>${next!=null?`<br>Дальше по шкале · ${num(next)} кг`:""}</div>`:""}
  ${series.map(x=>`<div class="detailRow"><b>${shortDate(x.h.date)} · ${x.record.legacy?"ориентир":setsLabel(x.record.count)}</b>
    <small>${x.record.sets.map(s=>s?`${num(s.w)} × ${s.r}`:"—").join("  /  ")}</small></div>`).join("")}`;
  openModal();
}
function exerciseCard(e,i){
  const c=currentDay==="C",item=liveData()[i]||{},alt=item.alt,reverse=isAssisted(e,alt);
  const last=lastFor(i), marked=!!item.increase;
  const rows=Math.max(e.sets,item.sets?.length||0,item.extra||0,last?.sets.length||0);
  return `<section class="exercise panel" id="ex${i}">
    <div class="exTitle"><span>${pad(i+1)}</span><h3>${esc(alt?.ru||e.ru)}</h3>
      ${round(c?"info":"ellipsis",c?`cGuide(${i})`:`exerciseMenu(${i})`,c?"Техника":"Действия с упражнением")}</div>
    <div class="target">${alt?"Замена · ":""}Цель ${e.sets} × ${esc(e.target)} <b id="ep${i}"></b></div>
    ${comparisonBox(e,i,last,alt,reverse)}
    <div class="setGrid columns"><span>№</span><span>${reverse?"Противовес":"Вес"}, кг</span><span>Повторы</span><span></span></div>
    ${Array.from({length:rows},(_,k)=>setRow(i,k,last?.sets[k])).join("")}
    <div class="setTools"><button class="link" onclick="extraSet(${i},1)">${icon("plus",16)} Подход</button>
    ${rows>Math.max(e.sets,last?.sets.length||0)?`<button class="link" aria-label="Убрать последний подход" onclick="extraSet(${i},-1)">${icon('minus',16)}</button>`:""}
    ${!c?`<button class="link" aria-pressed="${marked}" onclick="toggleIncrease(${i})">${icon(marked?"bookmark-check":"bookmark",16)} ${reverse?"Меньше помощи":"Больше веса"}</button>`:""}
    </div></section>`;
}
function field(id,label,value,hint,handler,integer=false){
  const display=hint==null?"":num(hint);
  return `<label class="input"><input id="${id}" aria-label="${esc(label)}${display?", в прошлый раз "+display:""}"
    type="text" inputmode="${integer?"numeric":"decimal"}" autocomplete="off" enterkeyhint="next" maxlength="7"
    placeholder="${display||"—"}" value="${esc(value??"")}" oninput="cleanNumber(this,${integer});${handler}">
    ${display?`<small aria-hidden="true">${display}</small>`:""}</label>`;
}
function cleanNumber(el,integer){
  const rx=integer?/^\d{0,4}$/:el.id==="incline"?/^-?\d{0,4}([.,]\d{0,3})?$/:/^\d{0,4}([.,]\d{0,3})?$/;
  if(!rx.test(el.value))el.value=el.dataset.valid??el.defaultValue;
  else el.dataset.valid=el.value;
}
function setRow(i,k,past){
  const item=liveData()[i]?.sets?.[k]||{};
  return `<div class="setGrid set" id="row${i}_${k}"><b>${k+1}</b>
    ${field(`w${i}_${k}`,`Вес, подход ${k+1}`,item.w,past?.w,`setVal(${i},${k},'w',this.value)`)}
    ${field(`r${i}_${k}`,`Повторы, подход ${k+1}`,item.r,past?.r,`setVal(${i},${k},'r',this.value)`,true)}
    <div class="rowEnd" id="end${i}_${k}"></div></div>`;
}
function setVal(i,k,key,value){
  const data=liveData();data[i]??={sets:[]};data[i].sets??=[];
  data[i].sets[k]??={};data[i].sets[k][key]=value;
  if(key==="w"&&!data[i].sets.some(s=>inputNumber(s?.w)!=null))data[i].increase=false;
  persistCurrentDraft();updateExProgress(i);updateSessionProgress();
}
function copyOld(i,k){
  const past=lastFor(i)?.sets[k];if(!past)return;
  const item=liveData()[i]?.sets?.[k]||{};
  for(const key of ["w","r"]){
    if(filled(item[key])||!filled(past[key]))continue;
    const el=$(`${key}${i}_${k}`);el.value=String(past[key]).replace(".",",");el.dataset.valid=el.value;
    setVal(i,k,key,el.value);
  }
  notify(`Подход ${k+1} · прошлые значения перенесены`);
}
function extraSet(i,delta){
  const data=liveData();data[i]??={sets:[]};
  const rows=$("ex"+i).querySelectorAll(".set").length;
  if(delta>0&&rows>=30)return notify("Уже 30 строк");
  if(delta<0&&data[i].sets?.[rows-1]){
    if(!confirm("Убрать последний подход с его записью?"))return;
    data[i].sets.length=rows-1;
  }
  data[i].extra=rows+delta;persistCurrentDraft();refreshExercise(i);
  if(delta>0)$(`w${i}_${rows}`)?.focus({preventScroll:true});
}
function updateExProgress(i){
  const item=liveData()[i],e=workoutExercises[i],last=lastFor(i);
  const done=countSets(item);
  $("ep"+i).textContent=`${done} / ${e.sets}`;
  $("ex"+i).classList.toggle("complete",done>=e.sets);
  const mark=$("ex"+i).querySelector("button[aria-pressed]");
  if(mark)mark.setAttribute("aria-pressed",!!item?.increase);
  $("ex"+i).querySelectorAll(".set").forEach((row,k)=>{
    const set=item?.sets?.[k],past=last?.sets[k];
    const canCopy=past&&(!filled(set?.r)||(!filled(set?.w)&&past.w!=null));
    row.classList.toggle("done",performed(set));
    $(`end${i}_${k}`).innerHTML=canCopy?
      round("copy",`copyOld(${i},${k})`,`Повторить подход ${k+1} · заполнить пустые поля`):
      performed(set)?`<span aria-label="Записан">${icon("check",18)}</span>`:"";
  });
}
function updateSessionProgress(){
  const s=stats(workoutExercises,liveData(),currentDay==="C");
  $("sessionCount").textContent=`${s.done}/${s.target} подх.${currentDay==="C"&&s.walked?" + дорожка":""}`;
  $("sessionBar").style.width=s.pct+"%";
}
function refreshExercise(i){
  $("ex"+i).outerHTML=exerciseCard(workoutExercises[i],i);
  updateExProgress(i);updateSessionProgress();
}
function toggleIncrease(i){
  const item=session[i];
  if(!item?.increase&&!item?.sets?.some(s=>inputNumber(s?.w)!=null))return notify("Сначала запиши вес в подходе");
  item.increase=!item.increase;persistStrengthDraft();refreshExercise(i);
  notify(item.increase?"Пометка для следующей тренировки сохранена":"Пометка снята");
}
function exerciseMenu(i){
  sheet.innerHTML=`<h3>${esc(session[i]?.alt?.ru||workoutExercises[i].ru)}</h3>
  <div class="sub">${esc(session[i]?.alt?.en||workoutExercises[i].en)}</div>
  <div class="orderSheetActions">
  <button class="btn" onclick="guide(${i})">${icon('info')} Техника</button>
  <button class="btn" onclick="alternatives(${i})">${icon('arrow-right-left')} Заменить упражнение</button>
  <button class="btn" onclick="orderExercise(${i})">${icon('arrow-down-up')} Порядок и удаление</button></div>`;
  openModal();
}
function applyAlt(i,choice){
  const item=session[i]||{sets:[]};
  // Switching back restores the values typed for that precise variation.
  const key=alt=>JSON.stringify(alt?.ru||null), variants=item.variants||{};
  variants[key(item.alt)]={sets:item.sets||[],increase:item.increase,extra:item.extra};
  session[i]={...(variants[key(choice)]||{sets:[]}),alt:choice,variants};
  delete variants[key(choice)];
  persistStrengthDraft();closeModal();refreshExercise(i);
  notify("В журнал попадёт выбранный вариант");
}
function chooseAlt(i,k){applyAlt(i,workoutExercises[i].alts[k])}
function resetAlt(i){applyAlt(i,null)}
function cardioHTML(){
  const old=pastCardio(previous),data=cSession[3]||{};
  return `<section id="ex2" class="panel checkItem">
    <label><input type="checkbox" ${cSession[2]?.done?"checked":""} onchange="setCVal(2,'done',this.checked)">
      <span>Обратные скручивания<small>По желанию · ${cRoutine[2].dose}</small></span></label>${round("info","cGuide(2)","Техника")}</section>
  <section class="exercise panel"><div class="exTitle"><span>04</span><h3>Дорожка</h3>${round("info","cGuide(3)","Техника")}</div>
    <div class="target">${cRoutine[3].dose}${old?.minutes?" · Было "+num(old.minutes)+" мин":""}</div>
    <div class="cardio">${Object.entries(cardioFields).map(([key,text])=>`<div>${text}${field(key,text,data[key],old?.[key],`setCVal(3,'${key}',this.value)`)}</div>`).join("")}</div></section>`;
}
function setCVal(i,key,v){
  cSession[i]??={};cSession[i][key]=v;persistCDraft();updateSessionProgress();
}
function reviewWorkout(){
  const c=currentDay==="C",s=stats(workoutExercises,liveData(),c);
  if(!s.done&&!s.walked&&!cSession[2]?.done)return notify(c?"Запиши подход, скручивания или дорожку":"Запиши повторы хотя бы в одном подходе");
  const unfinished=Object.values(liveData()).reduce((n,item)=>n+(item?.sets||[]).filter(x=>filled(x?.w)&&!performed(x)).length,0);
  sheet.innerHTML=`<h3>Завершить ${currentDay}?</h3>
    <p>${setsLabel(s.done)} из ${s.target}${s.walked?" и дорожка":""} · ${s.pct}% плана</p>${meter(s.pct)}
    ${unfinished?`<div class="notice">В ${unfinished} ${ending(unfinished,["строке","строках","строках"])} есть вес без повторов. Он останется в журнале. В зачёт идут только подходы с повторами.</div>`:""}
    <div class="detailRows">${workoutExercises.map((e,i)=>{
      const item=liveData()[i],done=countSets(item);if(!done)return "";
      return `<div class="mini"><b>${esc(item?.alt?.ru||e.ru)}</b><span>${done} / ${e.sets}</span></div>`;
    }).join("")}
    ${s.walked?`<div class="mini"><b>Дорожка</b><span>${cardioSummary(cSession[3])}</span></div>`:""}
    ${cSession[2]?.done?'<div class="mini">Скручивания · выполнено</div>':""}</div>
    <button class="btn primary full" onclick="finishWorkout()">Сохранить в журнал</button>
    <button class="btn ghost full" onclick="closeModal()">Продолжить тренировку</button>`;
  openModal();
}
function finishWorkout(){
  if(!currentDraftKey)return;
  const before=earnedIds(),day=currentDay,c=day==="C",data=liveData(),s=stats(workoutExercises,data,c);
  if(!s.done&&!s.walked&&!cSession[2]?.done)return;
  const original=state;state=copyData(state);
  const exerciseData=workoutExercises.map((e,i)=>{
    const item=data[i]||{},alt=item.alt,name=alt?.ru||e.ru,sets=copyData(item.sets||[]);
    const reverse=isAssisted(e,alt), valid=sets.filter(performed).map(x=>inputNumber(x.w)).filter(filled);
    const weight=valid.length?(reverse?Math.min:Math.max)(...valid):undefined;
    const canIncrease=!!item.increase&&weight!=null;
    if(weight!=null){
      state.exerciseRecords[`${e.id}|${name}`]={name,weight,reverse,canIncrease,date:todayISO()};
      if(!alt&&[...defs.A1.ex,...defs.B1.ex].some(base=>base.id===e.id&&base.ru===name)){
        const old=state.bests[e.id];
        if(old==null||(reverse?weight<old:weight>old))state.bests[e.id]=weight;
      }
    }
    return {id:e.id,name,sets,weight,canIncrease,reverse,planned:e.sets};
  });
  const details=exerciseData.map(x=>{
    const values=x.sets.map(y=>filled(y?.w)||filled(y?.r)?`${num(inputNumber(y?.w))}×${num(inputNumber(y?.r))}`:"—");
    return [x.name,(values.join(" / ")||"не записано")+(x.canIncrease?(x.reverse?" · дальше уменьшить противовес":" · дальше увеличить вес"):"")];
  });
  const h={date:todayISO(),day,summary:c?"Кардио + ноги + здоровье плеча":defs[day].sub,details,exerciseData,completion:s.pct,createdAt:nowStamp(),version:VERSION};
  if(c){
    h.cardio=copyData(cSession[3]||{});
    const v=h.cardio;
    details.push([cRoutine[2].name,cSession[2]?.done?"сделано":"пропущено"]);
    details.push(["Дорожка",`${num(inputNumber(v.minutes))} мин · ${num(inputNumber(v.speed))} км/ч · наклон ${num(inputNumber(v.incline))}% · ${num(inputNumber(v.distance))} км`]);
  }
  state.history.push(h);
  // A resumed draft can be at a different point in the cycle.
  if(day!==nextDay()){
    for(let i=1;i<=CYCLE.length;i++){
      const index=(state.cyclePos+i)%CYCLE.length;
      if(CYCLE[index]===day){state.cyclePos=index;break}
    }
  }
  state.roundStats.completed=(state.roundStats.completed||0)+1;
  advancePlanAfterCompleted();
  delete state.workoutDrafts[currentDraftKey];
  if(!save()){state=original;closeModal();return}
  const last=previous;
  closeModal();resetWorkout();setNav("complete");
  const delta=last&&(!c||last.exerciseData?.length)?s.done-totalSets(last):null;
  const unlocked=newAwards(before);
  app.innerHTML=`<div class="result"><div class="stamp">${icon("circle-check",18)} ${day} в журнале</div>
    <div class="ring" style="--pct:${s.pct}%"><b>${s.pct}%</b></div>
    <h1>Тренировка завершена</h1>
    <p>${setsLabel(s.done)}${s.walked?" · "+cardioSummary(h.cardio):""}
    ${delta==null?"":`<br>${delta===0?"Столько же подходов, сколько в прошлой "+day:`На ${setsLabel(Math.abs(delta))} ${delta>0?"больше":"меньше"}, чем в прошлой ${day}`}`}</p>
    ${unlocked.length?heading("Открыты ачивки")+unlocked.map(awardRow).join(""):""}
    <p>Дальше · ${state.restDate===tomorrowISO()?"Выходной":nextDay()+" · "+names[nextDay()]}</p>
    <button class="btn primary full" onclick="home()">На главную ${icon("arrow-right",18)}</button>
    <button class="btn full" onclick="historyDetail(${state.history.length-1})">Итоги тренировки</button></div>`;
}
function timerSheet(){
  sheet.innerHTML=`<h3>Отдых</h3><div id="clock"></div>
  <div class="durations">${[30,60,90,120,180].map(n=>`<button class="btn" onclick="startRest(${n})">${timeText(n)}</button>`).join("")}</div>
  <p>Таймер идёт и при свёрнутом приложении. Сигнал появится на экране тренировки.</p>
  <div class="pair"><button class="btn" onclick="startRest(0)">Сбросить</button>
  <button class="btn primary" onclick="startRest(15,true)">+15 сек</button></div>`;
  openModal();updateTimer();
}
function startRest(seconds,add){
  restUntil=seconds?Math.max(Date.now(),add?restUntil:0)+seconds*1000:0;
  closeModal();updateTimer();persistCurrentDraft();
}
const timeText=n=>`${Math.floor(n/60)}:${pad(n%60)}`;
function updateTimer(){
  if(!currentDraftKey||!$("timeLeft"))return;
  const left=Math.max(0,Math.ceil((restUntil-Date.now())/1000));
  $("timeLeft").textContent=left?timeText(left):"Отдых";
  $("timeLeft").parentElement.classList.toggle("running",left>0);
  if($("clock"))$("clock").textContent=timeText(left);
  if(restUntil&&!left){
    restUntil=0;persistCurrentDraft();notify("Время отдыха вышло");
    if(!document.hidden)navigator.vibrate?.([120,70,120]);
  }
}
setInterval(()=>{if(restUntil&&!document.hidden)updateTimer()},500);
document.addEventListener("keydown",ev=>{
  if(ev.key!=="Enter"||!currentDraftKey||!ev.target.closest(".input"))return;
  ev.preventDefault();
  const inputs=[...app.querySelectorAll(".input input")],index=inputs.indexOf(ev.target);
  if(inputs[index+1])inputs[index+1].focus();else ev.target.blur();
});
