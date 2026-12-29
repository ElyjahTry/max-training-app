"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
require("../history.js");

const pull = { id: "pullup", ru: "Подтягивания — гравитрон" };
const lat = { id: "lat", ru: "Вертикальная тяга" };
const leg = { id: "legpress", name: "Жим ногами" };
const row = (exercise, sets, canIncrease = false) => ({
  id: exercise.id, name: exercise.ru || exercise.name, sets, canIncrease
});
const journal = (date, ...exerciseData) => ({ day: "A1", date, exerciseData });
const recent = journal("2026-12-24", row(pull, [{ w: "23", r: "8" }]));
const old = journal("2026-11-08", row(pull, [{ w: "18", r: "10" }]), row(lat, [{ w: "40", r: "12" }]));

test("exact plan day, independent of order, skipped, empty or rest log entries", () => {
  const history = [
    { ...recent, date: "2026-12-29", day: "A2" },
    { ...recent, date: "2026-12-28", day: "B1" },
    { ...recent, date: "2026-12-28", day: "REST" },
    { ...recent, date: "2026-12-27", skipped: true },
    { date: "2026-12-26", day: "A1", completion: 100, details: [[lat.ru, "не записано"]] },
    journal("2026-12-25", row(pull, [{ w: "32" }])),
    recent, old
  ];
  assert.equal(pastWorkout(history, "A1"), recent);
  assert.equal(pastWorkout(history, "REST"), null);
  assert.equal(pastWorkout(history, "C"), null);
  assert.equal(pastExercise(pastWorkout(history, "A1"), lat), null);
  assert.equal(pastExercise(pastWorkout(history, "A1"), pull).sets[0].w, 23);
});

test("same date uses creation time and older backups use insertion order", () => {
  const first = { ...recent, createdAt: 1798100400000 };
  const second = { ...recent, createdAt: 1798114800000 };
  const other = { ...recent };
  assert.equal(pastWorkout([second, first], "A1"), second);
  assert.equal(pastWorkout([first, second], "A1"), second);
  assert.equal(pastWorkout([recent, other], "A1"), other);
  assert.equal(pastWorkout([{ ...first, date: undefined }, second], "A1"), second);
});

test("raw indexes, comma decimals, zero counterweight, reps without a weight", () => {
  const h = journal("2026-12-12", row(pull, [
    , { w: 0, r: "8" }, { w: "18,5", r: 12 }, { w: "15", r: "" }, { w: "", r: "10" },
    null, { w: "20", r: 0 }, { r: "-1" }, { r: "0" }, { r: "ten" }, { w: "   ", r: "6" }
  ], true));
  assert.deepEqual(pastExercise(h, pull), {
    count: 4, canIncrease: true, legacy: false,
    sets: [null, { w: 0, r: 8 }, { w: 18.5, r: 12 }, null, { w: null, r: 10 },
      null, null, null, null, null, { w: null, r: 6 }]
  });
});

test("an alternative cannot borrow sets from another exercise with its name or base id", () => {
  const alternate = { ru: lat.ru };
  const h = journal("2026-12-15",
    row(lat, [{ w: 40, r: 10 }]),
    row({ ...pull, ru: alternate.ru }, [{ w: 32, r: 11 }], true)
  );
  assert.equal(pastExercise(h, pull), null);
  assert.equal(pastExercise(h, pull, alternate).sets[0].w, 32);
  assert.equal(pastExercise(h, lat).sets[0].w, 40);
  assert.equal(pastExercise(h, lat).canIncrease, false);
  assert.equal(pastExercise(h, pull, { ru: lat.ru + " в блоке" }), null);
});

test("custom exercises and duplicate blocks preserve their separate slots", () => {
  const custom = { id: "custom-11", ru: lat.ru, custom: true };
  const h = journal("2026-12-01",
    row(custom, []), row(lat, [{ w: 40, r: 12 }]), row(custom, [{ w: 20, r: "8" }])
  );
  assert.equal(pastExercise(h, custom), null);
  assert.equal(pastExercise(h, custom, null, 1).sets[0].w, 20);
  assert.equal(pastExercise(h, custom, null, 2), null);
  assert.equal(pastExercise(h, { ...custom, id: "custom-12" }), null);
  assert.deepEqual(pastEntries(h).map(x => x.count), [0, 1, 1]);
});

