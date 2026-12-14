import { playback } from './playback.js';
import { markup, text } from './render.js';
// Drawn in one coordinate system so the gripper always lines up with its load.
const ink = '#20252a';
const x = [166, 390, 614];
const paints = [
  ['#ff7960', '#fa4e43', '#d62c35', '#ffab7d'],
  ['#58baff', '#4389ff', '#2c58ce', '#98e0ff'],
  ['#c7a0ff', '#a77bf7', '#7753ca', '#e2c5ff'],
];
const fillDefs = paints
  .map(
    ([top, base, side, light], i) => `
  <linearGradient id="paint${i}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${base}"/></linearGradient>
  <linearGradient id="round${i}"><stop stop-color="${side}"/><stop offset=".14" stop-color="${base}"/><stop offset=".26" stop-color="${top}"/><stop offset=".57" stop-color="${base}"/><stop offset="1" stop-color="${side}"/></linearGradient>
  <linearGradient id="lid${i}" x2="0" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${top}"/></linearGradient>`,
  )
  .join('');
const defs = `<defs>
  ${fillDefs}
  <pattern id="texture1" width="25" height="25" patternUnits="userSpaceOnUse" patternTransform="rotate(31)"><path fill="#fffef1" stroke="none" d="M0 0H11V25H0Z"/></pattern>
  <pattern id="texture2" width="30" height="30" patternUnits="userSpaceOnUse"><g stroke="none" fill="#fffef1"><circle cx="7" cy="7" r="5"/><circle cx="22" cy="22" r="5"/></g></pattern>
  <linearGradient id="benchWall" x2="0" y2="1"><stop stop-color="#76beb8"/><stop offset=".3" stop-color="#9cdcd0"/><stop offset="1" stop-color="#d2f1d9"/></linearGradient>
  <linearGradient id="sunny" x2=".15" y2="1"><stop stop-color="#ffe894"/><stop offset=".26" stop-color="#ffda4d"/><stop offset=".78" stop-color="#ffc22e"/><stop offset="1" stop-color="#ff9925"/></linearGradient>
  <linearGradient id="screen" x2=".2" y2="1"><stop stop-color="#34404a"/><stop offset="1" stop-color="#131d2a"/></linearGradient>
  <linearGradient id="steel"><stop stop-color="#819098"/><stop offset=".25" stop-color="#d4e2df"/><stop offset=".5" stop-color="#fff8dc"/><stop offset=".7" stop-color="#afc6c4"/><stop offset="1" stop-color="#718083"/></linearGradient>
  <pattern id="tiles" width="54" height="54" patternUnits="userSpaceOnUse" x="12" y="6"><path d="M0 54V0H54" fill="none" stroke="#528d91" stroke-width="1.4"/><path d="M1 54V1H54" fill="none" stroke="#d7ffef" stroke-width="2"/></pattern>
  <pattern id="grooves" width="21" height="18" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)"><path d="M0 0H9V18H0Z" fill="#303a42" stroke="none"/></pattern>
  <pattern id="pips" width="12" height="12" patternUnits="userSpaceOnUse"><g fill="#21656d" stroke="none"><circle cx="3" cy="3" r="1.4"/><circle cx="9" cy="9" r="1.4"/></g></pattern>
  <g id="screw" stroke-width="1.8" stroke="#32363a"><circle r="5.5" fill="#d6dacf"/><path d="M-2 2L2 -2"/></g>
  <g id="vent"><rect width="90" height="50" rx="8" fill="#a5dbce" stroke-width="2"/><path d="M15 13h60 M15 24h60 M15 35h60" stroke="#538a88" stroke-width="5" stroke-linecap="round"/></g>
  <path id="glint" d="M0 -14Q2 -2 10 0Q2 2 0 14Q-2 2 -10 0Q-2 -2 0 -14" stroke="none"/>
  <g id="sidewall" stroke="#45797a" stroke-width="2.5">
    <path d="M-12 97H68Q93 97 93 122V159Q93 179 113 179H237Q253 179 253 199V400" fill="none" stroke-width="10" stroke="#519c91"/>
    <path d="M-12 97H68Q93 97 93 122V159Q93 179 113 179H237Q253 179 253 199V400" fill="none" stroke-width="5" stroke="#c1ede0"/>
    <path d="M-10 229H45L73 257V403H-10" fill="#7bb4ae"/><path d="M41 236L64 261V395" fill="none" stroke="#d1f7dd" stroke-width="5"/>
    <rect x="-14" y="264" width="56" height="97" rx="6" fill="#4e8988"/>
    <g fill="#ffefb1" stroke-width="2"><rect x="7" y="277" width="22" height="10" rx="3"/><rect x="7" y="297" width="22" height="10" rx="3"/></g>
    <path d="M4 322H31M4 330H31M4 338H31"/>
    <use href="#vent" x="-35" y="137"/>
    <g fill="#dbf8e6"><circle cx="171" cy="179" r="6"/><circle cx="253" cy="229" r="6"/></g>
  </g>
  <g id="finger" stroke="${ink}" stroke-width="4">
    <path d="M-29 2L-87 32Q-95 37 -90 51L-74 88L-61 84L-71 48L-19 24Z" fill="#7f9090"/>
    <path d="M-24 1L-84 30Q-95 38 -88 50L-76 77L-64 74L-71 46L-17 20Z" fill="#fffbed"/>
    <path d="M-74 39L-32 17" stroke="#ced7d5" stroke-width="6"/>
    <circle cx="-27" cy="12" r="13" fill="#ffbd26"/><use href="#screw" x="-27" y="12"/>
    <path d="M-80 76L-63 70L-58 83Q-56 89 -61 91L-70 94Q-74 96 -76 90Z" fill="#485464"/>
  </g>
  </defs>`;

