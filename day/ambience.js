// Use a single user-activated Web Audio context. Only one sound can play at a time.
import {icon} from './glyphs.js'
const tracks={
  rain:['Дождь','cloud-rain','Капли на крыше'],
  sea:['Море','waves','Волны на песке'],
  forest:['Лес','tree-pine','Листья и птицы'],
  none:['Тишина','volume-x','Без звука']
}
const prefs='ritm.ambience.v1'
let context
let current
let revision=0
let volume=52
const selected={relax:'sea',breathe:'none',move:'none',meditate:'none'}
try{
  const settings=JSON.parse(localStorage.getItem(prefs))
  if(Number.isFinite(settings?.volume))volume=Math.max(0,Math.min(100,settings.volume))
  for(const key of Object.keys(selected)){
    const value=settings?.selected?.[key]
    if(Object.hasOwn(tracks,value)&&!(key==='relax'&&value==='none'))selected[key]=value
  }
}catch{ /* The player also works without storage. */ }
function save(){
  try{localStorage.setItem(prefs,JSON.stringify({selected,volume}))}catch{}
}
const level=()=>Math.pow(volume/100,1.3)
export function stopSound(){
  revision++
  if(!current)return
  const {source,gain,media}=current
  current=null
  if(media){
    media.pause()
    media.removeAttribute('src')
    media.load()
    return
  }
  const t=context.currentTime
  gain.gain.cancelScheduledValues(t)
  gain.gain.setTargetAtTime(0,t,.045)
  try{source.stop(t+.26)}catch{}
}
const buffers=new Map()
async function load(track){
  if(!buffers.has(track)){
    const loading=fetch('./'+track+'.mp3').then(r=>{
      if(!r.ok)throw Error('Missing audio')
      return r.arrayBuffer()
    }).then(data=>context.decodeAudioData(data))
    buffers.set(track,loading)
    loading.catch(()=>buffers.delete(track))
  }
  return buffers.get(track)
}
export async function playSound(kind,fail){
  const track=selected[kind]
  if(current?.track===track&&(current.media?!current.media.paused:context.state==='running'))return
  stopSound()
  if(track==='none'||document.hidden)return
  const id=revision
  try{
    const Engine=window.AudioContext||window.webkitAudioContext
    if(!Engine){
      const media=new Audio('./'+track+'.mp3')
      media.loop=true
      media.volume=level()
      media.muted=!volume
      current={media,track}
      await media.play()
      return
    }
    if(!context||context.state==='closed')context=new Engine()
    // Start the resume call inside the tap event for Safari.
    const ready=context.state==='running'?Promise.resolve():context.resume()
    const [buffer]=await Promise.all([load(track),ready])
    if(revision!==id||document.hidden)return
    const source=context.createBufferSource(),gain=context.createGain()
    const t=context.currentTime
    source.buffer=buffer
    source.loop=true
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(level(),t+.45)
    source.connect(gain);gain.connect(context.destination)
    source.onended=()=>{source.disconnect();gain.disconnect()}
    source.start()
    current={source,gain,track}
  }catch{
    if(id===revision){
      stopSound()
      fail('Не удалось включить звук. Выбери фон ещё раз или продолжи в тишине.')
    }
  }
}
function setVolume(value){
  volume=Number(value)
  if(current?.media){
    current.media.volume=level()
    current.media.muted=!volume
  }else if(current){
    const t=context.currentTime
    current.gain.gain.cancelScheduledValues(t)
    current.gain.gain.setTargetAtTime(level(),t,.035)
  }
  save()
}
export const soundLabel=kind=>tracks[selected[kind]][0]
export const soundIcon=kind=>selected[kind]==='none'||volume===0?'volume-x':'volume-2'
export function pickSound(el,kind,done){
  const standalone=kind==='relax'
  el.innerHTML=`<div class="pr-top"><span>${standalone?'Звуки природы':'Фоновый звук'}</span>
    <button class="pr-close" aria-label="Вернуться к практике">${icon('x')}</button></div>
    <p class="pr-caption">Нажми на звук, чтобы послушать. Сохраним выбор для этой практики.</p>
    <div class="sound-list">${Object.entries(tracks).filter(([id])=>!standalone||id!=='none').map(([id,[label,glyph,hint]])=>`<button type="button" class="sound-option" data-sound="${id}">
        <span class="sound-glyph sound-${id}">${icon(glyph)}</span>
        <span>${label}<small>${hint}</small></span><span class="sound-tick">${icon('check')}</span>
      </button>`).join('')}</div>
    <label class="volume">${icon('volume-2',20)} Громкость <output>${volume}%</output>
      <input type="range" min="0" max="100" step="1" value="${volume}" aria-label="Громкость фона">
    </label>
    <p class="sound-error" role="status"></p>
    <button type="button" class="pr-primary">Готово</button>`
  const error=el.querySelector('.sound-error')
  const rows=el.querySelectorAll('[data-sound]')
  const sync=()=>{
    rows.forEach(b=>b.setAttribute('aria-pressed',String(selected[kind]===b.dataset.sound)))
    el.querySelector('.volume').hidden=selected[kind]==='none'
  }
  sync()
  const preview=()=>{error.textContent='';playSound(kind,msg=>error.textContent=msg)}
  for(const b of rows)b.onclick=()=>{selected[kind]=b.dataset.sound;save();sync();preview()}
  const slider=el.querySelector('input')
  slider.oninput=()=>{
    setVolume(slider.value)
    el.querySelector('output').textContent=volume+'%'
  }
  slider.onchange=()=>{if(!current)preview()}
  el.querySelector('.pr-primary').onclick=el.querySelector('.pr-close').onclick=done
}
if(typeof window!=='undefined'){
  window.addEventListener('pagehide',stopSound)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound()})
}
