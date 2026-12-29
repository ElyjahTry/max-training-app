function cGuide(i){const x=cRoutine[i];sheet.innerHTML=`<div class="handle"></div><h3>${x.name}</h3><div class="sub">${x.en}</div><div class="guideStep">${x.guide}</div>`;openModal()}

function guide(i,fromMorning=false){
  let title,en,steps,errors=[],muscles="",yt="",visual="";
  if(fromMorning){const m=morning[i];title=m.name;en=m.dose;steps=[m.guide];muscles=m.why;yt=m.name;}
  else{
    const e=workoutExercises[i],alt=session[i]?.alt;title=alt?alt.ru:e.ru;en=alt?alt.en:e.en;
    steps=e.steps||[];errors=e.errors||[];muscles=e.muscles||"";yt=en;visual=machineVisual(en,"guideImage");
  }
  sheet.innerHTML=`<div class="handle"></div><h3>${esc(title)}</h3><div class="sub">${esc(en)}</div>${visual}${muscles?`<div class="prev"><b>Зачем</b> · ${esc(muscles)}</div>`:""}<div class="detailRows">${steps.map((s,k)=>`<div class="guideStep"><b>${k+1}.</b> ${esc(s)}</div>`).join("")}</div>${errors.length?`<div class="notice"><b>Главные ошибки</b><br>${errors.map(esc).join(" · ")}</div>`:""}<a class="yt" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(yt+" exercise technique")}">Посмотреть технику на YouTube ↗</a>`;
  openModal();
}
function alternatives(i){
  const e=workoutExercises[i],alts=e.alts||[];
  sheet.innerHTML=`<div class="handle"></div><h3>Чем заменить</h3><div class="sub">${esc(e.ru)}</div>${alts.length?alts.map((a,k)=>`<div class="altCard"><b>${esc(a.ru)}</b><div class="equip">${esc(a.en)} · ${esc(a.equip)}</div>${machineVisual(a.en)}<p>${esc(a.why)}</p><button class="btn" onclick="chooseAlt(${i},${k})">Выбрать</button> <a class="yt" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.en+" exercise technique")}">Техника ↗</a></div>`).join(""):`<div class="notice">Для этого упражнения пока нет заданной замены. Можно добавить другое упражнение отдельным блоком.</div>`}${session[i]?.alt?`<button class="btn ghost full" onclick="resetAlt(${i})">Вернуть основное упражнение</button>`:""}`;
  openModal();
}

function orderExercise(i){
  const e=workoutExercises[i];
  sheet.innerHTML=`<div class="handle"></div><h3>Порядок упражнения</h3><div class="sub">${esc(e.ru)}</div><div class="orderSheetActions">${i>0?`<button class="btn" onclick="moveExercise(${i},-1)">Переместить выше</button>`:""}${i<workoutExercises.length-1?`<button class="btn" onclick="moveExercise(${i},1)">Переместить ниже</button>`:""}<button class="btn danger" onclick="removeExercise(${i})">Убрать из этой тренировки</button></div>`;
  openModal();
}
function moveExercise(i,direction){
  const j=i+direction;if(j<0||j>=workoutExercises.length)return;
  [workoutExercises[i],workoutExercises[j]]=[workoutExercises[j],workoutExercises[i]];
  const a=session[i],b=session[j];session[i]=b||{sets:[]};session[j]=a||{sets:[]};
  persistStrengthDraft();closeModal();renderStrengthWorkout();
  setTimeout(()=>document.getElementById("ex"+j)?.scrollIntoView({behavior:"smooth",block:"center"}),30);
}
function removeExercise(i){
  if(workoutExercises.length<=1){alert("В тренировке должно остаться хотя бы одно упражнение.");return;}
  if(!confirm(`Убрать «${workoutExercises[i].ru}» из этой тренировки?`))return;
  const old=workoutExercises.map((_,k)=>session[k]||{sets:[]});
  workoutExercises.splice(i,1);old.splice(i,1);session={};old.forEach((x,k)=>session[k]=x);
  persistStrengthDraft();closeModal();renderStrengthWorkout();
}
function exerciseCatalog(){
  const seen=new Set(),items=[];
  Object.values(defs).forEach(day=>day.ex.forEach(e=>{const key=`${e.id}|${e.ru}`;if(!seen.has(key)){seen.add(key);items.push(e);}}));
  state.customExercises.forEach(e=>{const key=`${e.id}|${e.ru}`;if(!seen.has(key)){seen.add(key);items.push(e);}});
  return items.filter(e=>!workoutExercises.some(x=>x.id===e.id&&x.ru===e.ru));
}
function addExerciseSheet(){
  catalogChoices=exerciseCatalog();
  sheet.innerHTML=`<div class="handle"></div><h3>Добавить упражнение</h3><div class="sub">Добавится в текущую тренировку. Порядок можно изменить.</div><div class="customExerciseForm"><input id="customExerciseName" placeholder="Название своего упражнения"><div class="pair"><input id="customExerciseSets" type="number" min="1" max="8" value="3" inputmode="numeric" placeholder="Подходы"><input id="customExerciseTarget" value="8–12" placeholder="Повторы, например 8–12"></div><button class="btn primary" onclick="addCustomExercise()">Добавить своё</button></div><div class="sectionTitle"><h3>Из текущего плана</h3><span>${catalogChoices.length} вариантов</span></div><div class="catalogList">${catalogChoices.map((e,i)=>`<button class="catalogItem" onclick="addExerciseFromCatalog(${i})"><b>+ ${esc(e.ru)}</b><small>${esc(e.en||"")} · ${e.sets} × ${esc(e.target)}</small></button>`).join("")||`<div class="notice">Все упражнения из плана уже добавлены.</div>`}</div>`;
  openModal();
}
function addExerciseFromCatalog(index){
  const source=catalogChoices[index];if(!source)return;
  const e=prepareExercise(source);workoutExercises.push(e);session[workoutExercises.length-1]={sets:[]};
  persistStrengthDraft();closeModal();renderStrengthWorkout();
  setTimeout(()=>document.getElementById("ex"+(workoutExercises.length-1))?.scrollIntoView({behavior:"smooth",block:"center"}),30);
}
function addCustomExercise(){
  const name=document.getElementById("customExerciseName")?.value.trim();
  const sets=Math.max(1,Math.min(8,Math.floor(+(document.getElementById("customExerciseSets")?.value||3))));
  const target=document.getElementById("customExerciseTarget")?.value.trim()||"8–12";
  if(!name){alert("Напиши название упражнения.");return;}
  const e=prepareExercise({id:`custom-${Date.now()}`,ru:name,en:"Своё упражнение",prev:"пока нет данных",target,sets,reverse:false,muscles:"Дополнительное упражнение",steps:["Выбери комфортную технику и работай без боли.","Записывай вес и повторы так же, как в остальных упражнениях."],errors:["Рывки и работа через боль"],alts:[],custom:true});
  state.customExercises.push(copyData(e));workoutExercises.push(e);session[workoutExercises.length-1]={sets:[]};
  persistStrengthDraft();closeModal();renderStrengthWorkout();
  setTimeout(()=>document.getElementById("ex"+(workoutExercises.length-1))?.scrollIntoView({behavior:"smooth",block:"center"}),30);
}
