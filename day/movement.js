// Three low-intensity routines. The practice clock handles timing and rest.
export const routines = {
  seat: {
    name: 'Сидя', intro: 'Разминка сидя',
    tip: 'Сядь на устойчивый стул, поставь стопы на пол. Разомнём плечи, кисти и стопы. Если больно, остановись.',
    setup: 'Выбери стул без колёс. Сядь ровно, поставь стопы на ширине таза, колени над пятками. Свободно опусти руки по бокам и дыши как обычно. Если почувствуешь боль или головокружение, остановись.',
    steps: [
      ['Плечи', 'Плавно приподними плечи и опусти. Повтори в удобном темпе.',
        'Направь взгляд вперёд и слегка подними оба плеча к ушам. Оставь голову на месте, а руки расслабь. Медленно опусти плечи.'],
      ['Кисти', 'Мягко собери пальцы в кулак и расправь их. Повтори несколько раз.',
        'Держи запястья ровно. Согни пальцы к ладони, большой палец оставь снаружи. Раскрой ладони и слегка разведи пальцы.'],
      ['Стопы', 'Приподними пятки и опусти их. Оставь носки на полу.',
        'Перенеси опору на переднюю часть обеих стоп. Плавно подними пятки, удерживая колени над стопами. Так же медленно опусти пятки на пол.']
    ],
    end: 'Расслабь руки и плечи. Если хочется, пройдись по комнате.'
  },
  stand: {
    name: 'Стоя', intro: 'Разминка стоя',
    tip: 'Положи обе руки на устойчивую столешницу. Двигайся медленно, без боли и потери равновесия.',
    setup: 'Встань лицом к прочно закреплённой столешнице на нескользком полу. Поставь стопы на ширине таза, носки вперёд. Держись обеими руками, смотри перед собой и дыши свободно. Если закружится голова или появится боль, остановись и сядь.',
    steps: [
      ['Подъём пяток', 'Держись за опору и плавно встань на носки. Медленно опусти пятки.',
        'Вытянись макушкой вверх. Подними обе пятки на удобную высоту, сохраняя опору под большими пальцами стоп. Следи, чтобы лодыжки не заваливались наружу.'],
      ['Подъём носков', 'Оставь пятки на полу. Слегка подними носки обеих стоп и плавно опусти.',
        'Держись обеими руками и перенеси вес на пятки. Слегка потяни носки к голеням, сохраняя корпус вертикальным. Верни стопы на пол.'],
      ['Лёгкий присед', 'Чуть отведи таз назад и согни колени. Плавно выпрямись.',
        'Представь, что садишься на высокий стул. Держи спину ровно, пятки на полу, а колени направь по линии носков. Опираясь на всю стопу, вернись в исходное положение.']
    ],
    end: 'Встань ровно и почувствуй опору под стопами. Отпусти столешницу, когда будешь готов.'
  },
  mat: {
    name: 'На коврике', intro: 'На коврике',
    tip: 'Ляг на спину, вытягивая ноги вдоль коврика. Руки положи по бокам. Двигайся без усилия и боли.',
    setup: 'Расстели коврик на ровном полу, освободи место вокруг. Ляг на спину, расслабь плечи и вытяни ноги. Для удобства можно подложить под голову тонкое полотенце. Дыши свободно. При боли или головокружении остановись.',
    steps: [
      ['Движения стопами', 'Плавно потяни носки к себе, затем от себя. Пятки остаются на коврике.',
        'Оставь ноги вытянутыми и расслабь колени. Сгибай и разгибай обе стопы в голеностопных суставах. Направляй пальцы вперёд мягко, без напряжения.'],
      ['Скольжение пяткой', 'Согни ногу, скользя пяткой к себе, и выпрями. Чередуй ноги.',
        'Медленно подтяни одну пятку к тазу, насколько удобно. Пусть колено смотрит в потолок, а таз остаётся на коврике. Верни пятку по той же линии и смени ногу.'],
      ['Руки к потолку', 'Подними руки к потолку и плавно опусти вдоль тела.',
        'Начни с рук вдоль туловища, ладони обращены друг к другу. Подними руки до уровня плеч перед собой, оставляя локти чуть мягкими. Опусти руки без рывка, голова и спина остаются на коврике.']
    ],
    end: 'Отдохни пару вдохов. Когда будешь готов, повернись на бок и медленно сядь, помогая себе руками.'
  }
};

