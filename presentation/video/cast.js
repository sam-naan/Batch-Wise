// Cartoon cast for the Batch Wise story: flat-vector characters built from SVG parts, posed every frame.
// A character's origin is between its feet; +y is down. pose() takes angles in degrees (0 = arm or leg hanging).
/* eslint-disable no-unused-vars */
const SVGNS = 'http://www.w3.org/2000/svg';

const CAST = {
  aarav: {
    skin: '#c98b5e', skinDark: '#a86f47', hair: '#1d1410', shirt: '#3d6fd8', shirt2: '#2c56b5', pants: '#2c3a63', shoe: '#5b3a24',
    hairStyle: 'quiff', outfit: 'check', backpack: '#e2902a', lanyard: true,
  },
  rohan: {
    skin: '#a8724b', skinDark: '#8a5a37', hair: '#17110e', shirt: '#2f6b52', shirt2: '#255643', pants: '#36373f', shoe: '#e9e6df',
    hairStyle: 'messy', outfit: 'hoodie', beard: true, headphones: '#20222b',
  },
  ananya: {
    skin: '#d29a6c', skinDark: '#b57e52', hair: '#241712', shirt: '#f2b705', shirt2: '#d99a00', pants: '#f4efe6', shoe: '#b0412e',
    hairStyle: 'ponytail', outfit: 'kurti', earrings: '#f2c14e', female: true,
  },
  priya: {
    skin: '#c88d60', skinDark: '#a8714a', hair: '#1a1210', shirt: '#159a8c', shirt2: '#0f7c70', pants: '#efe8dc', shoe: '#6b3f2a',
    hairStyle: 'long', outfit: 'kurti', dupatta: '#f08a5d', female: true, glasses: false,
  },
  prof: {
    skin: '#b98058', skinDark: '#9a6540', hair: '#2a2321', grey: '#9c958f', shirt: '#9b2f4a', shirt2: '#7a2139', pants: '#9b2f4a', shoe: '#3a2a22',
    hairStyle: 'bun', outfit: 'saree', border: '#f2c14e', glasses: true, female: true, bindi: true,
  },
};

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function svgFrag(parent, html) { // parse an SVG snippet into a <g>
  const g = el('g', {}, parent);
  g.innerHTML = html;
  return g;
}

// ---------------------------------------------------------------- building a character
let UID = 0;
function buildCharacter(name, parent, extra = {}) {
  const c = { ...CAST[name], ...extra, name, uid: ++UID };
  const root = el('g', { class: 'char', 'data-name': name }, parent);
  const P = {};
  P.root = root;
  el('ellipse', { cx: 0, cy: 0, rx: 86, ry: 15, fill: 'rgba(10,16,40,.22)' }, root);
  P.flip = el('g', {}, root);
  P.bob = el('g', {}, P.flip);

  // legs (hidden by a saree)
  const leg = (x) => {
    const g = el('g', { transform: `translate(${x},-190)` }, P.bob);
    if (c.outfit !== 'saree') {
      el('rect', { x: -21, y: -6, width: 42, height: 178, rx: 19, fill: c.pants }, g);
      el('path', { d: 'M-22 168 Q-24 186 2 188 L30 188 Q44 186 40 176 Q34 166 18 166 L-20 166Z', fill: c.shoe }, g);
    }
    return g;
  };
  P.legB = leg(-26);
  P.legF = leg(26);

  // back arm, then backpack, then body
  P.armB = arm(c, P.bob, -64);
  if (c.backpack) {
    svgFrag(P.bob, `<rect x="-92" y="-372" width="70" height="150" rx="26" fill="${c.backpack}"/><rect x="-86" y="-300" width="58" height="56" rx="16" fill="#c97818"/>`);
  }
  P.body = el('g', { transform: 'translate(0,-190)' }, P.bob);
  torso(c, P.body);
  // head
  P.head = el('g', { transform: 'translate(0,-368)' }, P.bob);
  head(c, P.head, P);
  // front arm
  P.armF = arm(c, P.bob, 64);
  return { c, P, name, state: {} };
}