function wall() {
  const plates = x
    .map(
      (p, i) => `<g transform="translate(${p},445)">
    <rect x="-40" y="-18" width="80" height="39" fill="#20262c" rx="10"/>
    <rect x="-40" y="-22" width="80" height="39" fill="#fcf6dd" rx="10"/>
    <use href="#screw" x="-28" y="-2"/><use href="#screw" x="28" y="-2"/>
    <text fill="#20252a" stroke="none" text-anchor="middle" y="6" font-size="25" font-family="Fredoka,sans-serif">${'ABC'[i]}</text>
  </g>`,
    )
    .join('');
  return `<rect width="780" height="488" fill="url(#benchWall)"/>
    <rect width="780" height="390" fill="url(#tiles)" opacity=".48"/>
    <path d="M215 0L-40 313V240L154 0ZM252 0L-36 362V350L240 0ZM532 0L198 409H352L676 0Z" fill="#f5fff2" opacity=".19"/>
    <g opacity=".57"><use href="#sidewall"/><use href="#sidewall" transform="translate(780 0) scale(-1 1)"/></g>
    <g id="decor" opacity=".40" stroke-width="2.5" stroke-linejoin="round" fill="none"></g>
    <g fill="#387776" opacity=".28"><rect x="114" y="194" width="98" height="39" fill="url(#pips)"/><rect x="571" y="194" width="95" height="39" fill="url(#pips)"/>
    <text id="wallId" x="610" y="154" text-anchor="middle" style="font:86px Fredoka, sans-serif;letter-spacing:3px">01</text>
    <path d="M129 123h14l13 16-13 16h-14l13-16zM155 123h14l13 16-13 16h-14l13-16zM181 123h14l13 16-13 16h-14l13-16z"/>
    </g>
    <path d="M0 60Q118 113 283 25M780 65Q617 114 548 25" fill="none" stroke="#397778" stroke-width="5" opacity=".6"/>
    <g fill="#fffde5"><use href="#glint" x="107" y="248"/><use href="#glint" x="686" y="252"/><use href="#glint" transform="translate(277 118) scale(.7)"/><use href="#glint" transform="translate(512 191) scale(.55)"/></g>
    <g stroke="${ink}" stroke-width="4" stroke-linejoin="round">
    <path d="M-6 13H786V44H-6" fill="#52646c"/><path d="M0 24H780" stroke="#a3b4b6" stroke-width="8"/><path d="M0 30H780" stroke="#e6ece4" stroke-width="3"/>
    <path d="M0 44H780" stroke="#20252a" stroke-width="4"/>
    <path d="M0 49H780" stroke="#277270" stroke-width="6" opacity=".35"/>
    <path fill="#4c5a60" d="M-2 352H782V489H-2Z"/>
    <path d="M0 360H780" stroke="#869497" stroke-width="8"/>
    <path d="M0 370H780" stroke="#191e28" stroke-width="3"/>
    <path d="M0 373H780V414H0" fill="#6d7a80"/>
    <path d="M0 379H780" stroke="#839499" stroke-width="5"/>
    <path d="M-9 413L38 373M81 413L123 373M225 413L247 373M335 413L343 373M445 413L437 373M555 413L533 373M699 413L657 373M789 413L742 373" stroke="#46535b" stroke-width="3"/>
    <path fill="#424c55" d="M-3 411H783V489H-3Z"/>
    <path d="M0 416H780" stroke="#99a09a" stroke-width="4"/>
    <path d="M0 443H780" stroke="#22272e" stroke-width="21"/>
    <path d="M0 441H780" stroke="#566066" stroke-width="12"/>
    <path d="M0 475H780V490H0" fill="#ffca43"/>
    <path d="M0 477H780V489H0Z" fill="url(#grooves)" stroke="none"/>
    ${plates}
    </g>`;
}

