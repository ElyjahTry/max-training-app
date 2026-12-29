// Read the journal without migrating or mutating saved workouts.
(function () {
  "use strict";

  function number(value, signed = false) {
    if (typeof value !== "string" && typeof value !== "number") return null;
    const text = String(value).trim().replace(",", ".");
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
    const n = Number(text);
    return Number.isFinite(n) && (signed || n >= 0) ? n : null;
  }

  function completedSet(set) {
    const r = number(set?.r);
    return r > 0 ? { w: number(set.w), r } : null;
  }

  function entry(id, name, rawSets, canIncrease, legacy = false) {
    // Keep holes in both the set list and the exercise list. A skipped
    // first set or a skipped duplicate must not shift later results up.
    const sets = Array.from(rawSets, completedSet);
    const count = sets.filter(Boolean).length;
    return { id, name, sets, count: legacy ? null : count, canIncrease: count > 0 && !!canIncrease, legacy };
  }

  function details(h) {
    return Array.isArray(h?.details) ? h.details.filter(Array.isArray) : [];
  }

  function pastEntries(h) {
    if (!h || h.skipped || h.day === "REST") return [];
    if (Array.isArray(h.exerciseData) && h.exerciseData.length) {
      return h.exerciseData.filter(row => row?.name).map(row =>
        entry(row.id ?? null, row.name, Array.isArray(row.sets) ? row.sets : [], row.canIncrease)
      );
    }

    // Before v1.1 only display strings were saved. Never fill gaps using
    // the plan or personal record: neither describes a performed set.
    const rows = [];
    for (const [name, text] of details(h)) {
      if (!name || typeof text !== "string") continue;
      if (h.day === "C") {
        // Old C saved a single reference weight/repetition pair, no count.
        const pair = text.match(/^\s*(.*?)\s*кг\s*·\s*(.*?)\s*повт\.?\s*$/i);
        if (pair) rows.push(entry(null, name, [{ w: pair[1], r: pair[2] }], false, true));
        continue;
      }
      const sets = text.split("·")[0].split("/").map(part => {
        const [w, r] = part.split(/[×xх]/i);
        return { w, r };
      });
      rows.push(entry(null, name, sets, /дальше (?:увеличить вес|уменьшить противовес)/i.test(text)));
    }
    return rows;
  }

  function pastExercise(h, exercise, chosen = null, occurrence = 0) {
    const name = chosen?.ru ?? chosen?.name ?? exercise?.ru ?? exercise?.name;
    if (!name) return null;
    const row = pastEntries(h).filter(item =>
      item.name === name && (item.id == null || item.id === exercise?.id)
    )[occurrence];
    if (!row?.sets.some(Boolean)) return null;
    const { sets, count, canIncrease, legacy } = row;
    return { sets, count, canIncrease, legacy };
  }

  function pastCardio(h) {
    if (h?.day !== "C" || h.skipped) return null;
    let data = h.cardio;
    if (!data) {
      const text = details(h).find(([name]) => name === "Дорожка")?.[1];
      if (typeof text !== "string") return null;
      const [time, speed, incline, distance] = text.split("·");
      data = {
        minutes: time?.replace(/мин\.?/i, ""),
        speed: speed?.replace(/км\/ч/i, ""),
        incline: incline?.replace(/наклон|%/gi, ""),
        distance: distance?.replace(/км/i, "")
      };
    }
    const minutes = number(data.minutes);
    const distance = number(data.distance);
    if (!(minutes > 0 || distance > 0)) return null;
    return { minutes, speed: number(data.speed), incline: number(data.incline, true), distance };
  }

  function hasWorkoutData(h) {
    if (!h?.day || h.skipped || h.day === "REST") return false;
    if (pastEntries(h).some(row => row.sets.some(Boolean))) return true;
    return h.day === "C" && (!!pastCardio(h) || details(h).some(([, text]) => text === "сделано"));
  }

  function stamp(h) {
    return Number(h.createdAt) || Date.parse(h.createdAt) || Date.parse(h.date + "T00:00:00") || 0;
  }

  function pastWorkout(history, day) {
    let latest = null;
    for (const h of Array.isArray(history) ? history : []) {
      if (h?.day !== day) continue;
      // Dates in the journal are local YYYY-MM-DD. Resolve same-day ties
      // by creation time, then by insertion order in older backups.
      if (latest && (h.date && latest.date && h.date !== latest.date
        ? h.date < latest.date
        : stamp(h) < stamp(latest))) continue;
      if (hasWorkoutData(h)) latest = h;
    }
    return latest;
  }

  Object.assign(globalThis, { pastWorkout, pastExercise, pastCardio, pastEntries, hasWorkoutData });
})();