function arm(c, parent, x) {
  const sleeve = c.outfit === 'saree' ? c.shirt2 : c.shirt;
  const g = el('g', { transform: `translate(${x},-352)` }, parent);
  el('rect', { x: -17, y: -12, width: 34, height: 104, rx: 17, fill: sleeve }, g);
  const fore = el('g', { transform: 'translate(0,88)' }, g);
  const longSleeve = c.outfit === 'hoodie' || c.outfit === 'check';
  el('rect', { x: -14, y: -6, width: 28, height: 90, rx: 14, fill: longSleeve ? sleeve : c.skin }, fore);
  if (longSleeve) el('rect', { x: -15, y: 62, width: 30, height: 12, rx: 6, fill: c.shirt2 }, fore);
  const hand = el('g', { transform: 'translate(0,88)' }, fore);
  el('circle', { cx: 0, cy: 6, r: 18, fill: c.skin }, hand);
  const prop = el('g', {}, hand);
  return { g, fore, hand, prop, x };
}

function torso(c, g) {
  const s = c.shirt, s2 = c.shirt2;
  if (c.outfit === 'saree') {
    svgFrag(g, `
      <path d="M-58 -2 Q-70 90 -82 186 L82 186 Q70 90 58 -2Z" fill="${s}"/>
      <path d="M-82 176 L82 176 L82 188 L-82 188Z" fill="${c.border}"/>
      <path d="M-20 0 L-12 186 M0 0 L2 186 M20 0 L16 186" stroke="${s2}" stroke-width="5" opacity=".6"/>
      <path d="M-62 -172 Q-72 -90 -58 0 L58 0 Q70 -90 62 -172 Q0 -190 -62 -172Z" fill="${s2}"/>
      <path d="M-62 -172 Q-10 -150 58 0 L30 0 Q-10 -110 -66 -150Z" fill="${s}"/>
      <path d="M-58 -160 Q-6 -134 44 -8" stroke="${c.border}" stroke-width="7" fill="none"/>
      <path d="M44 -170 Q52 -60 70 30 L84 26 Q70 -70 62 -170Z" fill="${s}"/>`);
    return;
  }
  const kurti = c.outfit === 'kurti';
  const len = kurti ? 120 : 0;
  svgFrag(g, `<path d="M-62 -172 Q-72 -90 -60 ${len} L60 ${len} Q72 -90 62 -172 Q0 -190 -62 -172Z" fill="${s}"/>`);
  if (c.outfit === 'check') {
    let lines = '';
    for (let x = -56; x <= 56; x += 22) lines += `<path d="M${x} -176 L${x} 0" stroke="${s2}" stroke-width="6" opacity=".55"/>`;
    for (let y = -160; y <= -6; y += 24) lines += `<path d="M-64 ${y} L64 ${y}" stroke="#ffffff" stroke-width="3" opacity=".22"/>`;
    svgFrag(g, `<clipPath id="clip-${c.uid}"><path d="M-62 -172 Q-72 -90 -60 0 L60 0 Q72 -90 62 -172 Q0 -190 -62 -172Z"/></clipPath><g clip-path="url(#clip-${c.uid})">${lines}</g>
      <path d="M-24 -178 L0 -146 L24 -178 L14 -186 L0 -168 L-14 -186Z" fill="#f4f6fb"/>
      <path d="M0 -146 L0 -6" stroke="${s2}" stroke-width="4"/>
      <rect x="-60" y="-14" width="120" height="16" rx="6" fill="#20283f"/>`);
  }
  if (c.outfit === 'hoodie') {
    svgFrag(g, `<path d="M-46 -180 Q0 -150 46 -180 Q30 -200 0 -198 Q-30 -200 -46 -180Z" fill="${s2}"/>
      <path d="M-14 -160 L-18 -110 M14 -160 L18 -110" stroke="#e8eef0" stroke-width="4" stroke-linecap="round"/>
      <path d="M-40 -70 L40 -70 L34 -24 L-34 -24Z" fill="${s2}"/><rect x="-62" y="-12" width="124" height="14" rx="6" fill="${s2}"/>`);
  }
  if (kurti) {
    svgFrag(g, `<path d="M-18 -180 Q0 -150 18 -180" stroke="${s2}" stroke-width="6" fill="none"/>
      <path d="M-60 ${len - 14} L60 ${len - 14}" stroke="${s2}" stroke-width="8"/>
      <path d="M0 -150 L0 -60" stroke="${s2}" stroke-width="3" stroke-dasharray="6 8"/>`);
    if (c.dupatta) svgFrag(g, `<path d="M-66 -176 Q0 -130 66 -176 L60 -150 Q0 -104 -60 -150Z" fill="${c.dupatta}"/><path d="M58 -170 Q76 -60 70 40 L52 36 Q58 -60 44 -160Z" fill="${c.dupatta}"/>`);
  }
  if (c.lanyard) svgFrag(g, `<path d="M-24 -176 L-6 -96 L6 -96 L24 -176" stroke="#d9343f" stroke-width="5" fill="none"/><rect x="-16" y="-98" width="32" height="40" rx="5" fill="#fff"/><rect x="-10" y="-90" width="20" height="12" rx="2" fill="#3346b8"/>`);
}