const mirror = part => part + `<g transform="translate(240 0) scale(-1 1)">${part}</g>`;
const backdrop = `<circle cx="120" cy="120" r="103" fill="#e1f4e3"/>
  <circle cx="120" cy="101" r="66" fill="#fff5c3"/>`;
const rad = Math.PI / 180;
const rotate = (angle, x, y) => [x * Math.cos(angle * rad) - y * Math.sin(angle * rad),
  x * Math.sin(angle * rad) + y * Math.cos(angle * rad)];
const plus = ([x, y], [u, v]) => [x + u, y + v];
const round = n => Math.round(n * 100) / 100;
const pose = ([x, y], angle = 0) => `translate(${round(x)} ${round(y)}) rotate(${round(angle)})`;
const joint = (p, key, art) => `<g data-mov="${key}" transform="${p[key]}">${art}</g>`;

function seatPose(step, w) {
  return {
    shoulders: `translate(0 ${round(step === 0 ? -7 * w : 0)})`,
    fingers: `translate(62 136) scale(${round(step === 1 ? 1 - .64 * w : 1)}) translate(-62 -136)`,
    heel: `rotate(${round(step === 2 ? -17 * w : 0)} 78 198)`,
  };
}

function seated(p) {
  const feet = joint(p, 'heel', `<path d="M99 175v15" stroke="#fffcf2" stroke-width="14"/>
      <path d="M90 184q10 3 18 0v12H78q-1-8 12-12" fill="#e57f46"/>
      <path d="M78 197h30" fill="none" stroke="#fffdf3" stroke-width="4" stroke-linecap="round"/>`);
  const fingers = joint(p, 'fingers', `<path d="M57 136l-6 7m9-7-4 10m7-9-3 10m6-11-2 9m2-13 6 5" stroke-width="3.6"/>`);
  const arms = mirror(`<path d="M94 93q-12 5 -19 20l-8 10" stroke="#f9c84e" stroke-width="19" fill="none" stroke-linecap="round"/>
    <g fill="none" stroke="#d88c60" stroke-linecap="round">
      <path d="M65 129l-3 8" stroke-width="13"/>${fingers}
    </g>`);
  return backdrop + `<ellipse cx="120" cy="198" rx="58" ry="7" fill="#bddfc7"/>
    <rect x="76" y="83" width="88" height="66" rx="14" fill="#83bda4"/>
    <path d="M80 193v-43h80v43" stroke-width="8" stroke="#347560" fill="none"/>
    <rect x="70" y="143" width="100" height="10" rx="5" fill="#4a9477"/>
    <rect x="86" y="119" width="68" height="27" rx="11" fill="#153e36"/>
    ${mirror(feet + `<path d="M87 178l-1-43q0-12 13-12t13 12l-2 43Z" fill="#225c4b"/>`)}
    <path d="M111 66v22h18V66Z" fill="#c37852"/>
    ${joint(p, 'shoulders', `<path d="M111 78q9 12 18 0l15 4q11 6 11 15v31H85V97q0-9 11-15Z" fill="#f9c84e"/>
      <path d="M109 78q11 15 22 0" fill="none" stroke="#fff5c3" stroke-width="3"/>
      ${arms}<path d="M125 95q8 3 10-4q-7-4-10 4" fill="#30735d"/>`)}
    <circle cx="120" cy="51" r="22" fill="#173e34"/>
    <rect x="103" y="39" width="34" height="35" rx="15" fill="#d88c60"/>
    <path d="M102 53q11-3 16-11q6 9 20 9l-3-15-23-1-9 5Z" fill="#173e34"/>
    <path d="M111 55h2m14 0h2m-13 8q4 4 8 0" fill="none" stroke="#173e34" stroke-width="2.4" stroke-linecap="round"/>`;
}

