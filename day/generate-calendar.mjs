// Run with Node 22+. Publish only the resulting reminders.ics alongside
// the app at https://training.everybodyloves.ru/day/reminders.ics.
import { writeFile } from 'node:fs/promises';
import { buildCalendar } from './calendar.js';
import { base, calendarPlan } from './schedule.js';

// The public subscription always starts on launch day, even on a rebuild.
// Only built-in recurring reminders belong here, never a user's local state.
process.env.TZ = 'UTC';
const launch = new Date('2026-12-21T00:00:00Z');
const events = calendarPlan(base);
const feed = buildCalendar(events, launch);
await writeFile(new URL('./reminders.ics', import.meta.url), feed);
// Group water breaks with stretches or breathing in the quieter feed.
const gentle = base.filter(e=>e.kind!=='water' && e.id!=='move2').map(e=>{
  if(e.kind==='move')return {...e,title:'Разминка и вода',body:'Сделай пару глотков воды и разомни плечи.'};
  if(e.kind==='breathe')return {...e,title:'Вода и минута дыхания',body:'Если хочется, выпей воды. Затем сделай несколько спокойных вдохов и выдохов.'};
  return e;
});
await writeFile(new URL('./gentle.ics', import.meta.url),buildCalendar(calendarPlan(gentle),launch));
console.log('Ритм · ежедневных напоминаний в reminders.ics —', base.length);
