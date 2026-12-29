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

const stretches = [
  ['Плечи', 'Плавно приподними плечи и опусти. Повтори в удобном темпе.'],
  ['Кисти', 'Мягко собери пальцы в кулак и расправь их. Повтори несколько раз.'],
  ['Стопы', 'Приподними пятки и опусти. Оставь носки на полу. Повтори без спешки.']
];

const copy = {
  breathe: {
    name: 'Дыхание', options: [30, 60, 120],
    intro: 'Спокойный ритм',
    tip: 'По 3 секунды на вдох и выдох. Круг задаёт ориентир. Дыши без усилия, в своём темпе.',
    end: 'Вернись к обычному дыханию и заметь, как ты себя чувствуешь.'
  },
  move: {
    name: 'Разминка', options: [30, 60, 120],
    intro: 'Разминка сидя',
    tip: 'Сядь на устойчивый стул, стопы на полу. Разомнём плечи, кисти и стопы. Если больно, остановись.',
    end: 'Расслабь руки и плечи. Можешь ещё немного пройтись по комнате.'
  },
  meditate: {
    name: 'Медитация', options: [60, 120, 180],
    tip: 'Устройся поудобнее. Подсказки на экране будут меняться сами. Отвлекаться нормально.',
    end: 'Мягко потянись, если хочется. Возвращайся к делам в своём темпе.'
  }
};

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

function seated() {
  const mirror = part => part + `<g transform="translate(240 0) scale(-1 1)">${part}</g>`;
  return `<circle cx="120" cy="120" r="103" fill="#e1f4e3"/>
    <circle cx="120" cy="91" r="65" fill="#fff5c3"/>
    <ellipse cx="120" cy="198" rx="58" ry="7" fill="#bddfc7"/>
    <rect x="76" y="83" width="88" height="66" rx="14" fill="#83bda4"/>
    <path d="M80 193v-43h80v43" stroke-width="8" stroke="#347560" fill="none"/>
    <rect x="70" y="143" width="100" height="10" rx="5" fill="#4a9477"/>
    <rect x="86" y="119" width="68" height="27" rx="11" fill="#153e36"/>
    ${mirror(`<g class="pr-heel">
      <path d="M99 175v15" stroke="#fffcf2" stroke-width="14"/>
      <path d="M90 184q10 3 18 0v12H78q-1-8 12-12" fill="#e57f46"/>
      <path d="M78 197h30" fill="none" stroke="#fffdf3" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path d="M87 178l-1-43q0-12 13-12t13 12l-2 43Z" fill="#225c4b"/>`)}
    <path d="M111 66v22h18V66Z" fill="#c37852"/>
    <g class="pr-shoulders">
      <path d="M111 78q9 12 18 0l15 4q11 6 11 15v31H85V97q0-9 11-15Z" fill="#f9c84e"/>
      <path d="M109 78q11 15 22 0" fill="none" stroke="#fff5c3" stroke-width="3"/>
      ${mirror(`<path d="M94 93q-12 5 -19 20l-8 10" stroke="#f9c84e" stroke-width="19" fill="none" stroke-linecap="round"/>
      <g class="pr-fingers" fill="none" stroke="#d88c60" stroke-linecap="round">
        <path d="M65 129l-3 8" stroke-width="12"/>
        <path d="M57 136l-6 7m9-7-4 10m7-9-3 10m6-11-2 9m2-13 6 5" stroke-width="3.6"/>
      </g>`)}
      <path d="M125 95q8 3 10-4q-7-4-10 4" fill="#30735d"/>
    </g>
    <circle cx="120" cy="51" r="22" fill="#173e34"/>
    <rect x="103" y="39" width="34" height="35" rx="15" fill="#d88c60"/>
    <path d="M102 53q11-3 16-11q6 9 20 9l-3-15-23-1-9 5Z" fill="#173e34"/>
    <path d="M111 55h2m14 0h2m-13 8q4 4 8 0" fill="none" stroke="#173e34" stroke-width="2.4" stroke-linecap="round"/> `;
}

const shapes = {
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  play: '<path d="M6 5a1 1 0 0 1 1.53-.85l11 7a1 1 0 0 1 0 1.7l-11 7A1 1 0 0 1 6 19Z" fill="currentColor" stroke="none"/>',
  pause: '<path stroke-width="4.5" d="M8 5v14m8-14v14"/>',
  done: '<path d="m4 12 5 5L20 6"/>'
};
const icon = name => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
const displayTime = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
const duration = n => n < 60 ? n + ' с' : n / 60 + ' мин';
let drawings = 0;

