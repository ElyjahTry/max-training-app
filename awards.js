// Uses the same history readers as the workout screen. No separate unlock state
// to migrate, export or reconcile after restoring an older backup.
function buildAwards(state) {
  const awards = [];
  function add(id, group, name, desc, current, goal, unit, detail = desc) {
    awards.push({ id, group, name, desc, current, goal, unit, detail, done: current >= goal });
  }

  const byDate = (a, b) => String(a.date).localeCompare(String(b.date))
    || (a.createdAt || 0) - (b.createdAt || 0);
  const history = (state.history || []).filter(Boolean).sort(byDate);
  const mornings = new Set((state.morningLog || []).filter(m => m?.date && m.done > 0).map(m => m.date));
  const weeks = new Set(), cardioDates = new Set(), repRecords = new Map();
  const cycle = ["A1", "C", "B1", "C", "A2", "C", "B2", "C"];
  let workouts = 0, inOrder = 0, bestCycle = 0, totalSets = 0, longestSeries = 0;
  let improvements = 0, longestWalk = 0, minutes = 0;
  let assistance = null, lat = 0, row = 0, rear = 0;

  for (const h of history) {
    if (!cycle.includes(h.day)) continue; // Rest days keep the sequence intact.
    if (!hasWorkoutData(h)) {
      inOrder = 0;
      continue;
    }
    workouts++;
    inOrder = h.day === cycle[inOrder] ? inOrder + 1 : Number(h.day === cycle[0]);
    bestCycle = Math.max(bestCycle, inOrder);
    // Monday-based calendar weeks. Use dates from the log, independent of DST.
    const day = Date.parse(h.date + "T00:00:00Z") / 86400000;
    if (Number.isFinite(day)) weeks.add(Math.floor((day + 3) / 7));
    if (h.day === "C") {
      if (h.date) cardioDates.add(h.date);
      const time = pastCardio(h)?.minutes || 0;
      longestWalk = Math.max(longestWalk, time);
      minutes += time;
    }

    const sessionBests = new Map();
    for (const entry of pastEntries(h)) {
      // Older C sessions only stored a working weight and rep target.
      if (!entry.count) continue;
      totalSets += entry.count;
      longestSeries = Math.max(longestSeries, entry.count);
      const customId = String(entry.id).startsWith("custom-") ? entry.id : null;
      for (const set of entry.sets) {
        if (!set || !Number.isFinite(set.w) || set.w < 0 || !(set.r > 0)) continue;
        const key = JSON.stringify([h.day, customId, entry.name, set.w]);
        sessionBests.set(key, Math.max(sessionBests.get(key) || 0, set.r));
        // A2 and B2 reuse IDs from the base plan for other movements. Old
        // state.bests includes substitutions, so use the recorded exercise name.
        if (customId) continue;
        switch (entry.name) {
          case "Подтягивания — гравитрон": assistance = Math.min(assistance ?? set.w, set.w); break;
          case "Вертикальная тяга": lat = Math.max(lat, set.w); break;
          case "Горизонтальная тяга": row = Math.max(row, set.w); break;
          case "Обратная бабочка": rear = Math.max(rear, set.w); break;
        }
      }
    }
    let improved = false;
    for (const [key, reps] of sessionBests) {
      const best = repRecords.get(key);
      if (best !== undefined && reps > best) improved = true;
      repRecords.set(key, Math.max(best || 0, reps));
    }
    if (improved) improvements++;
  }

  let previousWeek, streak = 0, bestStreak = 0;
  for (const week of [...weeks].sort((a, b) => a - b)) {
    streak = week === previousWeek + 1 ? streak + 1 : 1;
    bestStreak = Math.max(streak, bestStreak);
    previousWeek = week;
  }

  for (const [goal, name] of [[1, "Первый шаг"], [5, "Вошёл во вкус"], [10, "Десятка"],
    [25, "Четверть сотни"], [50, "Полтинник"], [75, "Машина"], [100, "Сотня"]]) {
    add("sessions-" + goal, "Ритм", name, goal === 1 ? "Первая тренировка в журнале" : goal + " тренировок в зале",
      workouts, goal, "трен.", "Считаются силовые тренировки и дни C с записанным результатом.");
  }
  add("cycle", "Ритм", "Полный круг", "Пройти цикл по порядку", bestCycle, cycle.length, "трен.",
    cycle.join(" → ") + ". Дни отдыха не прерывают цепочку. Сохраняется лучшая серия.");
  add("weeks-4", "Ритм", "Месяц в ритме", "Тренировки 4 недели подряд", bestStreak, 4, "нед.",
    "Хотя бы одна тренировка в каждую из четырёх недель подряд. Неделя начинается в понедельник.");
  add("activity-20", "Ритм", "Стабильность", "20 тренировок и утренних комплексов в сумме",
    workouts + mornings.size, 20, "зап.", "Каждая тренировка приносит одно очко. За утренний комплекс добавляется ещё одно в день.");
  for (const goal of [7, 30]) {
    add("morning-" + goal, "Ритм", "Утро × " + goal, "Утренний комплекс в " + goal + " разных дней",
      mornings.size, goal, "дн.", "Достаточно отметить одно упражнение и сохранить утро. Дни можно пропускать.");
  }

  add("series-3", "Подходы", "Тройка", "3 подхода в одном упражнении", longestSeries, 3, "подх.",
    "Засчитываются подходы одного упражнения за одну тренировку, если записаны повторы.");
  for (const [goal, name] of [[100, "Первая сотня"], [500, "Пять сотен"], [1000, "Тысяча подходов"]]) {
    add("sets-" + goal, "Подходы", name, goal + " подходов с повторами", totalSets, goal, "подх.",
      "Считаются подходы с записанными повторами, в том числе без веса. В старых записях C число подходов не сохранялось.");
  }
  const recordRule = "Больше повторов за подход, чем в любой предыдущей тренировке того же типа. Сравниваются одинаковые упражнения и вес. За тренировку можно получить одно очко.";
  add("reps-1", "Подходы", "Плюс повтор", "Побить свой рекорд повторов с тем же весом", improvements, 1, "трен.", recordRule);
  add("reps-10", "Подходы", "Новый максимум", "10 тренировок с рекордом повторов", improvements, 10, "трен.", recordRule);

  const bestPull = assistance === null ? "Подтягиваний пока нет." : "Лучший противовес — " + assistance + " кг.";
  for (const [target, name] of [[23, "23 Club"], [18, "18 кг"], [0, "Без помощи"]]) {
    const desc = target ? "Снять " + (32 - target) + " кг помощи гравитрона" : "Подтягивания без противовеса";
    add("pullup-" + target, "Сила", name, desc, Math.max(0, 32 - (assistance ?? 32)), 32 - target, "кг",
      bestPull + " Цель — " + target + " кг" + (target ? " или меньше" : "") + ". Шкала показывает, сколько помощи снято с исходных 32 кг.");
  }
  for (const goal of [40, 50]) {
    add("rows-" + goal, "Сила", "Тягач " + goal + "/" + goal, "Обе тяги по " + goal + " кг", Math.min(lat, row), goal, "кг",
      "Вертикальная тяга — " + lat + " кг, горизонтальная — " + row + " кг. Учитывается меньший из двух рекордов.");
  }
  for (const goal of [23, 30]) {
    add("rear-" + goal, "Сила", goal === 23 ? "Задняя дельта" : "Задняя дельта 30+", "Обратная бабочка с весом " + goal + " кг", rear, goal, "кг");
  }

  add("cardio-3", "Кардио", "Кардио вошло", "Записать 3 дня C", cardioDates.size, 3, "дн.");
  add("cardio-10", "Кардио", "На автомате", "Записать 10 дней C", cardioDates.size, 10, "дн.");
  add("walk-40", "Кардио", "Длинная дорожка", "40 минут на дорожке за раз", longestWalk, 40, "мин");
  add("walk-300", "Кардио", "Пять часов", "300 минут на дорожке в сумме", Math.round(minutes * 100) / 100, 300, "мин");

  const measurements = (state.measurements || []).filter(Boolean).sort(byDate);
  for (const [field, name, unit] of [["waist", "Талия", "см"], ["weight", "Вес", "кг"]]) {
    const values = measurements.map(m => Number(String(m[field]).replace(",", "."))).filter(n => Number.isFinite(n) && n > 0);
    const lowest = values.reduce((min, n) => Math.min(min, n), values[0]);
    const drop = values.length ? Math.round((values[0] - lowest) * 100) / 100 : 0;
    for (const goal of [2, 5]) {
      add(field + "-" + goal, "Замеры", name + " −" + goal, "Минус " + goal + " " + unit + " от первого замера", drop, goal, unit,
        "Сравниваются первый и минимальный замеры. Уже открытая ачивка сохраняется при колебаниях.");
    }
  }
  return awards;
}