// The standing pose and the mat pose use the same articulated side view.
const head = `<path fill="#d88c60" d="M-11 0Q-13-14 3-13Q14-13 13-2L16 2L13 3Q13 13 6 13H1Q-9 10-11 0Z"/>
  <path fill="#173e34" d="M-10 9Q-19 2-14-10Q-9-18 2-16Q14-17 16-9Q14-5 5-6Q1-5 0 2H-4Q-4 9-10 9Z"/>
  <circle cx="-2" cy="2" r="3.3" fill="#e4996c"/>
  <circle cx="9" cy="-1" r="1.45" fill="#173e34"/>
  <path d="M9 6q2 1 4-1" fill="none" stroke="#613723" stroke-width="1.5" stroke-linecap="round"/>`;
const shirt = `<path d="M-7-60H5V-42H-7Z" fill="#bb7048"/>
  <path d="M-15-5L-14-40Q-14-49-6-50Q1-45 6-50Q19-42 14-22L15-5Z" fill="#f9c84e"/>
  <path d="M-14-6H14" stroke="#e5a331" stroke-width="2.7"/>
  <path d="M-6-50Q1-45 6-50" fill="none" stroke="#fff5c3" stroke-width="3"/>`;
function leg(p, key, far) {
  const tone = far ? '#153f37' : '#27634e';
  const foot = `<path d="M-6-9H5L6 0H-6Z" fill="#fffcf2"/>
    <path d="M-7-2Q0 0 6-3Q9 0 14 0Q20 1 19 6H-7Z" fill="${far ? '#ad5832' : '#e57f46'}"/>
    <path d="M-6 6H19" fill="none" stroke="#fffdf3" stroke-width="3" stroke-linecap="round"/>`;
  return joint(p, key + 'Foot', foot) +
    joint(p, key + 'Shin', `<path d="M-8 0Q-7-8 0-8Q8-7 8 0L6 34H-6Z" fill="${tone}"/>`) +
    joint(p, key + 'Thigh', `<path d="M-12 0Q-12-11 0-11Q12-11 12 0L8 40Q8 48 0 48Q-8 48-8 40Z" fill="${tone}"/>`);
}

function arm(p, key, far, onMat) {
  const skin = far ? '#b96744' : '#d88c60';
  const sleeve = far ? '#d18e30' : '#ffdd6b';
  const hand = onMat
    ? `<path d="M-3-3H5L11-1Q13 1 10 3L1 4L-4 3Z" fill="${skin}"/>`
    : `<path d="M-4-3H5Q10-3 10 3V5Q8 8 6 5L5 3H-4Z" fill="${skin}"/>`;
  return joint(p, key + 'Forearm', `<path d="M0-5L28-3V3L0 5Z" fill="${skin}"/>`) +
    joint(p, key + 'Upper', `<path d="M0 0H27" stroke="${skin}" stroke-width="10" stroke-linecap="round"/>
      <path d="M0 0H13" stroke="${sleeve}" stroke-width="15" stroke-linecap="round"/>`) +
    joint(p, key + 'Hand', hand);
}

function sideView(p, mat) {
  const floor = mat
    ? `<path d="M28 157H212L199 173H41Z" fill="#73b698"/>
       <path d="M42 173H198" stroke="#35775f" stroke-width="4" stroke-linecap="round"/>`
    : `<ellipse cx="117" cy="200" rx="60" ry="6" fill="#bddfc7"/>
       <rect x="139" y="106" width="36" height="93" rx="4" fill="#579d80"/>
       <path d="M153 107H175V196Q175 199 172 199H153Z" fill="#95caaa"/>
       <path d="M142 102H184V109H130V105Z" fill="#579d80"/>
       <rect x="130" y="105" width="56" height="9" rx="4" fill="#36765f"/>`;
  return backdrop + floor + leg(p, 'far', true) + arm(p, 'far', true, mat)
    + joint(p, 'hips', '<rect x="-14" y="-10" width="28" height="20" rx="9" fill="#153f37"/>')
    + leg(p, 'near', false) + joint(p, 'shirt', shirt) + joint(p, 'head', head)
    + arm(p, 'near', false, mat);
}

const heading = ([x, y], [u, v]) => Math.atan2(v - y, u - x) / rad;
function setLeg(p, key, hip, thighAngle, shinAngle, footAngle) {
  const knee = plus(hip, rotate(thighAngle, 0, 40));
  const ankle = plus(knee, rotate(shinAngle, 0, 40));
  p[key + 'Thigh'] = pose(hip, thighAngle);
  p[key + 'Shin'] = pose(knee, shinAngle);
  p[key + 'Foot'] = pose(ankle, footAngle);
}