export function mountPractice(el, { kind, day, onDone, onClose }) {
  const item = copy[kind];
  const weekday = new Date(day + 'T12:00:00').getDay();
  const [title, ...focus] = themes[weekday] || themes[0];
  const meditation = [
    ['Настройся', 'Сядь удобно, отпусти плечи и сделай пару обычных вдохов.'],
    [title, focus[0]], ['Заметь детали', focus[1]], ['Вернись к ощущению', focus[2]],
    ['Оглянись', 'Почувствуй всё тело, пошевели пальцами и оглянись вокруг.']
  ];
  const art = kind === 'breathe' ? flower() : kind === 'move' ? seated() : valley('pr-lake-' + ++drawings);
  const circumference = Math.PI * 224;
  let seconds = item.options[1];
  let status = 'ready';
  let stored = 0;
  let startTime = 0;
  let frame = 0;
  let lock;
  let closed = false;
  let lastSecond;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  el.innerHTML = `<section class="pr-session" aria-label="${item.name}">
    <div class="pr-top"><span>${item.name}</span>
      <button type="button" class="pr-close" aria-label="Закрыть практику">${icon('close')}</button>
    </div>
    <svg class="pr-illustration" viewBox="0 0 240 240" aria-hidden="true">
      <circle cx="120" cy="120" r="112" fill="#f3f8ed" stroke="#e1ece0" stroke-width="5"/>
      ${art}
      <circle class="pr-arc" cx="120" cy="120" r="112" fill="none" stroke="#258665" stroke-width="5"
        transform="rotate(-90 120 120)" stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}" stroke-linecap="round"/>
    </svg>
    <div class="pr-prompt" aria-live="polite" aria-atomic="true">
      <h2 class="pr-title"></h2>
      <p class="pr-instruction"></p>
    </div>
    <div class="pr-choices" role="group" aria-label="Длительность">
      ${item.options.map(n => `<button type="button" data-pr-seconds="${n}" aria-pressed="${n === seconds}">${duration(n)}</button>`).join('')}
    </div>
    <div class="pr-clock" hidden>
      <span class="pr-stage"></span><span class="pr-time" role="timer" aria-label="Осталось"></span>
    </div>
    <button class="pr-primary" type="button"></button>
  </section>`;
  const find = name => el.querySelector('.pr-' + name);
  const root = find('session');
  const primary = find('primary');
  const choices = find('choices');
  const timer = find('time');
  const arc = find('arc');
  const count = find('count');
  const wind = find('wind');
  const petals = find('petals');
  const sun = find('sun');
  const shoulders = find('shoulders');
  const fingers = el.querySelectorAll('.pr-fingers');
  const heels = el.querySelectorAll('.pr-heel');

  function prompt(heading, instruction, stage) {
    find('title').textContent = heading;
    find('instruction').textContent = instruction;
    find('stage').textContent = stage || '';
  }

  function paint(t) {
    const whole = Math.floor(t);
    const progress = t / seconds;
    const phase = Math.floor(t / 3);
    const step = Math.min(2, Math.floor(progress * 3));
    const active = status === 'running';
    const smooth = active && !reduced.matches;
    if (whole !== lastSecond) {
      lastSecond = whole;
      timer.textContent = displayTime(seconds - whole);
      if (active && kind === 'breathe') {
        count.textContent = 3 - whole % 3;
        if (whole % 3 === 0 || root.dataset.prStep !== String(phase)) {
          const out = phase % 2;
          prompt(out ? 'Выдох' : 'Вдох',
            out ? 'Плавно выпусти воздух через рот. Расслабь плечи.' : 'Мягко вдохни носом. Пусть живот чуть поднимется.',
            `Цикл ${Math.floor(t / 6) + 1} из ${seconds / 6}`);
          root.dataset.prStep = String(phase);
        }
      } else if (active) {
        const guide = kind === 'move' ? stretches : meditation;
        const i = kind === 'move' ? step : Math.min(4, Math.floor(progress * 5));
        if (root.dataset.prStep !== String(i)) {
          prompt(...guide[i], `Шаг ${i + 1} из ${guide.length}`);
          root.dataset.prStep = String(i);
        }
      }
    } else if (!smooth) return;
    arc.setAttribute('stroke-dashoffset', circumference * (1 - progress));
    if (petals) {
      const swell = smooth ? (1 - Math.cos(t * Math.PI / 3)) / 2 : 0.75;
      petals.setAttribute('transform', `rotate(${swell * 18}) scale(${0.54 + swell * .51})`);
    } else if (sun) {
      sun.setAttribute('transform', 'translate(0 ' + (smooth ? Math.sin(t * .55) * 4 : 0) + ')');
    } else {
      const wave = smooth ? (1 - Math.cos((t % (seconds / 3)) * Math.PI / 2.5)) / 2 : 0;
      shoulders.setAttribute('transform', `translate(0 ${step === 0 ? -8 * wave : 0})`);
      for (const hand of fingers) {
        hand.setAttribute('transform', `translate(62 131) scale(1 ${step === 1 ? 1 - .52 * wave : 1}) translate(-62 -131)`);
      }
      for (const heel of heels) {
        heel.setAttribute('transform', `rotate(${step === 2 ? -14 * wave : 0} 79 197)`);
      }
    }
  }

  function controls(next) {
    status = next;
    root.dataset.prState = next;
    root.dataset.prStep = '';
    lastSecond = undefined;
    choices.hidden = next !== 'ready';
    find('clock').hidden = next === 'ready';
    if (wind) {
      wind.setAttribute('visibility', next === 'running' ? 'hidden' : 'visible');
      count.textContent = '';
    }
    if (next === 'ready') {
      prompt(item.intro || title, item.tip);
      primary.innerHTML = icon('play') + 'Начать';
    } else if (next === 'running') {
      primary.innerHTML = icon('pause') + 'Пауза';
    } else if (next === 'paused') {
      prompt('На паузе', 'Время остановилось. Продолжай, когда будет удобно.', 'Осталось');
      primary.innerHTML = icon('play') + 'Продолжить';
    } else {
      prompt('Готово', item.end, 'Длительность');
      primary.innerHTML = icon('done') + 'Отметить выполнение';
    }
    paint(stored);
    if (next === 'finished') {
      timer.textContent = displayTime(seconds);
      timer.setAttribute('aria-label', 'Длительность');
    }
  }

  // Keep the guide visible only while running. Older iPhones can lack this API.
  async function keepAwake() {
    if (!navigator.wakeLock) return;
    try {
      const handle = await navigator.wakeLock.request('screen');
      if (closed || status !== 'running' || (lock && !lock.released)) await handle.release();
      else lock = handle;
    } catch { /* Screen Wake Lock may be disabled in Low Power Mode. */ }
  }
  function suspend() {
    cancelAnimationFrame(frame);
    lock?.release().catch(() => {});
    lock = undefined;
  }
  const elapsed = () => Math.min(seconds, stored + (performance.now() - startTime) / 1000);
  function stop(t) {
    stored = t;
    suspend();
    controls(t >= seconds ? 'finished' : 'paused');
  }
  function tick() {
    if (closed || status !== 'running') return;
    const t = elapsed();
    if (t >= seconds) return stop(seconds);
    paint(t);
    frame = requestAnimationFrame(tick);
  }
  function action() {
    if (closed) return;
    if (status === 'finished') {
      cleanup();
      onDone(seconds);
    } else if (status === 'running') {
      stop(elapsed());
    } else if (!document.hidden) {
      startTime = performance.now();
      controls('running');
      keepAwake();
      frame = requestAnimationFrame(tick);
    }
  }
  function pause() {
    if (!closed && status === 'running') stop(elapsed());
  }
  function changeVisibility() {
    if (document.hidden) pause();
  }
  function changeDuration(event) {
    const button = event.target.closest('[data-pr-seconds]');
    if (!button || status !== 'ready') return;
    seconds = Number(button.dataset.prSeconds);
    for (const option of choices.children) option.setAttribute('aria-pressed', String(option === button));
  }
  function cancel() {
    if (closed) return;
    cleanup();
    onClose();
  }
  const closeButton = find('close');
  function cleanup() {
    if (closed) return;
    closed = true;
    suspend();
    document.removeEventListener('visibilitychange', changeVisibility);
    window.removeEventListener('pagehide', pause);
    closeButton.removeEventListener('click', cancel);
    choices.removeEventListener('click', changeDuration);
    primary.removeEventListener('click', action);
  }

  document.addEventListener('visibilitychange', changeVisibility);
  window.addEventListener('pagehide', pause);
  closeButton.addEventListener('click', cancel);
  choices.addEventListener('click', changeDuration);
  primary.addEventListener('click', action);
  controls('ready');
  return cleanup;
}
