// All candidate times are local minutes on the device. Nothing is persisted here.
const clock = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
const minutes = s => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s) ? +s.slice(0, 2) * 60 + +s.slice(3) : NaN;

// Approximate sunrise and sunset from NOAA's General Solar Position Calculations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function sunlight(lat, lon, day, offset) {
  const y = +day.slice(0, 4), jan = Date.UTC(y, 0, 1);
  const g = 2 * Math.PI * (Date.parse(day + 'T00:00:00Z') - jan) / (Date.UTC(y + 1, 0, 1) - jan);
  const { cos, sin, tan, acos, PI } = Math, rad = PI / 180;
  const eq = 229.18 * (0.000075 + 0.001868*cos(g) - 0.032077*sin(g)
                      - 0.014615*cos(2*g) - 0.040849*sin(2*g));
  const dec = 0.006918 - 0.399912*cos(g) + 0.070257*sin(g) - 0.006758*cos(2*g)
            + 0.000907*sin(2*g) - 0.002697*cos(3*g) + 0.00148*sin(3*g);
  const d = cos(90.833*rad) / (cos(lat*rad) * cos(dec)) - tan(lat*rad)*tan(dec);
  if (d >= 1) return () => false; // Polar night.
  if (d <= -1) return () => true;
  const halfDay = 4 * acos(d) / rad;
  const noon = 720 - 4*lon - eq + offset;
  // Keep a 15-minute margin at both ends, including across the date line.
  return t => Math.abs((t - noon + 2160) % 1440 - 720) + 15 <= halfDay;
}

async function forecast(lat, lon, offset) {
  const request = new URL('https://api.open-meteo.com/v1/forecast');
  request.search = new URLSearchParams({
    latitude: lat.toFixed(1), longitude: lon.toFixed(1), timezone: 'auto', forecast_days: '1',
    hourly: 'apparent_temperature,precipitation_probability,precipitation,weather_code'
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(request, {
      signal: controller.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
    });
    if (!res.ok) return null;
    const data = await res.json();
    // The API applies a fixed UTC offset. Avoid comparisons across differing local clocks.
    if (data.utc_offset_seconds !== offset * 60 || !Array.isArray(data.hourly?.time)) return null;
    return data.hourly;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// https://open-meteo.com/en/docs — precipitation at 14:00 describes 13:00–14:00.
function conditions(h, day, start) {
  if (!h) return null;
  let probability = 0, rain = 0, thunder = false;
  const first = Math.floor(start / 60), last = Math.floor((start + 19) / 60);
  for (let hour = first; hour <= last; hour++) {
    const i = h.time.indexOf(day + 'T' + clock((hour + 1) * 60));
    const p = h.precipitation_probability?.[i], amount = h.precipitation?.[i];
    if (i < 0 || !Number.isFinite(p) || p < 0 || p > 100 || !Number.isFinite(amount) || amount < 0) return null;
    probability = Math.max(probability, p);
    rain = Math.max(rain, amount);
    if (h.weather_code?.[i] >= 95) thunder = true;
  }
  const j = h.time.indexOf(day + 'T' + clock(Math.round((start + 10) / 60) * 60));
  const temp = h.apparent_temperature?.[j];
  if (j < 0 || !Number.isFinite(temp)) return null;
  // Relative preferences for mild, dry periods, not a medical or safety assessment.
  const penalty = probability * 0.55 + Math.min(rain * 12, 50)
                + Math.max(0, Math.abs(temp - 18) - 5) * 1.8;
  const reason = 'По ощущениям ' + Math.round(temp) + ' °C. Вероятность осадков '
               + (last !== first ? 'до ' : '') + Math.round(probability) + ' %.';
  return { penalty, reason, thunder };
}

export async function suggestWalk({ lat, lon, day, now, otherTimes = [] }) {
  const current = minutes(now);
  const noon = new Date(day + 'T12:00:00');
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180 ||
      !Number.isFinite(current) || !Number.isFinite(+noon) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const offset = -noon.getTimezoneOffset();
  const light = sunlight(lat, lon, day, offset);
  const other = otherTimes.map(minutes).filter(Number.isFinite);
  const slots = [];
  for (let t = 8*60; t + 20 <= 20*60; t += 10) {
    if (t < current + 5 || !light(t) || !light(t + 20)) continue;
    const gap = Math.min(60, ...other.map(n => Math.abs(n - (t + 10)) - 10));
    if (gap < 10) continue;
    const score = Math.max(0, 35 - gap) * 0.5 + Math.abs(t - 810) / 40 + (t - current) / 100;
    slots.push({ t, score });
  }
  if (!slots.length) return null;
  const h = await forecast(lat, lon, offset);
  const withData = slots.map(s => ({ ...s, info: conditions(h, day, s.t) })).filter(s => s.info);
  if (!withData.length) {
    const best = slots.sort((a,b) => a.score - b.score)[0];
    return { time: clock(best.t), weather: false, reason: 'Есть 20 минут засветло. Прогноз недоступен, проверь погоду перед выходом.' };
  }
  const best = withData.filter(s => !s.info.thunder).sort((a,b) => (a.score + a.info.penalty) - (b.score + b.info.penalty))[0];
  return best ? { time: clock(best.t), weather: true, reason: best.info.reason } : null;
}