const robot = `<g id="carriage" stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <rect x="-56" y="-6" width="112" height="50" fill="#51616b" rx="9"/>
  <path d="M-31 17H31V96H-31Z" fill="url(#steel)"/>
  <path d="M-5 16H15V93H-5Z" fill="#c4d1ca" stroke="none"/>
  <rect x="-66" y="1" width="132" height="30" rx="8" fill="#fff5cd"/>
  <use href="#screw" x="-53" y="16"/><use href="#screw" x="53" y="16"/>
  <rect x="-36" y="9" width="72" height="14" rx="2" fill="url(#grooves)" stroke="none"/>
  <g id="boom"><rect x="-24" y="88" width="48" height="91" fill="url(#steel)"/><path d="M-24 115H24M-24 130H24M-24 145H24"/></g>
  <g id="pip">
    <g transform="translate(0 156)">
      <rect x="-33" y="-10" width="66" height="37" fill="#53616b" rx="9"/>
      <path d="M-10 12H10" stroke="#e7e6da" stroke-width="6"/>
      <g id="jawL"><use href="#finger"/></g><g id="jawR"><use href="#finger" transform="scale(-1 1)"/></g>
    </g>
    <rect x="-112" y="83" width="224" height="58" rx="16" fill="#e28c22"/>
    <rect x="-116" y="87" width="232" height="45" rx="12" fill="url(#sunny)"/>
    <path d="M-106 100v19m212-19v19" stroke-width="5"/>
    <rect x="-95" y="54" width="190" height="112" rx="37" fill="#e48a21"/>
    <rect x="-95" y="49" width="190" height="109" rx="37" fill="url(#sunny)"/>
    <path d="M-81 77Q-76 59 -54 59H-26M-14 59H-9" stroke="#fff5af" stroke-width="7" fill="none"/>
    <path d="M42 58h18Q77 60 82 78" fill="none" stroke="#fff2af" stroke-width="3"/>
    <rect x="-77" y="70" width="154" height="74" rx="29" fill="#e58d20" stroke-width="3"/>
    <rect x="-73" y="72" width="146" height="67" rx="26" fill="url(#screen)" stroke-width="3.2"/>
    <path d="M-62 92Q-58 81 -43 81H-28" stroke="#556171" stroke-width="5" fill="none"/>
    <g id="blush" fill="#ff997d" stroke="none"><ellipse cx="-49" cy="117" rx="8" ry="4"/><ellipse cx="49" cy="117" rx="8" ry="4"/></g>
    <g id="gaze"><g id="mood"></g></g>
    <path d="M-13 151H13" stroke="#a0691a" stroke-width="3"/>
    <circle r="4" cx="77" cy="64" fill="#a6f4a8" stroke-width="2.2"/>
  </g></g>`;
