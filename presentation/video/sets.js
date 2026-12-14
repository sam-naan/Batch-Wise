// Illustrated sets for the Batch Wise story, as SVG markup in a 1920 x 1080 world (panels use their own size).
// Flat vector, warm palette; elements that animate carry ids prefixed with the set name.
/* eslint-disable no-unused-vars */
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const BOOKS = ['#d9343f', '#1546c8', '#f2b705', '#159a8c', '#e2902a', '#7b4fc9', '#2f8f5b', '#f08a5d', '#3d5af1', '#b0412e'];

function shelf(x, y, w, h, rows, seed, dark) {
  const r = rng(seed);
  let s = `<rect x="${x - 14}" y="${y - 14}" width="${w + 28}" height="${h + 28}" rx="6" fill="${dark ? '#3a2718' : '#8a5a34'}"/>`;
  const rowH = h / rows;
  for (let i = 0; i < rows; i++) {
    const by = y + i * rowH;
    s += `<rect x="${x}" y="${by}" width="${w}" height="${rowH - 14}" fill="${dark ? '#1a1229' : '#5b3a22'}"/>`;
    let bx = x + 6;
    while (bx < x + w - 30) {
      const bw = 16 + r() * 22, bh = rowH * (.55 + r() * .35), c = BOOKS[Math.floor(r() * BOOKS.length)];
      if (r() < .1) { s += `<rect x="${bx}" y="${by + rowH - 14 - 20}" width="${bh}" height="20" rx="3" fill="${c}" opacity="${dark ? .7 : 1}"/>`; bx += bh + 4; continue; }
      s += `<rect x="${bx}" y="${by + rowH - 14 - bh}" width="${bw}" height="${bh}" rx="3" fill="${c}" opacity="${dark ? .72 : 1}"/><rect x="${bx + 4}" y="${by + rowH - 14 - bh + 10}" width="${bw - 8}" height="4" fill="#fff" opacity=".35"/>`;
      bx += bw + 3;
    }
    s += `<rect x="${x - 14}" y="${by + rowH - 14}" width="${w + 28}" height="14" fill="${dark ? '#4a3220' : '#a8703f'}"/>`;
  }
  return s;
}
function stars(n, seed, x0, y0, w, h, id) {
  const r = rng(seed); let s = `<g id="${id || ''}">`;
  for (let i = 0; i < n; i++) s += `<circle class="twinkle" cx="${x0 + r() * w}" cy="${y0 + r() * h}" r="${1 + r() * 2.4}" fill="#fff" data-ph="${r() * 6}"/>`;
  return s + '</g>';
}
function cloud(x, y, s, fill = '#fff', o = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})" opacity="${o}"><path d="M0 60 Q-6 20 34 18 Q44 -16 86 -6 Q112 -30 144 -4 Q184 -8 186 30 Q214 40 204 60Z" fill="${fill}"/></g>`;
}
function tree(x, y, s, c1 = '#2f8f5b', c2 = '#25774a') {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-10" y="-120" width="20" height="120" rx="6" fill="#7a5232"/><circle cx="0" cy="-160" r="70" fill="${c1}"/><circle cx="-50" cy="-120" r="48" fill="${c2}"/><circle cx="52" cy="-118" r="50" fill="${c2}"/><circle cx="-18" cy="-196" r="34" fill="#ffffff" opacity=".08"/></g>`;
}
function plant(x, y, s) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-34 0 L-26 -70 L26 -70 L34 0Z" fill="#d9773a"/><rect x="-32" y="-80" width="64" height="14" rx="4" fill="#e98c4c"/><path d="M0 -80 Q-60 -150 -70 -210 Q-10 -170 0 -80 Q10 -190 40 -240 Q40 -150 0 -80 Q50 -150 90 -170 Q60 -100 0 -80" fill="#2f8f5b"/></g>`;
}
function windowFrame(x, y, w, h, sky, inner = '') {
  return `<g><rect x="${x - 16}" y="${y - 16}" width="${w + 32}" height="${h + 32}" rx="10" fill="#f4efe6"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky}"/>
    <svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden">${inner}</svg>
    <path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="#f4efe6" stroke-width="14"/><rect x="${x - 26}" y="${y + h + 10}" width="${w + 52}" height="18" rx="6" fill="#e5dccb"/></g>`;
}
function clock(id, x, y, r, face = '#fff') {
  let ticks = '';
  for (let i = 0; i < 12; i++) ticks += `<rect x="-2" y="${-r + 8}" width="4" height="${i % 3 ? 8 : 14}" fill="#1c2346" transform="rotate(${i * 30})"/>`;
  return `<g transform="translate(${x},${y})"><circle r="${r + 8}" fill="#1c2346"/><circle r="${r}" fill="${face}"/>${ticks}
    <rect id="${id}-h" x="-4" y="${-r * .5}" width="8" height="${r * .5 + 6}" rx="4" fill="#1c2346"/><rect id="${id}-m" x="-3" y="${-r * .78}" width="6" height="${r * .78 + 6}" rx="3" fill="#d9343f"/><circle r="6" fill="#1c2346"/></g>`;
}
function grad(id, stops, x2 = 0, y2 = 1) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a ?? 1}"/>`).join('')}</linearGradient>`;
}

