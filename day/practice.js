import {routines,movementArt,paintMovement} from './movement.js'
import {playSound,stopSound,pickSound,soundLabel,soundIcon} from './ambience.js'
import {icon} from './glyphs.js'

// All copy and SVG are static. Only the day index is derived from the caller.
const themes = [
  ['Звуки вокруг', 'Заметь ближайший звук. Он тянется или прерывается?',
    'Теперь послушай, что слышно вдалеке. Заметь паузы между звуками.',
    'Если мысли увели тебя, снова прислушайся к звукам рядом.'],
  ['Точки опоры', 'Почувствуй, как стопы касаются пола. Где ощущается опора?',
    'Перенеси внимание на спину. Заметь, как она касается спинки стула.',
    'Если отвлёкся, вернись к ощущению опоры под ногами.'],
  ['Движение дыхания', 'Дыши как обычно. Заметь, где легче всего почувствовать вдох.',
    'Понаблюдай за одним выдохом от начала до конца. Оставь свой ритм.',
    'Увлёкся мыслью? Мягко верни внимание к следующему вдоху.'],
  ['Свет и тень', 'Найди взглядом пятно света рядом с собой. Заметь его форму.',
    'Посмотри, как свет переходит в тень. Какие оттенки ты видишь?',
    'Если внимание ушло, верни взгляд к одному оттенку.'],
  ['Тепло ладоней', 'Положи ладони на колени. Почувствуй ткань под пальцами.',
    'Сравни ощущения в ладонях. Заметь тепло, прохладу или лёгкое давление.',
    'Если мысли увели тебя, верни внимание к кончикам пальцев.'],
  ['Поток мыслей', 'Заметь первую мысль, которая придёт. Можно просто дать ей побыть.',
    'Попробуй назвать её одним словом. Например, «план» или «воспоминание».',
    'Если увлёкся мыслью, заметь это и снова почувствуй дыхание.'],
  ['От лица к плечам', 'Заметь ощущения вокруг глаз. Можно чуть разгладить лоб.',
    'Переведи внимание к челюсти. Позволь ей расслабиться.',
    'Почувствуй плечи. Если отвлёкся, верни внимание к их движению при вдохе.']
];

function flower() {
  const petals = Array.from({ length: 10 }, (_, i) =>
    `<ellipse cx="0" cy="-35" rx="35" ry="64" transform="rotate(${i * 36})" />`).join('');
  return `<g transform="translate(120 120)">
      <g class="pr-petals" fill="#64c8a4" fill-opacity=".29" stroke="#faffde" stroke-opacity=".54">${petals}</g>
      <circle r="37" fill="#fce68c"/><circle r="31" fill="#ffefae"/>
      <text class="pr-count" x="0" y="12" text-anchor="middle" fill="#163e34"></text>
      <path class="pr-wind" d="M-19 -5H4a6 6 0 1 0-6 -6M-12 3h26a5 5 0 1 0-5-5M-19 11h18a5 5 0 1 1-5 5"
        fill="none" stroke="#163e34" stroke-width="3.6" stroke-linecap="round"/>
    </g>`;
}

function valley(id) {
  return `<clipPath id="${id}"><circle cx="120" cy="120" r="103"/></clipPath>
    <g clip-path="url(#${id})">
      <circle cx="120" cy="120" r="103" fill="#daf3e4"/>
      <g class="pr-sun">
        <circle cx="128" cy="101" r="58" fill="#fff3ac" opacity=".44"/>
        <circle cx="128" cy="101" r="39" fill="#ffda66"/>
      </g>
      <g stroke="#fffef9" stroke-width="6" stroke-linecap="round"><path d="M27 81h47m-25-10h13m98 25h34m-19-9h27"/></g>
      <path d="M17 118Q54 69 111 123Q135 142 201 104L226 185H17Z" fill="#92d7b4"/>
      <path d="M11 144C118 153 126 80 232 109V180H11Z" fill="#53b595"/>
      <path d="M10 144H232V229H10Z" fill="#aae3ca"/>
      <path d="M111 149h34m-24 9h15m-27 12h38m-29 12h26" fill="none" stroke="#fff6bb" stroke-width="5" stroke-linecap="round"/>
      <path d="M2 122Q74 128 107 157L2 162ZM233 130Q180 140 151 166L234 174Z" fill="#247a60"/>
      <path d="M9 167C113 163 75 213 193 207L177 238H5ZM228 152Q219 177 89 224H238Z" fill="#155546"/>
      <path d="M40 143l12-43 12 43m97 15 13-38 12 38m-3 0 12-55 14 55" fill="#155546"/>
      <path d="M81 51q6 -1 9 5q2 -6 9 -7m-32 15q5 -1 7 3q2 -4 6 -5" fill="none" stroke="#265948" stroke-width="2.7" stroke-linecap="round"/>
    </g>`;
}