const faces = {
  idle: `<g class="blink"><rect x="-38" y="92" width="15" height="26" rx="7"/><rect x="23" y="92" width="15" height="26" rx="7"/></g><path d="M-9 111 Q0 123 9 111" fill="none" stroke-width="4"/>`,
  happy: `<path d="M-44 108Q-32 84 -20 108M20 108Q32 84 44 108" stroke-width="7" fill="none"/><path d="M-11 111H11Q0 136 -11 111"/>`,
  oops: `<path d="M-41 96L-23 112M-41 112L-23 96M23 96L41 112M23 112L41 96" stroke-width="6"/><ellipse cy="117" rx="6" ry="7"/>`,
  focus: `<path d="M-43 101L-23 108M43 101L23 108M-6 118H6" stroke-width="6"/>`,
};
export function toy([shape, color, print]) {
  const [, , side] = paints[color],
    lid = `url(#lid${color})`,
    body = `url(#paint${color})`;
  const pattern = (d) =>
    print ? `<path d="${d}" stroke="none" fill="url(#texture${print})" opacity=".92"/>` : '';
  const stripe = 'M-61 -77C-59 -48 59 -48 61 -77V-46C59 -17 -59 -17 -61 -46Z';
  const square = 'M-62 -94Q-62 -99 -55 -98L18 -87Q25 -85 25 -79V-5Q25 2 18 1L-53 -10Q-62 -12 -62 -20Z';
  const triangle = 'M-68 -16L-18 -100Q-13 -109 -6 -99L48 -11Q54 0 41 0H-59Q-74 0 -68 -16Z';
  const geometry = [
    `<path fill="${side}" d="M-62 -94Q-62 -99 -56 -102L-19 -120Q-15 -122 -5 -120L55 -111Q63 -109 63 -101V-30Q63 -23 57 -19L24 0Q20 2 13 0L-56 -11Z"/>
    <path d="M-60 -98L-19 -120Q-15 -122 -5 -120L55 -111Q64 -109 57 -104L24 -84Z" fill="${lid}"/>
    <path d="${square}" fill="${body}"/>${pattern(square)}
    <path d="M-54 -85V-89L-19 -84M-8 -83L-4 -82" stroke="#fff8e6" opacity=".76" stroke-width="5" fill="none"/>
    <path d="M34 -10L55 -22" stroke="#541e44" opacity=".24" stroke-width="5"/>`,
    `<path d="M-62 -100V-22C-62 9 62 9 62 -22V-100Z" fill="url(#round${color})"/>
    ${pattern(stripe)}<ellipse cx="0" cy="-100" rx="62" ry="21" fill="${lid}"/>
    <path d="M-48 -101Q-44 -110 -15 -112M-5 -112H-1" fill="none" stroke="#fffcec" stroke-width="5" opacity=".85"/>
    <path d="M-49 -70V-32" stroke="#fff" stroke-width="8" opacity=".2"/>`,
    `<path d="M-14 -104L11 -116Q20 -121 25 -113L76 -26Q80 -18 71 -14L46 -1Z" fill="${side}"/>
    <path d="M-65 -13L-14 -104L11 -116Q20 -121 25 -113L-9 -95Z" fill="${lid}"/>
    <path d="${triangle}" fill="${body}"/>${pattern(triangle)}
    <path d="M-45 -39L-20 -82" stroke="#fff9e6" stroke-width="5" opacity=".64"/>
    <path d="M-55 -8H34" stroke="${side}" stroke-width="6" opacity=".45"/>`,
  ];
  return `<g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${geometry[shape]}</g>`;
}

