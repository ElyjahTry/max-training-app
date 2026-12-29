// All dates are device-local. The calendar export uses floating local times.
export const pad = n => String(n).padStart(2, '0')
export const dateKey = (d = new Date()) => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
export const clock = (d = new Date()) => pad(d.getHours())+':'+pad(d.getMinutes())
export const minutes = value => Number(value.slice(0,2))*60 + Number(value.slice(3))
export function offset(day,n) {
  const d = new Date(day+'T12:00')
  d.setDate(d.getDate()+n)
  return dateKey(d)
}
const raw = [
  ['water1','08:15','water','Выпить воды','Начни утро с пары глотков, если хочется пить.'],
  ['breakfast','09:00','food','Завтрак','Овсянка с ягодами и йогуртом.'],
  ['move1','10:30','move','Размяться','Отложи дела на минуту. Расправь плечи и мягко разомнись.'],
  ['water2','11:45','water','Выпить воды','Сделай пару глотков и наполни стакан на потом.'],
  ['lunch','13:00','food','Обед','Рис, курица и салат из свежих овощей.'],
  ['walk','14:00','walk','Прогулка','Если удобно, выйди на 20 минут после обеда.'],
  ['breathe','15:30','breathe','Дыхание','Освободи минуту для нескольких спокойных вдохов и выдохов.'],
  ['water3','16:30','water','Выпить воды','Как насчёт небольшого перерыва на воду?'],
  ['move2','17:45','move','Размяться','Время сменить позу и немного подвигаться.'],
  ['dinner','19:15','food','Ужин','Запечённая рыба с картофелем и брокколи.'],
  ['meditate','21:30','meditate','Медитация','Две минуты тишины. Прислушайся к ощущениям и отпусти мысли о делах.'],
  ['sleep','23:00','sleep','Пора спать','Поставь будильник на утро в «Часах». Приглуши свет и отложи телефон.']
]
export const base = raw.map(([id,time,kind,title,body])=>({id,time,kind,title,body}))
export const meals = {
  breakfast:[base[1].body,'Яичница с помидорами и цельнозерновым тостом.','Творог с грушей и орехами.','Тост с хумусом, огурцом и зеленью.','Гречневая каша с молоком и бананом.','Омлет со шпинатом и хлебом.','Йогурт с овсяными хлопьями и яблоком.'],
  lunch:[base[4].body,'Гречка с индейкой, огурцами и зеленью.','Чечевичный суп с овощами и тостом.','Пита с нутом, томатами и йогуртовым соусом.','Картофель с рыбой и овощным салатом.','Булгур с фасолью и сладким перцем.','Рисовая лапша с курицей и овощами.'],
  dinner:[base[9].body,'Паста с томатами, тунцом и зеленью.','Тёплый салат из нута, тыквы и феты.','Рис с тофу и тушёными овощами.','Гречка с грибами, яйцом и огурцом.','Курица с запечёнными овощами и кускусом.','Овощное рагу с фасолью и хлебом.']
}
export function eventFor(e,wake='08:00') {
  const title = e.kind==='food' ? e.title+' · '+e.body.replace(/\.$/,'') :
    e.kind==='sleep' ? 'Пора спать · будильник на '+wake : e.title
  return {id:e.id,title,time:e.time,body:e.body,url:'https://training.everybodyloves.ru/day/#'+e.id}
}
export function calendarPlan(events,wake='08:00') {
  return events.flatMap(e=>e.kind!=='food'?[eventFor(e,wake)]:meals[e.id].map((body,weekday)=>({
    ...eventFor({...e,body},wake), id:e.id+'-'+weekday,weekday
  })))
}
export function plan(settings) {
  return base.map(e=>({...e,time:settings.times[e.id]||e.time}))
    .filter(e=>!settings.off.includes(e.id)).sort((a,b)=>a.time.localeCompare(b.time))
}
export function daily(state,day) {
  const record=state.days[day]||{}
  const template=plan(state)
  const dayIndex = new Date(day+'T12:00').getDay()
  const items = template.map(e=>{
    const choice=meals[e.id]?.[(dayIndex+(record.ideas?.[e.id]||0))%7]
    const walkHint=e.kind==='walk' && (record.forecast?.reason||'Как насчёт 20 минут на свежем воздухе?')
    return {...e,body:choice||walkHint||e.body}
  })
  for(const n of state.notes.filter(n=>n.date===day)) {
    items.push({id:n.id,time:n.time,title:n.text.split('\n')[0].slice(0,70),body:n.text,kind:'note'})
  }
  return items.map(e=>({...e,original:e.time,time:record.defer?.[e.id]||e.time,
    done:record.done?.[e.id],skipped:!!record.skip?.[e.id]}))
    .sort((a,b)=>a.time.localeCompare(b.time))
}
export function focus(items,time) {
  const open=items.filter(e=>!e.done&&!e.skipped)
  const now=minutes(time)
  const recent=open.filter(e=>e.time<=time && (now-minutes(e.time)<=35 || e.kind==='sleep' && now-minutes(e.time)<=90))
  return recent.at(-1) || open.find(e=>e.time>time)
}
export function seconds(t,now=Date.now()) {
  return Math.max(0,Math.floor((t.elapsed+(t.start?Math.max(0,now-t.start):0))/1000))
}
export function badges(days) {
  const entries=Object.values(days).map(r=>Object.values(r.done||{}))
  const all=entries.flat(), count=k=>all.filter(x=>x.kind===k).length
  const best=Math.max(0,...entries.map(d=>new Set(d.map(x=>x.kind)).size))
  return [
    ['Первый шаг','Отметить первое дело','sprout','walk',all.length,1],
    ['На волне','Три паузы на воду','waves','water',count('water'),3],
    ['Тише мыслей','Завершить медитацию','flower-2','meditate',count('meditate'),1],
    ['Свежий воздух','Гулять суммарно 20 минут','footprints','walk',Math.floor(all.filter(x=>x.kind==='walk').reduce((n,x)=>n+x.seconds,0)/60),20],
    ['Смена позы','Пять разминок','person-standing','move',count('move'),5],
    ['Ровный ритм','Три дыхательные практики','wind','breathe',count('breathe'),3],
    ['Мозаика','Пять разных занятий за день','shapes','food',best,5],
    ['Спокойной ночи','Три вечера с будильником','moon-star','sleep',count('sleep'),3],
    ['Неделя в ритме','Семь дней с отметками','calendar-check','food',entries.filter(a=>a.length).length,7]
  ].map(([title,desc,icon,kind,value,max])=>({title,desc,icon,kind,value,max,earned:value>=max}))
}