test("structured history takes precedence over a stale rendered summary", () => {
  const h = journal("2026-12-01", row(pull, []));
  h.details = [[pull.ru, "18×10"]];
  assert.equal(hasWorkoutData(h), false);
  assert.equal(pastExercise(h, pull), null);
});

test("v1.0 display rows retain gaps, duplicate names, notes and Russian decimals", () => {
  const h = { day: "A1", date: "2026-11-10", details: [
    [lat.ru, "не записано"],
    [lat.ru, "32,5×10 / 35×— / —×8 / ×6 / 0×9 · дальше увеличить вес"],
    [pull.ru, "12x8 / 11х9 · дальше уменьшить противовес"]
  ] };
  assert.equal(pastWorkout([h], "A1"), h);
  assert.equal(pastExercise(h, lat), null);
  assert.deepEqual(pastExercise(h, lat, null, 1), {
    sets: [{ w: 32.5, r: 10 }, null, { w: null, r: 8 }, { w: null, r: 6 }, { w: 0, r: 9 }],
    count: 4, canIncrease: true, legacy: false
  });
  assert.equal(pastExercise(h, pull).count, 2);
  assert.equal(pastExercise(h, pull).canIncrease, true);
});

test("old C only provides an exercise reference, not a fictional set count", () => {
  const h = { day: "C", details: [
    ["Наружная ротация плеча", "— кг · — повт."],
    [leg.name, "62,5 кг · 12 повт."],
    ["Дорожка", "— мин · — км/ч · наклон —%"]
  ] };
  assert.equal(pastWorkout([h], "C"), h);
  assert.deepEqual(pastExercise(h, leg), {
    sets: [{ w: 62.5, r: 12 }], count: null, canIncrease: false, legacy: true
  });
  assert.equal(pastExercise(h, { name: h.details[0][0] }), null);
  assert.equal(pastCardio(h), null);
  assert.equal(pastEntries(h).length, 2);
});

test("new C preserves individual set positions and structured treadmill data", () => {
  const h = { day: "C",
    exerciseData: [row(leg, [{ w: 60, r: "12" }, null, { w: "65", r: "8" }])],
    cardio: { minutes: "35", incline: 0, distance: "3,2", speed: "5.5" },
    details: [["Дорожка", "15 мин · 4 км/ч · наклон 1%"]]
  };
  assert.equal(pastExercise(h, leg).count, 2);
  assert.equal(pastExercise(h, leg).sets[1], null);
  assert.deepEqual(pastCardio(h), { minutes: 35, incline: 0, distance: 3.2, speed: 5.5 });
});

test("treadmill-only workouts support both v1.0 and v1.1 details", () => {
  const h = { day: "C", details: [["Дорожка", "40 мин · 5,7 км/ч · наклон 0%"]] };
  assert.equal(hasWorkoutData(h), true);
  assert.deepEqual(pastCardio(h), { minutes: 40, incline: 0, distance: null, speed: 5.7 });
  h.details[0][1] = "30 мин · 6 км/ч · наклон 1,5% · 3 км";
  assert.deepEqual(pastCardio(h), { minutes: 30, incline: 1.5, distance: 3, speed: 6 });
  assert.equal(pastCardio({ ...h, skipped: true }), null);
  assert.equal(pastCardio({ ...h, day: "A1" }), null);
});

test("incomplete or malformed data cannot produce phantom results", () => {
  for (const h of [null, {}, false, { day: "C", details: [null, {}, [], ["Дорожка", null]] },
    { day: "C", cardio: { speed: 4, incline: 1 } },
    { day: "A1", exerciseData: [null, { name: "X", sets: [{ r: false }, { r: "Infinity" }] }] },
    { day: "C", details: [[leg.name, "50 кг · — повт."], ["Дорожка", "0 мин · 5 км/ч · наклон 0% · 0 км"]] }
  ]) {
    assert.equal(hasWorkoutData(h), false);
    assert.equal(pastExercise(h, leg), null);
    assert.equal(pastCardio(h), null);
  }
  assert.equal(pastWorkout(null, "C"), null);
  assert.equal(hasWorkoutData({ day: "C", details: [["Скручивания", "сделано"]] }), true);
});

test("reading or editing returned hints never mutates the saved journal", () => {
  const history = [old, recent];
  const original = structuredClone(history);
  const hint = pastExercise(pastWorkout(history, "A1"), pull);
  hint.sets[0].w = 999;
  assert.deepEqual(history, original);
});