// ---------------------------------------------------------------- campus (dawn for the title, golden hour for the finale)
function setCampus(id, mood) {
  const sky = mood === 'dawn' ? [[0, '#5f9cf5'], [.55, '#cfe3ff'], [1, '#ffe2c2']] : [[0, '#3d5bd8'], [.45, '#f39a6b'], [.8, '#ffd38a'], [1, '#ffe9b8']];
  const sunY = mood === 'dawn' ? 760 : 700;
  let win = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) {
    if (c === 4) continue;
    const x = 520 + c * 100, y = 470 + r * 110;
    win += `<rect x="${x}" y="${y}" width="56" height="70" rx="6" fill="${mood === 'dawn' ? '#9fc2ff' : '#ffd88a'}" opacity="${mood === 'dawn' ? .9 : .95}"/><rect x="${x}" y="${y + 33}" width="56" height="5" fill="#e9dcc7"/>`;
  }
  let path = '', people = '';
  return `<defs>${grad(id + '-sky', sky)}<radialGradient id="${id}-sun"><stop offset="0" stop-color="#fff6cc"/><stop offset=".35" stop-color="#ffd36b" stop-opacity=".9"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>
  <rect y="-500" width="1920" height="1580" fill="url(#${id}-sky)"/>
  <g id="${id}-sun"><circle cx="1500" cy="${sunY}" r="330" fill="url(#${id}-sun)"/><circle cx="1500" cy="${sunY}" r="96" fill="#fff1b8"/></g>
  <g id="${id}-clouds">${cloud(180, 170, 1.3, '#fff', .9)}${cloud(1180, 120, 1.0, '#fff', .8)}${cloud(760, 250, .8, '#fff', .7)}${cloud(1620, 300, 1.1, '#fff', .75)}</g>
  <g id="${id}-birds" fill="none" stroke="#2b3a6b" stroke-width="5" stroke-linecap="round">${[[0, 0], [60, 24], [120, -10], [170, 30]].map(([x, y]) => `<path class="bird" d="M${x - 16} ${y} Q${x - 8} ${y - 10} ${x} ${y} Q${x + 8} ${y - 10} ${x + 16} ${y}"/>`).join('')}</g>
  <path d="M0 780 Q300 700 700 760 Q1100 820 1500 740 Q1760 700 1920 750 V1080 H0Z" fill="${mood === 'dawn' ? '#9fd0a4' : '#c8b56c'}" opacity=".7"/>
  <!-- college building -->
  <g>
    <rect x="470" y="420" width="980" height="400" fill="#f3e6d0"/>
    <rect x="470" y="400" width="980" height="34" fill="#c95b3c"/>
    <rect x="450" y="390" width="1020" height="16" rx="4" fill="#a8462b"/>
    ${win}
    <rect x="860" y="300" width="200" height="520" fill="#efdcc0"/>
    <path d="M840 300 L960 210 L1080 300Z" fill="#c95b3c"/>
    <circle cx="960" cy="380" r="44" fill="#fff"/><circle cx="960" cy="380" r="44" fill="none" stroke="#1c2346" stroke-width="8"/>
    <path d="M960 380 L960 352 M960 380 L980 390" stroke="#1c2346" stroke-width="6" stroke-linecap="round"/>
    <path d="M900 820 V640 Q960 580 1020 640 V820Z" fill="#7a5232"/><path d="M960 820 V610" stroke="#5b3a22" stroke-width="6"/>
    <rect x="880" y="470" width="160" height="36" rx="6" fill="#0b2a7a"/><text x="960" y="496" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="22" fill="#f2b705" letter-spacing="2">J C E</text>
    ${[500, 600, 700, 800, 1120, 1220, 1320, 1420].map((x) => `<rect x="${x - 8}" y="430" width="16" height="390" fill="#e5d3b6"/>`).join('')}
    <rect x="440" y="812" width="1040" height="24" fill="#d8c3a3"/>
  </g>
  ${tree(330, 860, 1.25)}${tree(1600, 870, 1.35, '#3a9a62', '#2b7c4e')}${tree(150, 900, .9, '#3a9a62', '#2b7c4e')}${tree(1800, 900, .9)}
  <path d="M0 840 Q480 820 960 850 Q1440 880 1920 840 V1080 H0Z" fill="${mood === 'dawn' ? '#6cc07a' : '#8fbf5a'}"/>
  <path d="M820 1080 Q900 900 960 836 Q1020 900 1100 1080Z" fill="#e8d6b4"/>
  ${[[120, 960], [420, 1010], [1400, 990], [1700, 1030], [700, 1040], [1250, 1050]].map(([x, y]) => `<path d="M${x} ${y} q8 -24 16 0 q8 -20 16 0" stroke="#4f9f52" stroke-width="5" fill="none"/>`).join('')}
  ${path}${people}`;
}

