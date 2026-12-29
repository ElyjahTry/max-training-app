function totalSets(h){return pastEntries(h).reduce((n,row)=>n+(row.count||0),0)}
function totalLabel(h){
  const n=totalSets(h), walk=pastCardio(h);
  return (n?" · "+setsLabel(n):"")+(walk?.minutes?" · "+num(walk.minutes)+" мин":"");
}
function cardioSummary(v){
  return [inputNumber(v?.minutes)>0?num(inputNumber(v.minutes))+" мин":"",inputNumber(v?.distance)>0?num(inputNumber(v.distance))+" км":""].filter(Boolean).join(" · ");
}
function historyRow(h){
  const rest=h.day==="REST",skip=h.skipped;
  return `<button class="historyRow" onclick="historyDetail(${state.history.indexOf(h)})">
    <span class="dayTag ${h.day==="C"?"blue":rest||skip?"gray":""}">${rest?icon("moon",18):esc(h.day)}</span>
    <div><b>${shortDate(h.date)}${totalLabel(h)}</b><small>${skip?"Пропуск":names[h.day]||esc(h.summary)}</small></div>
    <span>${rest||skip?"":pctOf(h.completion,100)+"%"}</span>${icon("chevron-right",16)}</button>`;
}
function historyDetail(idx){
  const h=state.history[idx];if(!h)return;
  const details=(h.details||[]).filter(pair=>pair?.[1]&&!String(pair[1]).startsWith("не записано")&&!/^(— кг · — повт\.|— мин · — км\/ч)/.test(pair[1]));
  sheet.innerHTML=`<h3>${h.day==="REST"?"Выходной":esc(h.day)} · ${fmtDate(h.date)}</h3>
    <p>${esc(h.summary)}${totalLabel(h)}</p>
    ${!h.skipped&&h.day!=="REST"?meter(h.completion):""}
    ${details.map(([title,text])=>`<div class="detailRow"><b>${esc(title)}</b><small>${esc(text)}</small></div>`).join("")}`;
  openModal();
}
function openJournal(){go("progress");$("journal").scrollIntoView()}
const groupMeta={"Ритм":["flame","lime"],"Подходы":["layers-3","violet"],"Сила":["biceps-flexed","gold"],"Кардио":["activity","cyan"],"Замеры":["ruler","pink"]};
function earnedIds(){return new Set(buildAwards(state).filter(a=>a.done).map(a=>a.id))}
function newAwards(before){return buildAwards(state).filter(a=>a.done&&!before.has(a.id))}
function awardIcon(a){
  const [base,color]=groupMeta[a.group];
  const art={sessions:"trophy",cycle:"repeat-2",weeks:"calendar-check",activity:"flame",morning:"sun",series:"layers-3",sets:"dumbbell",reps:"trending-up",pullup:"biceps-flexed",rows:"weight",rear:"target",walk:"footprints",weight:"gauge"};
  return `<span class="medal ${color} ${a.done?"won":""}">${icon(art[a.id.split("-")[0]]||base,23)}</span>`;
}
function awardRow(a){
  const ratio=pctOf(a.current,a.goal);
  return `<button class="award panel" onclick="achievementDetail('${a.id}')">${awardIcon(a)}
    <div><div class="line"><b>${esc(a.name)}</b>${a.done?icon("circle-check",17):`<span>${num(a.current)} / ${num(a.goal)}</span>`}</div>
    <small>${esc(a.desc)}</small>${a.done?"":meter(ratio)}</div></button>`;
}
function nearest(list){return list.filter(a=>!a.done).sort((a,b)=>b.current/b.goal-a.current/a.goal)}
function nextAwardHTML(){
  const item=nearest(buildAwards(state))[0];
  return item?awardRow(item):'<p>Все ачивки открыты</p>';
}
function achievementDetail(id){
  const a=buildAwards(state).find(item=>item.id===id);
  sheet.innerHTML=`<div class="awardDetail">${awardIcon(a)}<div class="stamp">${a.group} · ${a.done?"Открыто":"В процессе"}</div><h3>${esc(a.name)}</h3>
    <b>${esc(a.desc)}</b> <p>${num(a.current)} / ${a.goal} ${a.unit}</p>${meter(pctOf(a.current,a.goal))}
    ${a.desc!==a.detail?`<p>${esc(a.detail)}</p>`:""}</div>`;openModal();
}
function achievementsPage(){
  setNav("achievements");
  const aa=buildAwards(state),done=aa.filter(a=>a.done).length,pct=pctOf(done,aa.length);
  app.innerHTML=head("Ачивки","Личная коллекция")+`<section class="panel trophyCard">
    <div><div class="stamp">Открыто</div><div class="big">${done} <span>/ ${aa.length}</span></div>${meter(pct)}</div>
    <div class="trophy">${icon("trophy",54)}${icon("sparkles",21)}</div></section>
    <div class="tabs">${["Все","Близко","Открыты"].map((name,i)=>`<button onclick="showAwards(${i})">${name}</button>`).join("")}</div><div id="badges"></div>`;
  showAwards(0);
}
function showAwards(i){
  document.querySelectorAll(".tabs button").forEach((el,k)=>el.setAttribute("aria-pressed",k===i));
  const all=buildAwards(state),remaining=nearest(all);
  const list=i===1?remaining.slice(0,6):i===2?all.filter(x=>x.done):all;
  $("badges").innerHTML=(!list.length?`<p>${i===2?"Здесь появятся твои первые награды.":"Все награды открыты."}</p>`:i===1?
    heading("Ближе всего к цели")+list.map(awardRow).join(""):
    Object.keys(groupMeta).map(group=>{
      const items=list.filter(a=>a.group===group);
      if(group==="Ритм") {
        const order=["sessions-1","cycle","weeks-4","morning-7","activity-20","morning-30"];
        const rank=a=>order.includes(a.id)?order.indexOf(a.id):order.length;
        items.sort((a,b)=>rank(a)-rank(b));
      }
      const n=all.filter(a=>a.group===group).length;
      return items.length?heading(group,`<span>${items.filter(x=>x.done).length} / ${n}</span>`)+items.map(awardRow).join(""):"";
    }).join(""));
}
function announce(before,msg){
  const unlocked=newAwards(before);
  notify(unlocked.length?"Новая ачивка · "+unlocked.map(a=>a.name).join(" · "):msg);
}
function progressPage(){
  setNav("progress");
  const hs=sortedHistory(),real=hs.filter(hasWorkoutData);
  const ms=[...state.measurements].reverse().sort((a,b)=>b.date.localeCompare(a.date));
  const c=real.filter(h=>h.day==="C").length,aa=buildAwards(state);
  const done=aa.filter(a=>a.done).length,trained=real.reduce((n,h)=>n+totalSets(h),0);
  const average=real.length?Math.round(real.reduce((n,h)=>n+pctOf(h.completion,100),0)/real.length):0;
  app.innerHTML=head("Прогресс","Всё время")+`
    <section class="metrics panel">${[[real.length,"Тренировок"],[trained,"Подходов"],[c,"Дней C"],[average+"%","Выполнение плана"]].map(([n,label])=>`<div><b>${n}</b><small>${label}</small></div>`).join("")}</section>
    ${heading("Динамика",`<button class="link" onclick="openJournal()">К журналу ${icon('chevron-down',16)}</button>`)}
    <section class="panel"><div id="trend"></div></section>
    <button class="awardJump line" onclick="go('achievements')">${icon("trophy",19)} Ачивки <span>${done} из ${aa.length}</span>${icon("chevron-right",17)}</button>
    ${heading("Замеры",`<button class="link" onclick="measureSheet()">${icon("plus",16)} Добавить</button>`)}
    <section class="panel rows">${ms.length?ms.slice(0,5).map(m=>`<div class="mini"><b>${shortDate(m.date)}</b><span>${num(inputNumber(m.weight))} кг · талия ${num(inputNumber(m.waist))} см</span></div>`).join(""):'<p>Добавь вес или обхват талии для отслеживания изменений.</p>'}</section>
    <div id="journal">${heading("Журнал",`<span>${hs.length}</span>`)}</div>
    <section class="panel rows">${hs.map(historyRow).join("")||"<p>Здесь появятся сохранённые тренировки.</p>"}</section>
    <button class="btn full" onclick="settings()">${icon("download",18)} Резервная копия и обновления</button>`;
  createTrends(real);
}
let trends=[];
function createTrends(real){
  const dict=new Map();
  const append=(key,label,unit,n,date,reverse=false)=>{
    if(!dict.has(key))dict.set(key,{label,unit,values:[],reverse});
    dict.get(key).values.push({n,date});
  };
  for(const h of real.slice().reverse()){
    for(const entry of pastEntries(h)){
      const weights=entry.sets.filter(Boolean).map(s=>s.w).filter(filled);if(!weights.length)continue;
      const reverse=h.exerciseData?.find(x=>x.name===entry.name&&x.id===entry.id)?.reverse??entry.name.includes("гравитрон");
      append(JSON.stringify([entry.id?.startsWith("custom-")?entry.id:null,entry.name]),entry.name,"кг",(reverse?Math.min:Math.max)(...weights),h.date,reverse);
    }
    const walk=pastCardio(h);
    if(walk?.minutes)append("walk","Дорожка","мин",walk.minutes,h.date);
  }
  for(const m of [...state.measurements].sort((a,b)=>a.date.localeCompare(b.date))){
    if(inputNumber(m.weight)>0)append("body","Вес тела","кг",inputNumber(m.weight),m.date);
    if(inputNumber(m.waist)>0)append("waist","Талия","см",inputNumber(m.waist),m.date);
  }
  trends=[...dict.values()].sort((a,b)=>b.values.length-a.values.length);
  if(!trends.length){$("trend").innerHTML="<p>Запиши подход с весом, время на дорожке или замер, чтобы увидеть график.</p>";return}
  $("trend").innerHTML=`<select aria-label="Что показать на графике" onchange="drawTrend(+this.value)">${trends.map((t,i)=>`<option value="${i}">${esc(t.label)}</option>`).join("")}</select><div id="plot"></div>`;
  drawTrend(0);
}
function drawTrend(i){
  const t=trends[i],values=t.values.slice(-12),nums=values.map(x=>x.n),last=nums.at(-1),delta=last-nums[0];
  const low=Math.min(...nums),high=Math.max(...nums);
  const pts=nums.map((n,k)=>[nums.length===1?152:10+284*k/(nums.length-1),low===high?48:78-60*(n-low)/(high-low)]);
  const d=pts.map(p=>p.join(",")).join(" ");
  $("plot").innerHTML=`<div class="line"><strong>${num(last)} ${t.unit}</strong><span>${nums.length>1?(delta>0?"+":"")+num(delta)+" "+t.unit+" за период":"Первая запись"}</span></div>
    <small>${t.reverse?"Минимальный противовес за тренировку":t.unit==="кг"&&t.label!=="Вес тела"?"Максимальный вес за тренировку":"Последние записи"}</small>
    ${nums.length>1?`<svg class="plot" viewBox="0 0 304 96" role="img" aria-label="График ${esc(t.label)}">
    <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#cdff49" stop-opacity=".24"/><stop offset="1" stop-color="#cdff49" stop-opacity="0"/></linearGradient></defs>
    <path d="M10 15H294 M10 47H294 M10 79H294" stroke="#42454c" stroke-dasharray="3 4"/>
    <polygon points="10,96 ${d} 294,96" fill="url(#shade)"/>
    <polyline points="${d}" fill="none" stroke="var(--lime)" stroke-width="2.4" stroke-linejoin="round"/>
    ${pts.map(([x,y],k)=>`<circle cx="${x}" cy="${y}" r="4" stroke="var(--lime)" stroke-width="2" fill="#17181a"><title>${shortDate(values[k].date)} · ${num(nums[k])}</title></circle>`).join("")}</svg>`:""}
    <div class="line"><small>${shortDate(values[0].date)}</small><button class="link" onclick="trendSheet(${i})">Все записи (${t.values.length}) ${icon("chevron-right",14)}</button>${nums.length>1?`<small>${shortDate(values.at(-1).date)}</small>`:""}</div>`;
}
function trendSheet(i){
  const t=trends[i];
  sheet.innerHTML=`<h3>${esc(t.label)}</h3>${t.values.slice().reverse().map(v=>`<div class="mini"><span>${fmtDate(v.date)}</span><b>${num(v.n)} ${t.unit}</b></div>`).join("")}`;openModal();
}
function measureSheet(){
  sheet.innerHTML=`<h3>Новый замер</h3><p>${longToday()}</p>
    <div class="pair"><label>Вес, кг<input id="mw" placeholder="—" inputmode="decimal" oninput="cleanNumber(this,false)"></label>
    <label>Талия, см<input id="mwaist" placeholder="—" inputmode="decimal" oninput="cleanNumber(this,false)"></label></div>
    <button class="btn primary full" onclick="addMeasure()">Сохранить</button>`;openModal();
}
function addMeasure(){
  const weight=$("mw").value,waist=$("mwaist").value;
  if((!weight&&!waist)||[weight,waist].some(x=>x&&!(inputNumber(x)>0)))return alert("Введи вес или обхват талии.");
  const old=earnedIds();state.measurements.push({weight,waist,date:todayISO(),createdAt:Date.now()});
  if(save()){closeModal();progressPage();announce(old,"Замер сохранён")}else state.measurements.pop();
}
function morningPage(){
  setNav("morning");
  const saved=state.morningLog.find(m=>m.date===todayISO());
  const ids=state.morningDraft?.[todayISO()]||saved?.ids||[];
  app.innerHTML=head("Утро")+`<section class="panel morning"><div class="line"><h2>Разминка</h2><b id="mcount"></b></div>
    <div class="bar"><i id="mbar"></i></div>
    ${morning.map((m,i)=>`<div class="checkItem"><label><input id="m${i}" type="checkbox" ${ids.includes(m.id)?"checked":""} onchange="morningProgress(true)"><span>${m.name}<small>${m.dose}</small></span></label>${round("info",`guide(${i},true)`,"Техника")}</div>`).join("")}</section>
    <div class="finish withNav"><button class="btn primary full" onclick="saveMorning()">Сохранить утро ${icon("check",18)}</button></div>`;
  morningProgress(false);
}
function morningProgress(changed){
  const ids=morning.filter((_,i)=>$("m"+i).checked).map(m=>m.id);
  $("mcount").textContent=ids.length+" / "+morning.length;$("mbar").style.width=pctOf(ids.length,morning.length)+"%";
  if(changed){state.morningDraft={[todayISO()]:ids};save()}
  return ids;
}
function saveMorning(){
  const ids=morningProgress(false);if(!ids.length)return notify("Отметь выполненные упражнения");
  const old=earnedIds();
  state.morningLog=state.morningLog.filter(m=>m.date!==todayISO());
  state.morningLog.push({date:todayISO(),done:ids.length,ids,total:morning.length});
  delete state.morningDraft;
  if(save()){home();announce(old,"Утро сохранено")}
}
