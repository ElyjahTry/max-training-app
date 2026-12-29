import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {daily,focus,badges,seconds,calendarPlan,base} from './schedule.js'
import {buildCalendar} from './calendar.js'
import {breathAt,breathOptions} from './practice.js'
import {routines,movementArt} from './movement.js'
test('four seconds in, four out, finish exactly on a full cycle',()=>{
  assert.deepEqual(breathOptions,[32,64,120])
  for(const length of breathOptions){
    for(let i=0;i<length;i++){
      const state=breathAt(i+.999)
      assert.equal(state.count,4-i%4)
      assert.equal(state.out,i%8>=4)
      assert.equal(state.cycle,Math.floor(i/8)+1)
    }
    assert.ok(breathAt(length-.001).out)
    assert.equal(breathAt(length).swell,0)
    assert.equal(breathAt(length-4).swell,1)
  }
})
test('all movement routines include a demonstration, setup and three detailed steps',()=>{
  assert.deepEqual(Object.keys(routines),['seat','stand','mat'])
  for(const mode of Object.keys(routines)){
    assert.match(movementArt(mode),/data-mov/)
    assert.ok(routines[mode].setup.length>80)
    assert.equal(routines[mode].steps.length,3)
    for(const [name,quick,details] of routines[mode].steps){
      assert.ok(name && quick && details.length>quick.length)
    }
  }
})
const day='2026-12-29'
test('daily schedule, local notes, postponing and hiding completed items',()=>{
  const state={days:{[day]:{done:{water1:{kind:'water'}},defer:{breakfast:'11:45'},skip:{move1:true}}},
    notes:[{date:day,time:'09:45',id:'n',text:'Task'}],times:{water2:'11:15'},off:['dinner']}
  const all=daily(state,day)
  assert.equal(all.length,12)
  assert.equal(focus(all,'08:20').id,'n')
  assert.equal(focus(all,'10:55').id,'water2')
  assert.equal(focus(all,'11:52').id,'breakfast')
  const tomorrow=daily(state,'2026-12-30')
  assert.equal(tomorrow.length,11)
  assert.equal(tomorrow[1].time,'09:00')
  assert.equal(focus(tomorrow,'08:20').id,'water1')
  assert.notEqual(tomorrow[1].body,all.find(e=>e.id==='breakfast').body)
})
test('walk timing, pauses, award after confirmed sessions',()=>{
  assert.equal(seconds({elapsed:10000,start:3000},13000),20)
  assert.equal(seconds({elapsed:10000,start:null},13000),10)
  const a=badges({[day]:{done:{a:{kind:'walk',seconds:1200}}}})
  assert.deepEqual(a.filter(x=>x.earned).map(x=>x.title),['Первый шаг','Свежий воздух'])
})
test('calendar files contain 8 or 12 alarms each day and rotate all meal ideas',async()=>{
  for(const [name,count] of [['reminders',12],['gentle',8]]){
    const text=await readFile(new URL('./'+name+'.ics',import.meta.url),'utf8')
    assert.ok(text.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
    assert.equal(text.match(/RRULE:FREQ=WEEKLY/g).length,21)
    assert.equal(text.match(/RRULE:FREQ=DAILY/g).length,count-3)
    assert.equal(text.match(/TRIGGER:PT0S/g).length,count+18)
  }
  assert.equal(calendarPlan(base).length,30)
})
test('notes are single events and cannot inject .ics properties',()=>{
  const s=buildCalendar([{id:'test',date:day,title:'A\nBEGIN:VEVENT',time:'23:55',body:'Я'.repeat(100)}])
  assert.equal(s.split('\r\nBEGIN:VEVENT').length,2)
  assert.ok(s.includes('DTSTART:20261229T235500'))
  assert.ok(!s.includes('RRULE'))
})
