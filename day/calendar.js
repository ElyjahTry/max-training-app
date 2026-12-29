// RFC 5545. No TZID or Z on DTSTART: keep each reminder at the local wall
// clock time selected in the app. Only the file's DTSTAMP is in UTC.
const encoder = new TextEncoder();
const pad = n => String(n).padStart(2, '0');

function text(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[\\;,]/g, '\\$&')
    .replace(/\r\n?|\n/g, '\\n');
}

function fold(line) {
  // Count each continuation's leading space in the 75-byte limit.
  let out = '', bytes = 0;
  for (const char of line) {
    const length = encoder.encode(char).length;
    if (bytes + length > 75) {
      out += '\r\n ';
      bytes = 1;
    }
    out += char;
    bytes += length;
  }
  return out;
}

function firstStart({ time, date, weekday }, now) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new RangeError('Проверь время напоминания');
  if (date) {
    const day = new Date(date + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(day) || day.toISOString().slice(0, 10) !== date) {
      throw new RangeError('Проверь дату напоминания');
    }
  } else {
    const [hour, minute] = time.split(':').map(Number);
    const day = new Date(now);
    day.setHours(hour, minute, 0, 0);
    if (day < now) day.setDate(day.getDate() + 1);
    if (weekday != null) day.setDate(day.getDate() + (weekday-day.getDay()+7)%7);
    date = [day.getFullYear(), pad(day.getMonth() + 1), pad(day.getDate())].join('-');
  }
  return date.replace(/-/g, '') + 'T' + time.replace(':', '') + '00';
}

export function buildCalendar(events, now = new Date()) {
  if (!events.length) throw new RangeError('Пока нет напоминаний для календаря');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Everybodyloves//Ritm//RU',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Ритм'
  ];
  const ids = new Set();
  for (const event of events) {
    const { id, title, body, date, url } = event;
    if (!id || ids.has(id)) throw new Error('Проверь идентификаторы напоминаний');
    ids.add(id);
    lines.push(
      'BEGIN:VEVENT',
      'UID:ritm-' + encodeURIComponent(id) + '@training.everybodyloves.ru',
      'DTSTAMP:' + stamp,
      'DTSTART:' + firstStart(event, now),
      'DURATION:PT1M',
      'TRANSP:TRANSPARENT',
      'SUMMARY:' + text(title)
    );
    if (!date) lines.push(event.weekday != null ? 'RRULE:FREQ=WEEKLY' : 'RRULE:FREQ=DAILY');
    if (body) lines.push('DESCRIPTION:' + text(body));
    if (url) {
      const link = new URL(url);
      if (link.protocol === 'https:') lines.push('URL:' + link.href);
    }
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:PT0S',
      'DESCRIPTION:' + text(body ? title + ' · ' + body : title),
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

// Call directly from the tap handler to retain the user gesture on iOS.
export async function shareCalendar(events) {
  const calendar = buildCalendar(events);
  const name = 'ritm.ics';
  const options = { type: 'text/calendar' };
  if (typeof File === 'function' && navigator.share && navigator.canShare) {
    const files = [new File([calendar], name, options)];
    if (navigator.canShare({ files })) {
      try {
        await navigator.share({ files });
        return 'shared';
      } catch (error) {
        if (error.name === 'AbortError') return 'cancelled';
        // Some browsers advertise sharing but reject .ics at dispatch.
        // A dismissed share sheet should never cause a download.
        if (error.name !== 'NotAllowedError' && error.name !== 'DataError') throw error;
      }
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([calendar], options));
  link.download = name;
  (document.querySelector?.('dialog[open]') || document.body).append(link);
  try {
    link.click();
    return 'downloaded';
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
}