function head(c, g, P) {
  el('rect', { x: -16, y: -18, width: 32, height: 30, rx: 10, fill: c.skinDark }, g);
  P.tilt = el('g', {}, g);
  const h = P.tilt;
  // hair behind the head
  if (c.hairStyle === 'long') svgFrag(h, `<path d="M-74 -96 Q-86 10 -62 70 L62 70 Q86 10 74 -96 Q0 -170 -74 -96Z" fill="${c.hair}"/>`);
  if (c.hairStyle === 'ponytail') svgFrag(h, `<path d="M-52 -110 Q-120 -96 -112 -20 Q-104 30 -82 50 Q-92 0 -80 -40 Q-70 -80 -44 -86Z" fill="${c.hair}"/><circle cx="-58" cy="-104" r="10" fill="${c.shirt}"/>`);
  if (c.hairStyle === 'bun') svgFrag(h, `<circle cx="-50" cy="-120" r="30" fill="${c.hair}"/><path d="M-62 -128 Q-50 -110 -30 -126" stroke="${c.grey}" stroke-width="5" fill="none"/>`);
  if (c.headphones) svgFrag(h, `<path d="M-74 -70 Q-80 -160 0 -164 Q80 -160 74 -70" stroke="${c.headphones}" stroke-width="12" fill="none"/>`);
  // ears and face
  el('ellipse', { cx: -64, cy: -64, rx: 12, ry: 17, fill: c.skinDark }, h);
  el('ellipse', { cx: 64, cy: -64, rx: 12, ry: 17, fill: c.skinDark }, h);
  el('path', { d: 'M-64 -90 Q-66 -10 0 6 Q66 -10 64 -90 Q60 -150 0 -152 Q-60 -150 -64 -90Z', fill: c.skin }, h);
  if (c.beard) svgFrag(h, `<path d="M-58 -46 Q-50 4 0 8 Q50 4 58 -46 Q40 -20 0 -18 Q-40 -20 -58 -46Z" fill="${c.hair}" opacity=".35"/>`);
  if (c.earrings) svgFrag(h, `<circle cx="-64" cy="-42" r="6" fill="${c.earrings}"/><circle cx="64" cy="-42" r="6" fill="${c.earrings}"/>`);
  const f = el('g', {}, h); P.feat = f;
  // cheeks
  el('ellipse', { cx: -38, cy: -40, rx: 12, ry: 7, fill: '#e2735f', opacity: .28 }, f);
  el('ellipse', { cx: 38, cy: -40, rx: 12, ry: 7, fill: '#e2735f', opacity: .28 }, f);
  // eyes
  P.eyes = el('g', {}, f);
  P.eyeOpen = [];
  for (const x of [-25, 25]) {
    const e = el('g', { transform: `translate(${x},-70)` }, P.eyes);
    const open = el('g', {}, e);
    el('ellipse', { cx: 0, cy: 0, rx: 8.5, ry: 11, fill: '#1b1626' }, open);
    el('circle', { cx: 3, cy: -4, r: 3.2, fill: '#fff' }, open);
    P.eyeOpen.push(open);
  }
  P.eyeHappy = svgFrag(f, `<path d="M-34 -68 Q-25 -80 -16 -68 M16 -68 Q25 -80 34 -68" stroke="#1b1626" stroke-width="5" fill="none" stroke-linecap="round"/>`);
  if (c.glasses) svgFrag(f, `<g fill="rgba(255,255,255,.12)" stroke="#2a2328" stroke-width="4"><rect x="-44" y="-86" width="36" height="30" rx="10"/><rect x="8" y="-86" width="36" height="30" rx="10"/><path d="M-8 -74 L8 -74"/></g>`);
  // brows
  P.browL = el('path', { d: 'M-12 0 L12 0', stroke: c.hair, 'stroke-width': 6, 'stroke-linecap': 'round', transform: 'translate(-25,-94)' }, f);
  P.browR = el('path', { d: 'M-12 0 L12 0', stroke: c.hair, 'stroke-width': 6, 'stroke-linecap': 'round', transform: 'translate(25,-94)' }, f);
  if (c.bindi) el('circle', { cx: 0, cy: -100, r: 4.5, fill: '#c0263b' }, f);
  // nose and mouth
  el('path', { d: 'M-4 -58 Q-8 -44 2 -42', stroke: c.skinDark, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, f);
  P.mouth = el('g', { transform: 'translate(0,-24)' }, f);
  P.mouthShapes = {
    smile: svgFrag(P.mouth, '<path d="M-16 -4 Q0 10 16 -4" stroke="#5a1f22" stroke-width="5" fill="none" stroke-linecap="round"/>'),
    grin: svgFrag(P.mouth, '<path d="M-20 -6 Q0 22 20 -6Z" fill="#5a1f22"/><path d="M-12 4 Q0 12 12 4 Q0 0 -12 4Z" fill="#e0646c"/>'),
    talk: svgFrag(P.mouth, '<ellipse cx="0" cy="0" rx="11" ry="9" fill="#5a1f22"/><ellipse cx="0" cy="4" rx="7" ry="3" fill="#e0646c"/>'),
    sad: svgFrag(P.mouth, '<path d="M-14 4 Q0 -8 14 4" stroke="#5a1f22" stroke-width="5" fill="none" stroke-linecap="round"/>'),
    flat: svgFrag(P.mouth, '<path d="M-12 0 L12 0" stroke="#5a1f22" stroke-width="5" stroke-linecap="round"/>'),
    o: svgFrag(P.mouth, '<ellipse cx="0" cy="0" rx="7" ry="9" fill="#5a1f22"/>'),
  };
  P.talkShape = P.mouthShapes.talk.firstChild;
  // hair on top
  const hs = {
    quiff: `<path d="M-66 -86 Q-74 -150 -10 -160 Q40 -172 62 -140 Q78 -118 66 -84 Q58 -116 30 -120 Q20 -100 -10 -112 Q-40 -118 -54 -96 Z" fill="${c.hair}"/>`,
    messy: `<path d="M-68 -80 Q-80 -146 -30 -162 Q-20 -176 4 -166 Q24 -180 44 -160 Q80 -150 70 -80 Q60 -112 40 -116 L36 -102 L20 -120 L4 -104 L-12 -122 L-26 -104 L-40 -118 Q-58 -110 -68 -80Z" fill="${c.hair}"/>`,
    ponytail: `<path d="M-66 -80 Q-76 -150 0 -156 Q70 -154 68 -84 Q50 -126 10 -128 Q-20 -100 -50 -110 Q-60 -100 -66 -80Z" fill="${c.hair}"/>`,
    long: `<path d="M-68 -60 Q-76 -150 0 -156 Q74 -152 68 -60 Q60 -120 4 -128 L0 -120 Q-56 -120 -68 -60Z" fill="${c.hair}"/>`,
    bun: `<path d="M-66 -82 Q-72 -150 0 -156 Q70 -152 66 -82 Q56 -126 4 -132 Q-50 -128 -66 -82Z" fill="${c.hair}"/><path d="M-20 -150 Q10 -144 40 -128" stroke="${c.grey}" stroke-width="5" fill="none"/>`,
  };
  svgFrag(h, hs[c.hairStyle]);
  if (c.headphones) svgFrag(h, `<rect x="-88" y="-92" width="26" height="44" rx="11" fill="${c.headphones}"/><rect x="62" y="-92" width="26" height="44" rx="11" fill="${c.headphones}"/><rect x="66" y="-84" width="16" height="28" rx="7" fill="#3d5af1"/>`);
}

// ---------------------------------------------------------------- props held in a hand
const PROPS = {
  phone: '<g transform="translate(-14,-30) rotate(-8)"><rect x="0" y="0" width="34" height="62" rx="7" fill="#151a33"/><rect x="3" y="5" width="28" height="50" rx="4" fill="#7fa6ff" class="glow"/><rect x="11" y="2" width="12" height="3" rx="1.5" fill="#000"/></g>',
  marker: '<rect x="-5" y="-40" width="10" height="44" rx="4" fill="#2f8f5b"/><rect x="-5" y="-48" width="10" height="10" rx="3" fill="#1d5e3b"/>',
  book: '<g transform="translate(-30,-26)"><rect x="0" y="0" width="60" height="44" rx="4" fill="#d9343f"/><rect x="4" y="4" width="52" height="36" rx="3" fill="#fbe9d0"/><path d="M30 4 L30 40" stroke="#c9a98a" stroke-width="2"/></g>',
  tea: '<g transform="translate(-14,-34)"><path d="M0 0 L28 0 L24 38 L4 38Z" fill="rgba(255,255,255,.55)" stroke="#d6dbe8" stroke-width="2"/><path d="M2 12 L26 12 L24 36 L4 36Z" fill="#b0702a"/></g>',
  laptop: '<g transform="translate(-150,-8)"><rect x="0" y="-108" width="164" height="108" rx="9" fill="#aab3c9"/><rect x="0" y="-108" width="164" height="108" rx="9" fill="none" stroke="#8b93a8" stroke-width="4"/><path d="M70 -62 l12 -10 l12 10 l-12 10z" fill="#eef1f8"/><rect x="-8" y="0" width="180" height="12" rx="5" fill="#6b7393"/></g>',
  pen: '<rect x="-4" y="-34" width="8" height="40" rx="3" fill="#1546c8" transform="rotate(20)"/>',
  letter: '<g transform="translate(-40,-96) rotate(-8)"><rect x="0" y="0" width="92" height="118" rx="5" fill="#fff" stroke="#c9d6f2" stroke-width="3"/><rect x="10" y="12" width="44" height="10" rx="3" fill="#1546c8"/><path d="M10 36 H80 M10 50 H80 M10 64 H62" stroke="#9aa6c8" stroke-width="4"/><circle cx="68" cy="94" r="13" fill="#f2b705"/><path d="M61 94 l5 5 l9 -10" stroke="#fff" stroke-width="3.5" fill="none"/></g>',
  paper: '<g transform="translate(-26,-50) rotate(-6)"><rect x="0" y="0" width="54" height="70" rx="3" fill="#fff" stroke="#cdd5ea" stroke-width="2"/><path d="M8 14 H46 M8 24 H46 M8 34 H36" stroke="#9aa6c8" stroke-width="3"/><circle cx="40" cy="54" r="8" fill="#f2b705"/></g>',
};

// ---------------------------------------------------------------- posing
// s: { x, y, scale, face (1 right / -1 left), walk (phase or null), bob, tilt, armF:[shoulder, elbow], armB:[..],
//      legF, legB, mouth, talk (bool), brows ('neutral'|'up'|'worried'|'angry'|'happy'), eyes ('open'|'happy'|'closed'),
//      propF, propB, lookX }
function pose(ch, s, T) {
  const { P } = ch;
  const sc = s.scale ?? 1;
  P.root.setAttribute('transform', `translate(${s.x},${s.y}) scale(${sc})`);
  P.root.style.opacity = s.o ?? 1;
  P.flip.setAttribute('transform', `scale(${s.face ?? 1},1)`);
  let bob = (s.bob ?? 0) + Math.sin(T * 2.1 + (ch.name.length)) * 2.2; // breathing
  let legF = s.legF ?? 0, legB = s.legB ?? 0, aF = s.armF ? [...s.armF] : [8, -6], aB = s.armB ? [...s.armB] : [-8, 6];
  if (s.walk != null) {
    const w = s.walk;
    legF = 24 * Math.sin(w); legB = -24 * Math.sin(w);
    bob += -Math.abs(Math.sin(w)) * 9;
    if (!s.armF) aF = [-20 * Math.sin(w), -18];
    if (!s.armB) aB = [20 * Math.sin(w), -18];
  }
  P.bob.setAttribute('transform', `translate(0,${bob})`);
  P.legF.setAttribute('transform', `translate(26,-190) rotate(${legF})`);
  P.legB.setAttribute('transform', `translate(-26,-190) rotate(${legB})`);
  P.body.setAttribute('transform', `translate(0,-190) scale(1,${1 + Math.sin(T * 2.1 + ch.name.length) * .008})`);
  const setArm = (a, ang) => { a.g.setAttribute('transform', `translate(${a.x},-352) rotate(${ang[0]})`); a.fore.setAttribute('transform', `translate(0,88) rotate(${ang[1]})`); a.prop.setAttribute('transform', `rotate(${-ang[0] - ang[1]})`); };
  setArm(P.armF, aF); setArm(P.armB, aB);
  for (const [a, key] of [[P.armF, 'propF'], [P.armB, 'propB']]) {
    const want = s[key] || '';
    if (a.prop.dataset.p !== want) { a.prop.dataset.p = want; a.prop.innerHTML = want ? PROPS[want] : ''; }
  }
  P.head.setAttribute('transform', `translate(${s.lookX ?? 0},${-368 + (s.nod ?? 0)})`);
  P.feat.setAttribute('transform', `translate(${s.turn ?? 9},${s.lookY ?? 0})`);
  P.tilt.setAttribute('transform', `rotate(${(s.tilt ?? 0) + Math.sin(T * 1.3 + ch.name.length * 2) * 1.5})`);
  // eyes: blink every few seconds
  const ph = (T + ch.name.length * .7) % 3.7;
  const blink = ph < .13 ? Math.abs(ph - .065) / .065 : 1;
  const eyes = s.eyes || 'open';
  P.eyes.style.display = eyes === 'open' || eyes === 'closed' ? '' : 'none';
  P.eyeOpen.forEach((e) => e.setAttribute('transform', `scale(1,${eyes === 'closed' ? .12 : Math.max(.1, blink)})`));
  P.eyeHappy.style.display = eyes === 'happy' ? '' : 'none';
  // brows
  const B = { neutral: [0, 0, 0], up: [0, 0, -8], worried: [-14, 14, -2], angry: [14, -14, 2], happy: [-6, 6, -6] }[s.brows || 'neutral'];
  P.browL.setAttribute('transform', `translate(-25,${-94 + B[2]}) rotate(${B[0]})`);
  P.browR.setAttribute('transform', `translate(25,${-94 + B[2]}) rotate(${B[1]})`);
  // mouth
  let m = s.mouth || 'smile';
  if (s.talk) { m = 'talk'; const open = .25 + .75 * Math.abs(Math.sin(T * 11.3 + Math.sin(T * 3.7) * 2)); P.talkShape.setAttribute('ry', 2 + 9 * open); }
  for (const k in P.mouthShapes) P.mouthShapes[k].style.display = k === m ? '' : 'none';
}

// Keyframed poses: keys = [[t, {..state}], ...]; numbers interpolate (eased), the rest switch at the key.
const FILLED = new WeakMap();
function track(keys0, t) { // each key inherits the fields it leaves out from the key before it
  let keys = FILLED.get(keys0);
  if (!keys) { let acc = {}; keys = keys0.map(([kt, v]) => { acc = { ...acc, ...v }; return [kt, acc]; }); FILLED.set(keys0, keys); }
  let a = keys[0], b = keys[0];
  for (let i = 0; i < keys.length; i++) { if (keys[i][0] <= t) { a = keys[i]; b = keys[i + 1] || keys[i]; } }
  // a key is reached at its time; the move into it takes 0.45 s, or the whole gap for keys marked 'span' (walks)
  const span = b[0] - a[0], dur = keys0[keys.indexOf(b)][2] === 'span' ? span : Math.min(span, keys0[keys.indexOf(b)][2] ?? .45);
  const u = span > 0 ? Math.max(0, Math.min(1, (t - (b[0] - dur)) / dur)) : 0;
  const e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const out = {};
  const keysAll = new Set([...Object.keys(a[1]), ...Object.keys(b[1])]);
  for (const k of keysAll) {
    const va = a[1][k] ?? b[1][k], vb = b[1][k] ?? va;
    if (typeof va === 'number' && typeof vb === 'number') out[k] = va + (vb - va) * e;
    else if (Array.isArray(va) && Array.isArray(vb)) out[k] = va.map((x, i) => x + (vb[i] - x) * e);
    else out[k] = va;
  }
  return out;
}