const timeString=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const duration=n=>n%60===0?n/60+' мин':n<60?n+' с':Math.floor(n/60)+' мин '+n%60+' с'
const moveStore='ritm.move.v1'
let counter=0
function lastMode(){
  try{
    const choice=localStorage.getItem(moveStore)
    if(Object.hasOwn(routines,choice))return choice
  }catch{}
  return 'seat'
}
function stepsFor(kind,mode,theme){
  if(kind==='move'){
    const r=routines[mode]
    return [['Подготовка',r.setup],...r.steps.map(([title,short,detail])=>[title,detail])]
  }
  if(kind==='breathe')return [
    ['Устройся удобно','Сядь с опорой для спины и поставь стопы на пол. Можно лечь на спину. Отпусти плечи и челюсть, сделай пару обычных вдохов.'],
    ['Вдох · 4 секунды','Вдыхай носом, пока цветок раскрывается. Пусть живот чуть поднимется. Не тяни плечи к ушам и не набирай воздух до предела.'],
    ['Выдох · 4 секунды','Сразу после вдоха плавно выпускай воздух через рот. Цветок будет закрываться. Расслабь живот и не выжимай из себя воздух.'],
    ['Без задержек','На следующем вдохе начни новый цикл. Если четыре секунды даются тяжело, дыши в своём темпе. При головокружении остановись и вернись к обычному дыханию.']
  ]
  return [
    ['Выбери позу','Сядь так, чтобы чувствовать опору под собой. Можно опереться о спинку стула. Расслабь кисти и оставь взгляд мягким.'],
    ['Найди опору','Сделай пару обычных вдохов и выдохов. Обрати внимание на ощущения в теле. Специально замедлять дыхание не нужно.'],
    [theme[0],theme[1]+' '+theme[2]],
    ['Если отвлёкся','Можно мысленно отметить «это мысль». '+theme[3]+' Если некомфортно, остановись и оглянись вокруг.'],
    ['Заверши спокойно','Почувствуй стопы, пошевели пальцами рук, оглянись. Дай себе несколько секунд перед возвращением к делам.']
  ]
}
export const breathOptions=[32,64,120]
export function breathAt(t){
  const phase=Math.floor(t/4)
  return {phase,out:phase%2===1,cycle:Math.floor(t/8)+1,count:4-Math.floor(t)%4,swell:(1-Math.cos(t*Math.PI/4))/2}
}
const copy={
  breathe:{
    name:'Дыхание',options:breathOptions,intro:'Вдох 4 с · выдох 4 с',
    tip:'Следуй за цветком без задержек. Дыши мягко, в комфортном объёме.',
    end:'Отпусти счёт. Сделай пару обычных вдохов и заметь, как ты себя чувствуешь.'
  },
  move:{name:'Разминка',options:[30,60,120]},
  meditate:{
    name:'Медитация',options:[60,120,180],
    tip:'Устройся поудобнее. Подсказки на экране будут меняться сами. Отвлекаться нормально.',
    end:'Мягко потянись, если хочется. Возвращайся к делам в своём темпе.'
  },
  relax:{
    name:'Звуки природы',options:[300,600,1200],
    tip:'Выбери фон и длительность. Звук плавно стихнет в конце.',
    end:'Звук выключен. Можно ещё немного побыть в тишине.'
  }
}
function picture(kind,mode){
  const art=kind==='breathe'?flower():kind==='move'?movementArt(mode):valley('pr-lake-'+ ++counter)
  return `<svg class="pr-illustration" viewBox="0 0 240 240" aria-hidden="true">
      <circle cx="120" cy="120" r="112" fill="#f3f8ed" stroke="#e1ece0" stroke-width="5"/>
      ${art}
      <circle class="pr-arc" cx="120" cy="120" r="112" fill="none" stroke="#258665" stroke-width="5" transform="rotate(-90 120 120)" stroke-dasharray="${224*Math.PI}" stroke-dashoffset="${224*Math.PI}" stroke-linecap="round"/>
    </svg>`
}
function drawFlower(svg,swell,count){
  svg.querySelector('.pr-petals').setAttribute('transform',`rotate(${swell*18}) scale(${.54+swell*.51})`)
  svg.querySelector('.pr-wind').setAttribute('visibility',count?'hidden':'visible')
  const number=svg.querySelector('.pr-count')
  if(number.textContent!==String(count))number.textContent=count
}

