const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const context = vm.createContext({});
for (const file of ["history.js", "awards.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, {filename: file});
}
function collect(state) {
  const before = JSON.stringify(state);
  const rows = context.buildAwards(state);
  assert.equal(JSON.stringify(state), before, "buildAwards must leave the journal intact");
  assert.equal(new Set(rows.map(a => a.id)).size, rows.length);
  for (const a of rows) {
    assert.ok(a.name && a.detail && a.desc && a.id && a.unit && a.group);
    assert.ok(Number.isFinite(a.current) && a.current >= 0 && a.goal > 0);
    assert.equal(a.done, a.current >= a.goal);
  }
  return Object.fromEntries(rows.map(a => [a.id, a]));
}
const base = "2026-12-01";
const entry = (id, name, ...weights) => ({id, name, sets:weights.map(w => ({w, r:"10"}))});
const strength = (day = "A1", ...exerciseData) => ({day, date:base, exerciseData});
const session = (day, date = base) => day === "C"
  ? {day, date, details:[["Дорожка", "20 мин · 5 км/ч · наклон 5% · 1,5 км"]]}
  : {day, date, details:[["Молотки", "8×10"]]};

test("No credit for defaults, empty saves, skipped days, rest, drafts or missing reps", () => {
  const history = [
    {day:"C", skipped:true, details:[["Дорожка","50 мин"]]},
    {day:"REST", completion:100, details:[["Фокус","восстановление"]]},
    {day:"A1", completion:100, details:[["Молотки","не записано"],["Обратная бабочка","23×—"]]},
    {day:"C", details:[["Жим ногами", "50 кг · — повт."],["Дорожка", "— мин · 4 км/ч · наклон 1%"]]},
    strength("B1", {name:"Подтягивания — гравитрон",id:"pullup",sets:[null, {w:""}, {w:0,r:0}]}),
    {day:"A2",skipped:true,details:[["Вертикальная тяга","60×12"]]},
  ];
  const a = collect({history, bests:{rear:100, lat:50, row:50, pullup:0}, morningLog:[{date:base,done:0}], workoutDrafts:{A1:session("A1")}});
  assert.ok(Object.values(a).every(x => x.current === 0 && !x.done));
  assert.deepEqual(Object.keys(collect({})), Object.keys(a));
});

test("No double counting C, old C references, rest days or repeated morning saves", () => {
  const history = [session("C"), session("C"), {day:"REST"}, session("A1"),
    {day:"C",date:"2026-12-02",details:[["Жим ногами","50 кг · 10 повт."]]},
    {day:"C",date:"2026-12-03",details:[["Обратные скручивания", "сделано"]]}];
  const a = collect({history, morningLog:[{date:base,done:2},{date:base,done:3},{date:"2026-12-02",done:0}]});
  assert.equal(a["sessions-1"].current,5);
  assert.equal(a["sets-100"].current,1);
  assert.equal(a["morning-7"].current,1);
  assert.equal(a["activity-20"].current,6);
  assert.equal(a["cardio-3"].current,3);
  assert.equal(a["walk-40"].current,20);
  assert.equal(a["walk-300"].current,40);
});

test("Structured C and legacy strength support decimal commas, holes and bodyweight", () => {
  const history = [
    {day:"C",date:base,exerciseData:[entry("legpress","Жим ногами",20,22.5,25)],cardio:{minutes:"40,5"},details:[["Дорожка","75 мин"]]},
    {day:"A1",date:base,details:[["Обратная бабочка","23,5×10 / 45×— / —×9 · дальше увеличить вес"],["Подтягивания — гравитрон","18×12 / 0×2"]]},
    strength("A1",{name:"Молотки",sets:[null,{r:0,w:15},{r:3,w:0},{r:1}]}),
  ];
  const a = collect({history});
  assert.equal(a["sets-100"].current,9);
  assert.equal(a["series-3"].current,3);
  assert.equal(a["walk-40"].current,40.5);
  assert.equal(a["rear-23"].current,23.5);
  assert.ok(a["pullup-0"].done);
});

test("Do not assign equipment milestones on the strength of an alternate exercise ID", () => {
  const history = [
    strength("B2",entry("rear","Face Pull",55),entry("pullup","Вертикальная тяга в блоке",0)),
    strength("A2",entry("lat","Тяга с упором грудью",90),entry("row","Вертикальная тяга безопасным хватом",70)),
    strength("A1",entry("custom-4","Обратная бабочка",99),entry("pullup","Подтягивания — гравитрон",28,23,24)),
    strength("A1",entry("lat","Вертикальная тяга",50),entry("row","Горизонтальная тяга",39,40))
  ];
  const a = collect({history,bests:{pullup:0,row:70,lat:90,rear:99}});
  assert.equal(a["rear-23"].current,0);
  assert.equal(a["rows-40"].current,40);
  assert.equal(a["rows-50"].done,false);
  assert.equal(a["pullup-23"].done,true);
  assert.equal(a["pullup-18"].done,false);
});

test("Rep records compare distinct sessions, same type, exercise, weight and best observed reps", () => {
  const run = (date, day, w, reps, name="Молотки") => ({
    date, day, exerciseData:[{name,id:"hammer",sets:reps.map(r => ({w,r}))}]
  });
  const history = [
    run("2026-11-01","A1","8,5",[8,9,10]), run("2026-11-02","A2",8.5,[13]), run("2026-11-03","A1",9,[11]),
    run("2026-11-04","A1",8.5,[12],"Сгибания"), run("2026-11-05","A1",8.5,[8,9]), run("2026-11-06","A1",8.5,[10]),
    run("2026-11-07","A1",8.5,[11,12]), run("2026-11-08","A1",8.5,[11,11]),
    run("2026-11-09","A1",8.5,[13,14])
  ];
  assert.equal(collect({history:history.slice(0,6)})["reps-1"].current,0);
  assert.equal(collect({history:history.reverse()})["reps-10"].current,2);
});

test("Full cycles must be in order, rest is fine, a skipped C interrupts the cycle", () => {
  const history = ["A1","C","B1","C","A2","C","B2","C"].map((day, i) => ({...session(day),createdAt:i+1}));
  assert.equal(collect({history:Array(8).fill(session("A1"))}).cycle.done,false);
  assert.equal(collect({history:[...history.slice(0,5),{day:"C",date:base,createdAt:5.5,skipped:true},...history.slice(5)]}).cycle.current,5);
  assert.ok(collect({history:[...history.reverse(),{day:"REST",date:base,createdAt:4.5}]}).cycle.done);
});

test("Calendar weeks cross year boundaries and the longest chain is retained", () => {
  const dates = ["2026-12-20", "2026-12-21", "2026-12-27","2027-01-01","2027-01-04","2027-01-18"];
  const a = collect({history:dates.map(d => session("C",d))});
  assert.equal(a["weeks-4"].current,4);
});

test("Measurements use independent valid baselines and historical minima", () => {
  const a = collect({measurements:[
    {date:"2026-11-15",weight:"70,1", waist:"80,1"},{date:"2026-11-01",weight:"75,1"},
    {date:"2026-11-03",weight:"", waist:"82,1"},{date:"2026-11-20",weight:"80",waist:"84"},
    {date:"2026-11-18",weight:"0",waist:""}
  ]});
  assert.equal(a["waist-2"].current,2);
  assert.equal(a["weight-5"].current,5);
});