export function studio(mount) {
  const clock = playback();
  mount.innerHTML = `<svg viewBox="0 0 780 488" aria-hidden="true" class="world">${defs}${wall()}
    ${x.map((cx) => `<ellipse cx="${cx}" cy="389" rx="80" ry="15" fill="#142533" opacity=".34"/>`).join('')}
    ${x.map((cx, i) => `<g id="toy${i}"><g class="load"></g></g>`).join('')}
    <g id="pointer"><path d="M-16 -15Q-21 -20 -14 -20H14Q21 -20 16 -15L4 -2Q0 2 -4 -2Z" fill="#ffda48" stroke="#20252a" stroke-linejoin="round" stroke-width="3.5"/></g>
    ${robot}<g id="signals"></g></svg>`;
  const get = (sel) => mount.querySelector(sel);
  const group = get('#carriage'),
    body = get('#pip'),
    pointer = get('#pointer'),
    gaze = get('#gaze');
  const loads = x.map((_, i) => get('#toy' + i));
  let old = null;
  let home = 1;
  const decor = {
    trap: `<g stroke="#9f4b2d"><defs><g id="gear"><circle r="29" stroke-width="12" stroke-dasharray="10.1 5.1"/><circle r="17"/><circle r="6"/></g></defs>
    <use href="#gear" transform="translate(121 202) rotate(26) scale(.75)"/>
    <use href="#gear" transform="translate(170 216) scale(.82)"/>
    <use href="#gear" transform="translate(590 208) rotate(35)"/><path d="M621 208H720M621 219H720"/></g>`,
    case: `<g stroke="#3c4983"><path fill="#fff2b2" opacity=".56" stroke="none" d="M0 48L180 350H370L85 48ZM780 48 600 350H410L695 48Z"/>
    <path d="M88 124v-15h15m99 0h15v15M88 200v15h15m99 0h15v-15" stroke-width="5"/>
    <g transform="translate(577 202) rotate(-13)"><circle r="27" stroke-width="6"/><path d="M19 19l28 28" stroke-width="11" stroke-linecap="round"/><path d="M-17 -1q1-13 14-16"/></g></g>`,
    tape: `<g stroke="#78509f" fill="#fff5d3"><path d="M42 210H114L164 160H237M8 199H105L158 146H199M767 244H690L633 187H563M770 260H685L630 203H598" fill="none" stroke-width="4"/>
    <circle cx="237" cy="160" r="7"/><circle cx="199" cy="146" r="7"/><circle cx="563" cy="187" r="7"/><circle cx="598" cy="203" r="7"/></g>`,
  };
  function theme(mode) {
    markup(get('#signals'), '');
    get('#decor').innerHTML = decor[mode] || '';
    get('.world').dataset.mode = mode || 'classic';
  }
  function mark(slots = [], head = 1) {
    hidePointer();
    point(1);
    home = head;
    group.style.transform = `translate(${x[head]}px,0)`;
    markup(
      get('#signals'),
      slots
        .map((slot, i) => {
          const count = slots.filter((v) => v === slot).length;
          const offset = slots.slice(0, i).filter((v) => v === slot).length - (count - 1) / 2;
          return `<g transform="translate(${x[slot] + offset * 43} 258)" stroke="${ink}" stroke-width="3.4">
       ${
         i === 0
           ? '<path d="M0 -22 7 -8 22 -6 11 5 14 20 0 13 -14 20 -11 5 -22 -6 -7 -8Z" fill="#ffcf2d"/>'
           : `<circle r="18" fill="${i === 1 ? '#8ff2dc' : '#f6b5ef'}"/><text font-family="Fredoka,sans-serif" text-anchor="middle" font-size="24" stroke="none" fill="#22252a" y="8">${i}</text>`
       }
      </g>`;
        })
        .join(''),
    );
  }
  function face(name) {
    const mask = get('#mood');
    if (mask.dataset.face === name) return;
    mask.dataset.face = name;
    mask.setAttribute('fill', name === 'oops' ? '#ff9d82' : '#a6ffeb');
    mask.setAttribute('stroke', mask.getAttribute('fill'));
    mask.setAttribute('stroke-width', '0');
    mask.innerHTML = faces[name];
  }
  function show(scene, aim, id, instant = false) {
    home = 1;
    get('#jawL').style.transform = get('#jawR').style.transform = '';
    for (const load of loads) load.firstElementChild.style.transform = '';
    text(get('#wallId'), id);
    const world = get('.world');
    world.classList.remove('grabbing');
    world.classList.toggle('still', instant);
    scene.forEach((item, i) => {
      const g = loads[item[0]],
        slot = old?.findIndex((t) => t[0] === item[0]);
      g.style.transform = `translate(${x[i]}px,390px)`;
      if (!old || old[slot].join() !== item.join()) {
        g.firstElementChild.innerHTML = toy(item);
        if (old && !instant && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          try {
            g.firstElementChild.animate?.(
              [{ transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }],
              { duration: 230 },
            );
          } catch {
            /* The new toy is already in its final position. */
          }
        }
      }
    });
    pointer.style.transform = `translate(${x[aim]}px,257px)`;
    pointer.style.opacity = '1';
    group.style.transform = 'translate(390px,0)';
    body.style.transform = 'translateY(0)';
    gaze.style.transform = `translateX(${(aim - 1) * 5}px)`;
    old = scene;
    face('idle');
    if (instant) {
      world.getBoundingClientRect();
      world.classList.remove('still');
    }
  }
  function hidePointer() {
    pointer.style.opacity = '0';
  }
  function point(i) {
    gaze.style.transform = `translateX(${(i - 1) * 6}px)`;
  }
  async function grab(scene, i, verdict, signal, click) {
    get('.world').classList.add('grabbing');
    const load = loads[scene[i][0]].firstElementChild;
    const closeL = get('#jawL'),
      closeR = get('#jawR');
    const speed = verdict === 'focus' ? 0.76 : 1;
    const animate = (node, frames, duration) => clock.move(node, frames, duration * speed, signal);
    const move = (a, b) => [{ transform: `translateY(${a}px)` }, { transform: `translateY(${b}px)` }];
    hidePointer();
    point(1);
    face('focus');
    await animate(
      group,
      [{ transform: `translateX(${x[home]}px)` }, { transform: `translateX(${x[i]}px)` }],
      i === home ? 100 : 315,
    );
    await animate(body, move(0, 100), 310);
    click();
    const spread = scene[i][0] === 2 ? 21 : 6;
    await Promise.all(
      [closeL, closeR].map((j, k) =>
        animate(
          j,
          [{ transform: 'translateX(0)' }, { transform: `translateX(${k ? -spread : spread}px)` }],
          130,
        ),
      ),
    );
    await Promise.all([animate(body, move(100, 49), 300), animate(load, move(0, -51), 300)]);
    face(verdict);
  }
  function review(scene, i, verdict, id) {
    show(scene, i, id, true);
    hidePointer();
    point(1);
    const spread = scene[i][0] === 2 ? 21 : 6;
    group.style.transform = `translateX(${x[i]}px)`;
    body.style.transform = 'translateY(49px)';
    loads[scene[i][0]].firstElementChild.style.transform = 'translateY(-51px)';
    get('#jawL').style.transform = `translateX(${spread}px)`;
    get('#jawR').style.transform = `translateX(${-spread}px)`;
    face(verdict);
  }
  return { show, grab, face, point, hidePointer, review, mark, theme, clock };
}