// ---------------------------------------------------------------- library at night
function setLibrary(id) {
  let lamp = '';
  return `<defs>${grad(id + '-wall', [[0, '#1f2a63'], [1, '#2c3a80']])}
    <radialGradient id="${id}-cone" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset=".7" stop-color="#ffc35a" stop-opacity=".18"/><stop offset="1" stop-color="#ffc35a" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-pool"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
  <rect width="1920" height="1080" fill="url(#${id}-wall)"/>
  ${windowFrame(140, 150, 380, 440, '#0e1640', `<rect width="380" height="440" fill="#121c52"/>${stars(40, 11, 0, 0, 380, 440, id + '-stars')}<circle cx="270" cy="110" r="52" fill="#fff4cf"/><circle cx="292" cy="96" r="46" fill="#121c52"/>${tree(80, 470, .9, '#0c1a3a', '#0a1430')}`)}
  ${shelf(1180, 120, 680, 700, 5, 7, true)}
  ${clock(id + '-clk', 760, 230, 70)}
  <rect x="0" y="880" width="1920" height="200" fill="#151b45"/>
  <rect x="0" y="872" width="1920" height="12" fill="#0f1438"/>
  <g id="${id}-lamp"><path d="M930 0 V210" stroke="#0f1438" stroke-width="6"/><path d="M860 270 L890 210 L970 210 L1000 270Z" fill="#f2b705"/><ellipse cx="930" cy="272" rx="70" ry="10" fill="#ffe7a3"/>
    <path d="M860 272 L560 900 L1300 900 L1000 272Z" fill="url(#${id}-cone)"/></g>
  <ellipse cx="930" cy="800" rx="460" ry="70" fill="url(#${id}-pool)"/>`;
}
function deskLibrary(id) { // drawn in front of the seated character
  return `<g><rect x="520" y="770" width="820" height="26" rx="8" fill="#a8703f"/><rect x="540" y="796" width="780" height="300" fill="#7a4e2c"/><rect x="560" y="830" width="740" height="10" fill="#6a4226"/>
    <g transform="translate(600,770)"><rect x="0" y="-36" width="170" height="36" rx="4" fill="#d9343f"/><rect x="10" y="-72" width="150" height="36" rx="4" fill="#1546c8"/><rect x="-6" y="-104" width="160" height="32" rx="4" fill="#159a8c"/><rect x="20" y="-132" width="130" height="28" rx="4" fill="#f2b705"/><rect x="6" y="-28" width="150" height="5" fill="#fff" opacity=".4"/></g>
    <g transform="translate(840,770)"><path d="M0 0 L130 -18 L130 0Z" fill="#fbe9d0"/><path d="M260 0 L130 -18 L130 0Z" fill="#f3dcb8"/><path d="M14 -8 L120 -20 M14 -2 L120 -12" stroke="#b9a382" stroke-width="2"/></g>
    <g transform="translate(1180,770)"><rect x="0" y="-70" width="62" height="70" rx="10" fill="#fff"/><path d="M62 -54 q28 0 28 20 q0 20 -28 20" stroke="#fff" stroke-width="10" fill="none"/><g id="${id}-steam" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"><path d="M18 -90 q-10 -20 0 -40 q10 -20 0 -40"/><path d="M42 -86 q-10 -20 0 -40 q10 -20 0 -40"/></g></g></g>`;
}