export function mountPractice(el,{kind,day,onDone,onClose}){
  let mode=lastMode()
  const item=copy[kind]
  const standalone=kind==='relax'
  const theme=themes[new Date(day+'T12:00:00').getDay()]||themes[0]
  const meditation=[
    ['Настройся','Сядь удобно, отпусти плечи и сделай пару обычных вдохов.'],
    [theme[0],theme[1]],['Заметь детали',theme[2]],['Вернись к ощущению',theme[3]],
    ['Оглянись','Почувствуй всё тело, пошевели пальцами и оглянись вокруг.']
  ]
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  let seconds=item.options[1],status='ready',stored=0,startTime=0,frame,guideFrame,lock,closed=false,lastSecond
  let panel='',slide=0
  el.innerHTML=`<section class="pr-session" aria-label="${item.name}" data-kind="${kind}">
    <div class="pr-main">
      <div class="pr-top"><span>${item.name}</span>
        <button type="button" class="pr-close" aria-label="Закрыть практику">${icon('x')}</button>
      </div>
      ${kind==='move'?`<div class="pr-choices pr-modes" role="group" aria-label="Положение">
        ${Object.entries(routines).map(([m,r])=>`<button type="button" data-mode="${m}" aria-pressed="${mode===m}">${r.name}</button>`).join('')}
      </div>`:''}
      <div class="pr-picture">${picture(kind,mode)}</div>
      <div class="pr-prompt" aria-live="polite" aria-atomic="true">
        <h2 class="pr-title"></h2><p class="pr-instruction"></p>
      </div>
      <div class="pr-tools">
        ${standalone?'':`<button class="pr-help" type="button">${icon('book-open')}Как делать</button>`}
        <button class="pr-audio" type="button"></button>
      </div>
      <p class="sound-error" role="status"></p>
      <div class="pr-choices pr-durations" role="group" aria-label="Длительность">
        ${item.options.map(n=>`<button type="button" data-pr-seconds="${n}" aria-pressed="${n===seconds}">${duration(n)}</button>`).join('')}
      </div>
      <div class="pr-clock" hidden>
        <span class="pr-stage"></span><span class="pr-time" role="timer" aria-label="Осталось"></span>
      </div>
      <button class="pr-primary" type="button"></button>
    </div>
    <div class="pr-panel" hidden></div>
  </section>`
  const find=name=>el.querySelector('.pr-'+name)
  const root=find('session'),main=find('main'),sub=find('panel'),audioButton=find('audio'),primary=find('primary')
  const timer=find('time'),error=main.querySelector('.sound-error')
  let svg=find('illustration')
  const scrollTop=()=>{const d=el.closest('dialog');if(d)d.scrollTop=0}
  const elapsed=()=>Math.min(seconds,stored+(performance.now()-startTime)/1000)
  function prompt(title,tip,stage=''){
    find('title').textContent=title
    find('instruction').textContent=tip
    find('stage').textContent=stage
  }
  function updateSound(){
    audioButton.innerHTML=icon(soundIcon(kind))+(standalone?'Выбрать звук и громкость':soundLabel(kind)==='Тишина'?'Звук':soundLabel(kind))
    audioButton.setAttribute('aria-label','Звук и громкость · '+soundLabel(kind))
    if(standalone&&status!=='finished'&&status!=='paused')find('title').textContent=soundLabel(kind)
  }
  function paint(t){
    const whole=Math.floor(t)
    const active=status==='running',smooth=active&&!reduced.matches
    const ratio=t/seconds,step=Math.min(2,Math.floor(ratio*3))
    if(lastSecond!==whole){
      lastSecond=whole
      timer.textContent=timeString(seconds-whole)
      if(active){
        if(kind==='breathe'){
          const {phase,out,cycle}=breathAt(t)
          if(root.dataset.prStep!==String(phase)){
            prompt(out?'Выдох':'Вдох',out?'Плавно выпусти воздух через рот. Расслабь плечи.':'Мягко вдохни носом. Пусть живот чуть поднимется.',`Цикл ${cycle} из ${seconds/8}`)
            root.dataset.prStep=String(phase)
          }
        }else if(!standalone){
          const list=kind==='move'?routines[mode].steps:meditation
          const index=Math.min(list.length-1,Math.floor(ratio*list.length))
          if(root.dataset.prStep!==String(index)){
            prompt(list[index][0],list[index][1],`Шаг ${index+1} из ${list.length}`)
            root.dataset.prStep=String(index)
          }
        }
      }
    }else if(!smooth)return
    svg.querySelector('.pr-arc').setAttribute('stroke-dashoffset',Math.PI*224*(1-ratio))
    if(kind==='breathe'){
      const {swell,count}=breathAt(t)
      drawFlower(svg,smooth?swell:.75,active?count:'')
    }else if(kind==='move'){
      const wave=smooth?(1-Math.cos(t*Math.PI/2.5))/2:active ? .7 : 0
      paintMovement(svg,mode,step,wave)
    }else{
      svg.querySelector('.pr-sun').setAttribute('transform','translate(0 '+(smooth?Math.sin(t*.55)*4:0)+')')
    }
  }
  function controls(next){
    status=next
    root.dataset.prState=next
    root.dataset.prStep=''
    lastSecond=undefined
    find('durations').hidden=next!=='ready'
    if(find('modes'))find('modes').hidden=next!=='ready'
    find('clock').hidden=next==='ready'
    find('tools').hidden=next==='finished'
    const content=kind==='move'?routines[mode]:item
    if(next==='ready'){
      prompt(standalone?soundLabel(kind):content.intro||theme[0],content.tip)
      primary.innerHTML=icon('play')+(standalone?'Слушать':'Начать')
    }else if(next==='running'){
      if(standalone)prompt(soundLabel(kind),'Звук остановится вместе с таймером.','Осталось')
      primary.innerHTML=icon('pause')+'Пауза'
    }else if(next==='paused'){
      prompt('На паузе','Таймер остановлен. Продолжай, когда будет удобно.','Осталось')
      primary.innerHTML=icon('play')+'Продолжить'
    }else{
      prompt('Готово',content.end,'Длительность')
      primary.innerHTML=icon('check')+(standalone?'Закрыть':'Отметить выполнение')
    }
    updateSound()
    paint(stored)
    if(next==='finished'){
      timer.textContent=timeString(seconds)
      timer.setAttribute('aria-label','Длительность')
    }
  }

  async function keepAwake(){
    if(!navigator.wakeLock)return
    try{
      const handle=await navigator.wakeLock.request('screen')
      if(closed||status!=='running'||(lock&&!lock.released))await handle.release()
      else lock=handle
    }catch{ /* Low Power Mode may disable wake locks. */ }
  }
  function suspend(){
    cancelAnimationFrame(frame)
    lock?.release().catch(()=>{})
    lock=null
    stopSound()
  }
  function stop(t){
    stored=t
    suspend()
    controls(t>=seconds?'finished':'paused')
  }
  function tick(){
    if(closed||status!=='running')return
    const t=elapsed()
    if(t>=seconds)return stop(seconds)
    paint(t)
    frame=requestAnimationFrame(tick)
  }
  function action(){
    if(closed||panel)return
    if(status==='finished'){
      cleanup()
      if(standalone)onClose()
      else onDone(seconds,kind==='move'?mode:undefined)
    }else if(status==='running')stop(elapsed())
    else if(!document.hidden){
      error.textContent=''
      playSound(kind,msg=>{
        error.textContent=msg
        if(standalone&&status==='running')stop(elapsed())
      })
      startTime=performance.now()
      controls('running')
      keepAwake()
      scrollTop()
      frame=requestAnimationFrame(tick)
    }
  }
  function pause(){if(!closed&&status==='running')stop(elapsed())}
  const visibility=()=>{if(document.hidden)pause()}
  const cleanup=()=>{
    if(closed)return
    closed=true
    suspend()
    cancelAnimationFrame(guideFrame)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pagehide',pause)
    root.remove()
  }
  function returnPanel(){
    cancelAnimationFrame(guideFrame)
    if(panel==='audio')stopSound()
    const focusTarget=panel==='audio'?audioButton:find('help')
    panel=''
    sub.replaceChildren()
    sub.hidden=true
    main.hidden=false
    updateSound()
    focusTarget.focus({preventScroll:true})
    scrollTop()
  }
  function showPanel(name){
    pause()
    if(status==='finished')return
    main.hidden=true
    sub.hidden=false
    panel=name
    error.textContent=''
    if(name==='audio'){
      pickSound(sub,kind,returnPanel)
    }else{
      slide=status==='paused'&&kind==='move'?Math.min(3,1+Math.floor(stored*3/seconds)):0
      showGuide()
    }
    scrollTop()
  }
  function showGuide(){
    cancelAnimationFrame(guideFrame)
    const entries=stepsFor(kind,mode,theme)
    const [title,tip]=entries[slide]
    const end=slide===entries.length-1
    sub.innerHTML=`<div class="pr-top"><span>Как делать · ${slide+1} из ${entries.length}</span>
      <button type="button" class="pr-close" aria-label="Вернуться к практике">${icon('x')}</button></div>
      <div class="pr-mini">${picture(kind,mode)}</div>
      <div class="pr-guide-text" aria-live="polite">
        <h2>${title}</h2><p>${tip}</p>
      </div>
      <div class="pr-pages" aria-label="Шаги">${entries.map((step,n)=>`<button aria-label="${step[0]}" data-slide="${n}" aria-pressed="${n===slide}"><span></span></button>`).join('')}</div>
      <div class="pr-guide-nav"><button type="button" class="pr-back">${slide===0?'Закрыть':'Назад'}</button>
      <button type="button" class="pr-next">${end?'К практике':'Дальше'}</button></div>`
    sub.querySelector('.pr-close').onclick=returnPanel
    const openStep=n=>{slide=n;showGuide();scrollTop()}
    sub.querySelector('.pr-back').onclick=()=>slide===0?returnPanel():openStep(slide-1)
    sub.querySelector('.pr-next').onclick=()=>end?returnPanel():openStep(slide+1)
    sub.querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>openStep(Number(b.dataset.slide)))
    const art=sub.querySelector('svg.pr-illustration')
    const movement=kind==='move'&&slide>0
    const breath=kind==='breathe'&&(slide===1||slide===2)
    if(!movement&&!breath)return
    const start=performance.now()
    const show=()=>{
      if(closed||panel!=='help')return
      const t=(performance.now()-start)/1000
      if(movement)paintMovement(art,mode,slide-1,reduced.matches ? .8 : (1-Math.cos(t*Math.PI/2.5))/2)
      if(breath){
        const position=Math.min(t,4)
        const swell=breathAt(position+(slide===2?4:0)).swell
        drawFlower(art,reduced.matches?(slide===1?1:.1):swell,'')
        if(position===4)return
      }
      if(!reduced.matches)guideFrame=requestAnimationFrame(show)
    }
    show()
  }
  find('modes')?.addEventListener('click',event=>{
    const button=event.target.closest('button[data-mode]')
    if(!button||status!=='ready')return
    mode=button.dataset.mode
    try{localStorage.setItem(moveStore,mode)}catch{}
    find('modes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    find('picture').innerHTML=picture(kind,mode)
    svg=find('illustration')
    controls('ready')
  })
  find('durations').addEventListener('click',event=>{
    const b=event.target.closest('button[data-pr-seconds]')
    if(!b||status!=='ready')return
    seconds=Number(b.dataset.prSeconds)
    for(const option of find('durations').children)option.setAttribute('aria-pressed',String(option===b))
  })
  main.querySelector('.pr-close').onclick=()=>{cleanup();onClose()}
  find('help')?.addEventListener('click',()=>showPanel('help'))
  audioButton.onclick=()=>showPanel('audio')
  primary.onclick=action
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',pause)
  controls('ready')
  return cleanup
}