function standPose(step, w) {
  const p = {};
  const squat = step === 2 ? w : 0;
  const foot = step === 0 ? 26 * w : step === 1 ? -17 * w : 0;
  const shin = 3 + 15 * squat;
  const thigh = -3 - 32 * squat;
  const torso = 18 * squat;
  // Rotate around the toes or heel, then build upwards from the planted foot.
  const pivot = step === 1 ? -6 : 19;
  const ankle = plus([90 + pivot, 200.5], rotate(foot, -pivot, -7.5));
  const hip = plus(plus(ankle, rotate(shin, 0, -40)), rotate(thigh, 0, -40));
  const centre = plus(hip, [4, -1.5]);
  p.hips = pose(centre, torso);
  p.shirt = pose(centre, torso);
  p.head = pose(plus(centre, rotate(torso, 0, -64)), torso * .3);
  for (const key of ['near', 'far']) {
    const far = key === 'far';
    setLeg(p, key, far ? plus(hip, [8, -3]) : hip, thigh, shin, foot);
    const shoulder = plus(far ? plus(hip, [8, -3]) : hip, rotate(torso, 0, -41));
    const hand = far ? [143, 99] : [135, 102];
    // Two-link inverse kinematics keep the wrist fixed to the worktop.
    const d = Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1]);
    const upper = heading(shoulder, hand) + Math.acos(Math.min(1, d / 56)) / rad;
    const elbow = plus(shoulder, rotate(upper, 28, 0));
    p[key + 'Upper'] = pose(shoulder, upper);
    p[key + 'Forearm'] = pose(elbow, heading(elbow, hand));
    p[key + 'Hand'] = pose(hand);
  }
  return p;
}

function matPose(step, w, farSide) {
  const p = {};
  const hip = [111, 141];
  p.hips = pose(hip, -90);
  p.shirt = pose(hip, -90);
  p.head = pose([47, 141], -90);
  for (const key of ['near', 'far']) {
    const far = key === 'far';
    const base = far ? plus(hip, [4, -4]) : hip;
    // Keep heel height constant while the knee bends. Both leg segments are 40 units.
    const bend = step === 1 && far === farSide ? w * 53 : 0;
    const foot = step === 0 ? -100 + 39 * w : -90 + bend;
    const heelDrop = 1.5 + 6 * (Math.abs(Math.sin(foot * rad)) + Math.max(0, Math.cos(foot * rad)));
    const slope = Math.asin((15 - heelDrop) / (80 * Math.cos(bend * rad))) / rad;
    setLeg(p, key, base, -90 + slope - bend, -90 + slope + bend, foot);
    const shoulder = plus(base, [-40, 0]);
    const upper = 10 - (step === 2 ? 94 * w : 0);
    const forearm = upper - 8;
    const elbow = plus(shoulder, rotate(upper, 28, 0));
    const hand = plus(elbow, rotate(forearm, 28, 0));
    p[key + 'Upper'] = pose(shoulder, upper);
    p[key + 'Forearm'] = pose(elbow, forearm);
    p[key + 'Hand'] = pose(hand, forearm);
  }
  return p;
}

export function movementArt(mode) {
  if (mode === 'seat') return seated(seatPose(0, 0));
  const mat = mode === 'mat';
  return sideView(mat ? matPose(0, 0, false) : standPose(0, 0), mat);
}

const slides = new WeakMap();
export function paintMovement(svg, mode, step, wave) {
  const w = Math.min(1, Math.max(0, wave));
  let p;
  if (mode === 'mat' && step === 1) {
    const state = slides.get(svg) || { far: false, bent: false };
    if (w > .8) state.bent = true;
    if (state.bent && w < .03) {
      state.far = !state.far;
      state.bent = false;
    }
    slides.set(svg, state);
    p = matPose(step, w, state.far);
  } else {
    slides.delete(svg);
    p = mode === 'seat' ? seatPose(step, w)
      : mode === 'mat' ? matPose(step, w, false) : standPose(step, w);
  }
  for (const node of svg.querySelectorAll('[data-mov]')) {
    const transform = p[node.getAttribute('data-mov')];
    if (transform && node.getAttribute('transform') !== transform) node.setAttribute('transform', transform);
  }
}