// ---------------------------------------------------------------- classroom
function setClassroom(id) {
  let planks = '';
  for (let x = -40; x < 1920; x += 140) planks += `<path d="M${x} 880 L${x - 120} 1080" stroke="#a8703f" stroke-width="3" opacity=".5"/>`;
  return `<defs>${grad(id + '-wall', [[0, '#fbeed6'], [1, '#f3dfbd']])}${grad(id + '-sky', [[0, '#8fc3ff'], [1, '#dff0ff']])}</defs>
  <rect width="1920" height="1080" fill="url(#${id}-wall)"/>
  <rect x="0" y="700" width="1920" height="180" fill="#e6c79a"/><rect x="0" y="700" width="1920" height="12" fill="#cfa877"/>
  <rect x="0" y="880" width="1920" height="200" fill="#c98f58"/>${planks}
  <!-- blackboard -->
  <rect x="210" y="130" width="960" height="500" rx="14" fill="#7a5232"/><rect x="232" y="152" width="916" height="456" rx="6" fill="#2f5d4a"/>
  <g fill="none" stroke="#f4f1e6" stroke-linecap="round" opacity=".92" font-family="Bricolage" >
    <text x="290" y="232" fill="#f4f1e6" stroke="none" font-size="50" font-weight="800" letter-spacing="2">DATA STRUCTURES</text>
    <text x="292" y="284" fill="#f2d16b" stroke="none" font-size="30" font-weight="600">Unit 4 · Trees &amp; Graphs</text>
    <g id="${id}-tree" stroke-width="5"><path d="M820 250 L740 350 M820 250 L900 350 M740 350 L700 450 M740 350 L780 450 M900 350 L940 450"/>
      ${[[820, 250], [740, 350], [900, 350], [700, 450], [780, 450], [940, 450]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="26" fill="#2f5d4a"/><text x="${x}" y="${y + 10}" text-anchor="middle" font-size="28" fill="#f4f1e6" stroke="none">${[8, 3, 10, 1, 6, 14][i]}</text>`).join('')}</g>
    <text x="292" y="380" fill="#f4f1e6" stroke="none" font-size="34">• BFS / DFS</text>
    <text x="292" y="432" fill="#f4f1e6" stroke="none" font-size="34">• Inorder traversal</text>
    <text x="292" y="484" fill="#f4f1e6" stroke="none" font-size="34">• O(log n) search</text>
    <path d="M290 540 Q420 520 560 545" stroke-width="4" opacity=".6"/>
  </g>
  <rect x="232" y="608" width="916" height="20" fill="#5b3a22"/><rect x="300" y="600" width="60" height="10" rx="3" fill="#fff"/><rect x="380" y="600" width="44" height="10" rx="3" fill="#f2d16b"/>
  ${windowFrame(1400, 160, 380, 400, `url(#${id}-sky)`, `${cloud(40, 60, .7)}${tree(250, 440, 1.0)}${tree(80, 470, .7, '#3a9a62', '#2b7c4e')}`)}
  ${clock(id + '-clk', 1290, 210, 52)}
  <g transform="translate(1290,330)"><rect x="-70" y="0" width="140" height="190" rx="6" fill="#fff" stroke="#e0a100" stroke-width="5"/><text x="0" y="40" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="24" fill="#0b2a7a">TIMETABLE</text>${[70, 100, 130, 160].map((y) => `<rect x="-52" y="${y - 12}" width="104" height="12" rx="4" fill="#c9d6f2"/>`).join('')}</g>
  <!-- teacher's desk -->
  <g transform="translate(140,720)"><rect x="0" y="0" width="300" height="24" rx="6" fill="#a8703f"/><rect x="14" y="24" width="272" height="170" fill="#8a5a34"/><rect x="40" y="-46" width="90" height="46" rx="4" fill="#1546c8"/><rect x="50" y="-70" width="70" height="24" rx="4" fill="#d9343f"/><path d="M200 0 v-60 M190 -60 h20" stroke="#5b3a22" stroke-width="6"/><circle cx="200" cy="-74" r="16" fill="#2f8f5b"/></g>`;
}

// ---------------------------------------------------------------- corridor
function setCorridor(id) {
  let tiles = '';
  for (let x = 0; x < 1920; x += 160) tiles += `<path d="M${x} 860 L${x - 60} 1080" stroke="#b8bfd6" stroke-width="3"/>`;
  let arches = '';
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 470;
    arches += `<g transform="translate(${x},0)"><path d="M0 700 V300 Q130 170 260 300 V700Z" fill="#a9d3ff"/><svg x="0" y="170" width="260" height="530">${tree(130, 560, 1.1)}${cloud(10, 70, .55)}</svg><path d="M0 700 V300 Q130 170 260 300 V700" fill="none" stroke="#f4efe6" stroke-width="22"/></g>`;
  }
  return `<defs>${grad(id + '-wall', [[0, '#e8ecf8'], [1, '#d6dcef']])}<linearGradient id="${id}-beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></linearGradient></defs>
  <rect width="1920" height="1080" fill="url(#${id}-wall)"/>
  ${arches}
  ${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * 470 + 40}" y="200" width="60" height="660" fill="#c8cfe6"/><rect x="${i * 470 + 30}" y="190" width="80" height="20" fill="#b3bbd8"/>`).join('')}
  <rect x="0" y="120" width="1920" height="70" fill="#0b2a7a"/>
  <text x="960" y="168" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="34" fill="#f2b705" letter-spacing="8">DEPARTMENT OF COMPUTER SCIENCE &amp; ENGINEERING</text>
  <!-- notice board -->
  <g transform="translate(1410,330)"><rect x="0" y="0" width="300" height="230" rx="8" fill="#a8703f"/><rect x="12" y="12" width="276" height="206" fill="#d9b98a"/>
    <g transform="translate(34,30) rotate(-4)"><rect width="120" height="130" fill="#fff"/><text x="60" y="36" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="20" fill="#d9343f">PROJECT</text><text x="60" y="62" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="20" fill="#d9343f">REVIEW</text><text x="60" y="98" text-anchor="middle" font-family="Atkinson" font-weight="700" font-size="22" fill="#0f1b3d">10:00 AM</text><circle cx="60" cy="6" r="7" fill="#1546c8"/></g>
    <g transform="translate(168,40) rotate(5)"><rect width="100" height="80" fill="#fff6a8"/><path d="M14 26 H86 M14 44 H86 M14 62 H60" stroke="#9a8f5a" stroke-width="4"/><circle cx="50" cy="6" r="7" fill="#d9343f"/></g>
    <g transform="translate(170,140) rotate(-3)"><rect width="96" height="62" fill="#c9e8ff"/><path d="M12 22 H84 M12 40 H64" stroke="#6f8fb0" stroke-width="4"/></g></g>
  <rect x="0" y="852" width="1920" height="228" fill="#eef1f8"/><rect x="0" y="852" width="1920" height="12" fill="#b3bbd8"/>${tiles}
  <path d="M120 864 L520 864 L760 1080 L-60 1080Z" fill="url(#${id}-beam)" opacity=".6"/><path d="M1060 864 L1460 864 L1700 1080 L880 1080Z" fill="url(#${id}-beam)" opacity=".6"/>
  ${plant(1830, 880, 1)}`;
}

// ---------------------------------------------------------------- canteen
function setCanteen(id) {
  let tiles = '';
  for (let x = 0; x < 1920; x += 60) for (let y = 640; y < 880; y += 60) if (((x + y) / 60) % 2 === 0) tiles += `<rect x="${x}" y="${y}" width="60" height="60" fill="#f6d9a8"/>`;
  let snacks = '';
  for (let i = 0; i < 6; i++) snacks += `<path d="M${1210 + i * 70} 596 l26 -40 l26 40z" fill="#e2a64a"/>`;
  return `<defs>${grad(id + '-wall', [[0, '#ffe8c4'], [1, '#ffd9a3']])}<radialGradient id="${id}-glow"><stop offset="0" stop-color="#fff3c4" stop-opacity=".8"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient></defs>
  <rect width="1920" height="1080" fill="url(#${id}-wall)"/>
  <rect x="0" y="640" width="1920" height="240" fill="#fbe7c3"/>${tiles}
  <!-- counter -->
  <rect x="1080" y="200" width="760" height="110" rx="14" fill="#d9343f"/><text x="1460" y="278" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="64" fill="#fff" letter-spacing="6">CANTEEN</text>
  <g transform="translate(1120,340)"><rect width="280" height="190" rx="10" fill="#1f3b2e"/><text x="24" y="48" font-family="Bricolage" font-weight="800" font-size="30" fill="#f2d16b">TODAY</text>
    ${[['Masala chai', '₹10'], ['Samosa', '₹15'], ['Masala dosa', '₹40']].map(([a, b], i) => `<text x="24" y="${96 + i * 38}" font-family="Atkinson" font-size="26" fill="#f4f1e6">${a}</text><text x="256" y="${96 + i * 38}" text-anchor="end" font-family="Atkinson" font-weight="700" font-size="26" fill="#f2d16b">${b}</text>`).join('')}</g>
  <rect x="1180" y="540" width="460" height="70" rx="10" fill="rgba(255,255,255,.55)" stroke="#fff" stroke-width="4"/>${snacks}
  <rect x="1060" y="610" width="800" height="40" rx="8" fill="#a8703f"/><rect x="1080" y="650" width="760" height="230" fill="#c98f58"/>
  <g transform="translate(1700,520)"><rect x="0" y="0" width="90" height="90" rx="18" fill="#c0c7d8"/><path d="M90 30 q40 0 30 50" stroke="#c0c7d8" stroke-width="12" fill="none"/><rect x="30" y="-14" width="30" height="16" rx="6" fill="#8b93a8"/>
    <g id="${id}-steam" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"><path d="M30 -24 q-12 -24 0 -48 q12 -24 0 -48"/><path d="M60 -24 q-12 -24 0 -48 q12 -24 0 -48"/></g></g>
  ${[300, 760, 1240, 1640].map((x) => `<g id="${id}-pend-${x}"><path d="M${x} 0 V120" stroke="#3a2718" stroke-width="4"/><path d="M${x - 50} 170 Q${x} 100 ${x + 50} 170Z" fill="#0b2a7a"/><circle cx="${x}" cy="176" r="16" fill="#fff3c4"/><circle cx="${x}" cy="190" r="120" fill="url(#${id}-glow)" opacity=".6"/></g>`).join('')}
  ${windowFrame(140, 200, 420, 340, '#a9d3ff', `${cloud(30, 50, .7)}${tree(320, 400, .9)}${tree(110, 420, .7, '#3a9a62', '#2b7c4e')}`)}
  ${plant(80, 880, 1.2)}${plant(1000, 880, .9)}
  <rect x="0" y="880" width="1920" height="200" fill="#d6b48a"/><rect x="0" y="872" width="1920" height="14" fill="#c09666"/>`;
}
function tableCanteen(id) {
  return `<g><ellipse cx="760" cy="1060" rx="420" ry="30" fill="rgba(0,0,0,.15)"/><rect x="380" y="790" width="760" height="30" rx="12" fill="#f2b705"/><rect x="400" y="820" width="720" height="16" fill="#d99a00"/><rect x="720" y="836" width="80" height="230" fill="#7a5232"/>
    <g transform="translate(560,790)"><path d="M0 0 L40 0 L36 -56 L4 -56Z" fill="rgba(255,255,255,.7)" stroke="#d6dbe8" stroke-width="3"/><path d="M5 -40 L35 -40 L36 -4 L4 -4Z" fill="#b0702a"/></g>
    <g transform="translate(900,790)"><ellipse cx="0" cy="-6" rx="70" ry="14" fill="#fff"/><path d="M-36 -14 l20 -30 l20 30z M6 -16 l20 -30 l20 30z" fill="#e2a64a"/></g></g>`;
}

// ---------------------------------------------------------------- hostel room (night)
function setHostel(id) {
  let lights = '';
  for (let i = 0; i < 14; i++) { const x = 140 + i * 120, y = 110 + Math.sin(i * .9) * 24 + (i % 2) * 10; lights += `<circle class="fairy" cx="${x}" cy="${y + 12}" r="11" fill="${['#ffd36b', '#ff9a8a', '#9fd8ff', '#c7a6ff'][i % 4]}" data-ph="${i * .7}"/>`; }
  return `<defs>${grad(id + '-wall', [[0, '#2a2f6b'], [1, '#3b3486']])}<radialGradient id="${id}-glow"><stop offset="0" stop-color="#8fb3ff" stop-opacity=".55"/><stop offset="1" stop-color="#8fb3ff" stop-opacity="0"/></radialGradient></defs>
  <rect width="1920" height="1080" fill="url(#${id}-wall)"/>
  <path d="M60 100 Q500 170 960 110 Q1400 60 1860 120" stroke="#1a1d45" stroke-width="4" fill="none"/>${lights}
  ${windowFrame(1300, 230, 420, 380, '#121c52', `<rect width="420" height="380" fill="#121c52"/>${stars(36, 23, 0, 0, 420, 380, id + '-stars')}<circle cx="110" cy="100" r="46" fill="#fff4cf"/>${tree(300, 420, .9, '#0c1a3a', '#0a1430')}`)}
  <g transform="translate(240,250) rotate(-3)"><rect width="250" height="320" rx="6" fill="#f2b705"/><rect x="16" y="16" width="218" height="200" fill="#1546c8"/><path d="M16 216 L90 120 L140 180 L180 140 L234 216Z" fill="#0b2a7a"/><circle cx="180" cy="70" r="26" fill="#fff4cf"/><text x="125" y="268" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="34" fill="#0b2a7a">DREAM</text><text x="125" y="302" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="34" fill="#0b2a7a">BUILD</text></g>
  ${shelf(560, 300, 340, 200, 2, 31, true)}
  <rect x="0" y="860" width="1920" height="220" fill="#241f55"/>
  <g transform="translate(1540,860)"><rect x="-120" y="-150" width="240" height="20" rx="6" fill="#7a4e2c"/><rect x="-110" y="-130" width="20" height="130" fill="#5b3a22"/><rect x="90" y="-130" width="20" height="130" fill="#5b3a22"/><path d="M-60 -150 L-40 -230 M-40 -230 L0 -200" stroke="#d9d9e6" stroke-width="8" fill="none"/><path d="M-30 -250 L30 -190 L-10 -170Z" fill="#f2b705"/></g>`;
}
function bedHostel(id) {
  return `<g><rect x="220" y="760" width="1060" height="70" rx="30" fill="#f4efe6"/><path d="M200 800 Q240 770 320 780 L1240 780 Q1300 790 1300 840 L1300 1080 L200 1080Z" fill="#e26d5c"/>
    <path d="M200 860 Q700 820 1300 880 M200 950 Q700 910 1300 970" stroke="#c9554a" stroke-width="10" fill="none" opacity=".7"/>
    <rect x="160" y="600" width="60" height="480" rx="12" fill="#7a4e2c"/><rect x="1280" y="680" width="50" height="400" rx="12" fill="#7a4e2c"/>
    <ellipse cx="1060" cy="770" rx="150" ry="46" fill="#fff"/></g>`;
}

// ---------------------------------------------------------------- vignette rooms for the app flow
function setPriyaRoom(id) {
  return `<defs>${grad(id + '-wall', [[0, '#ffd8c2'], [1, '#ffc4a6']])}${grad(id + '-sky', [[0, '#ff9a6b'], [1, '#ffd38a']])}</defs>
  <rect width="1920" height="1080" fill="url(#${id}-wall)"/>
  ${windowFrame(1180, 180, 520, 420, `url(#${id}-sky)`, `<circle cx="380" cy="320" r="70" fill="#fff1b8"/>${tree(120, 460, 1)}${cloud(30, 60, .8, '#fff', .8)}`)}
  ${shelf(220, 220, 520, 260, 2, 41, false)}
  ${plant(860, 760, 1.1)}
  <rect x="0" y="860" width="1920" height="220" fill="#c98f58"/>`;
}
function deskPriya(id) {
  return `<g><rect x="260" y="770" width="1200" height="26" rx="8" fill="#f4efe6"/><rect x="300" y="796" width="1120" height="300" fill="#e5dccb"/>
    <g transform="translate(1040,770)"><path d="M0 0 L300 0 L310 16 L-10 16Z" fill="#c9cfdd"/><path d="M20 0 L-30 -200 L250 -200 L300 0Z" fill="#2a3146"/><path d="M30 -10 L-14 -188 L240 -188 L284 -10Z" fill="#dfe7ff"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="${10 + i * 6}" y="${-160 + i * 30}" width="${180 - i * 20}" height="12" rx="5" fill="${i ? '#9aa6c8' : '#1546c8'}" transform="skewX(-14)"/>`).join('')}</g>
    <g transform="translate(420,770)"><rect x="0" y="-60" width="56" height="60" rx="8" fill="#159a8c"/><path d="M56 -46 q24 0 24 16 q0 16 -24 16" stroke="#159a8c" stroke-width="9" fill="none"/></g></g>`;
}
function setRohanDesk(id) {
  let code = '';
  const r = rng(5);
  for (let i = 0; i < 9; i++) code += `<rect x="${30 + (i % 3) * 20}" y="${36 + i * 30}" width="${80 + r() * 180}" height="12" rx="5" fill="${['#7fd1a8', '#9fb7ff', '#f2b705', '#ff9a8a'][i % 4]}"/>`;
  return `<defs>${grad(id + '-wall', [[0, '#26315f'], [1, '#1b244c']])}</defs>
  <rect width="1920" height="1080" fill="url(#${id}-wall)"/>
  <g transform="translate(1080,200)"><rect width="640" height="400" rx="20" fill="#101631"/><rect x="18" y="18" width="604" height="364" rx="10" fill="#0d1330"/>${code}<g transform="translate(330,0)">${code}</g><rect x="300" y="400" width="40" height="80" fill="#2a3146"/><rect x="230" y="470" width="180" height="20" rx="8" fill="#2a3146"/></g>
  <g transform="translate(200,220)"><rect width="300" height="380" rx="10" fill="#f2b705" opacity=".95"/><text x="150" y="70" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="40" fill="#0b2a7a">SHIP IT</text><path d="M60 140 L150 280 L240 140" stroke="#0b2a7a" stroke-width="22" fill="none"/></g>
  ${[[620, 280, '#fff6a8'], [700, 320, '#c9e8ff'], [640, 400, '#ffc9d6']].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="80" height="80" fill="${c}" transform="rotate(${[-6, 4, -2][i]} ${x} ${y})"/>`).join('')}
  <rect x="0" y="860" width="1920" height="220" fill="#151b3d"/>`;
}
function deskRohan(id) {
  return `<g><rect x="200" y="770" width="1500" height="26" rx="8" fill="#3a4260"/><rect x="240" y="796" width="1420" height="300" fill="#2a3146"/>
    <g transform="translate(1180,770)"><path d="M0 0 L260 0 L268 14 L-8 14Z" fill="#9aa3bd"/><rect x="30" y="-12" width="200" height="12" rx="4" fill="#6b7393"/></g>
    <g transform="translate(400,770)"><rect x="0" y="-64" width="60" height="64" rx="10" fill="#d9343f"/><text x="30" y="-24" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="20" fill="#fff">&lt;/&gt;</text></g></g>`;
}

// ---------------------------------------------------------------- impact panels (800 x 1000)
function panelExam(id) {
  let desks = '';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) desks += `<rect x="${40 + c * 190 + r * 40}" y="${520 + r * 90}" width="150" height="18" rx="4" fill="#a8703f" opacity="${.5 + r * .3}"/>`;
  return `<rect width="800" height="1000" fill="#eaf0ff"/><rect y="0" width="800" height="110" fill="#0b2a7a"/><text x="400" y="74" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="46" fill="#f2b705" letter-spacing="6">EXAM HALL</text>
    ${clock(id + '-clk', 660, 220, 50)}${desks}<rect x="0" y="760" width="800" height="240" fill="#c9d6f2"/>`;
}
function panelExamDesk() {
  return `<g><rect x="120" y="760" width="560" height="22" rx="6" fill="#a8703f"/><rect x="150" y="782" width="500" height="230" fill="#8a5a34"/><g transform="translate(300,760)"><rect x="0" y="-10" width="200" height="12" fill="#fff"/><path d="M20 -4 H160" stroke="#1546c8" stroke-width="3"/></g></g>`;
}
function panelLab(id) {
  let code = '';
  for (let i = 0; i < 7; i++) code += `<rect x="${40 + (i % 3) * 18}" y="${40 + i * 34}" width="${120 + ((i * 53) % 160)}" height="14" rx="6" fill="${['#7fd1a8', '#9fb7ff', '#f2b705'][i % 3]}"/>`;
  return `<rect width="800" height="1000" fill="#1f2a63"/><g transform="translate(110,120)"><rect width="580" height="340" rx="18" fill="#0d1330" stroke="#3a4260" stroke-width="10"/>${code}<g id="${id}-ok" transform="translate(470,250)"><circle r="44" fill="#2f8f5b"/><path d="M-20 0 l14 14 l26 -28" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/></g></g>
<rect x="0" y="780" width="800" height="220" fill="#151b3d"/>`;
}
function panelLabDesk() {
  return `<g><rect x="60" y="780" width="680" height="22" rx="6" fill="#3a4260"/><rect x="90" y="802" width="620" height="220" fill="#2a3146"/></g>`;
}
function panelOffer(id) {
  return `<defs>${grad(id + '-sky', [[0, '#ffe7a3'], [1, '#ffc46b']])}</defs><rect width="800" height="1000" fill="url(#${id}-sky)"/>
    <g opacity=".5">${[...Array(12)].map((_, i) => `<path d="M400 420 L${400 + Math.cos(i * Math.PI / 6) * 900} ${420 + Math.sin(i * Math.PI / 6) * 900} L${400 + Math.cos(i * Math.PI / 6 + .18) * 900} ${420 + Math.sin(i * Math.PI / 6 + .18) * 900}Z" fill="#fff"/>`).join('')}</g>
    <rect x="0" y="860" width="800" height="140" fill="#e0a100"/>`;
}
