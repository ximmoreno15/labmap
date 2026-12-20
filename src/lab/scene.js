import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BENCH_INFO, HZ, LOCATIONS } from './layout.js';

/* Units are feet: x runs along the row of benches, z from the equipment wall toward the windows. */
const IX = [0, 12, 24, 36.1, 48.2, 60.2, 72.3], IW = 5.67, Z0 = 8.3, Z1 = 33.3, CH = 3, SZ0 = Z0 + 3.4, LV = [CH + 1.4, CH + 2.7, CH + 4];
const px = v => (v - 130) / 18, pz = v => (v - 510) / 18;
const IN = 1 / 12;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Container shapes: lathe profiles normalised to radius 1 and height 1. */
const T = {
  jar: { p: [[0, 0], [.97, 0], [1, .03], [1, .8], [.9, .86], [.8, .88]], cap: [.84, .86, .14], lab: [.12, .72] },
  boston: { p: [[0, 0], [.96, 0], [1, .04], [1, .62], [.9, .72], [.55, .8], [.42, .84], [.42, .88]], cap: [.47, .86, .12], lab: [.1, .56] },
  vial: { p: [[0, 0], [1, 0], [1, .8], [.85, .84], [.85, .86]], cap: [.92, .84, .16], lab: [.15, .66] },
  jug: { p: [[0, 0], [.96, 0], [1, .05], [1, .62], [.8, .78], [.4, .88], [.33, .92]], cap: [.37, .91, .08], lab: [.12, .55] },
  hdpe: { p: [[0, 0], [.97, 0], [1, .03], [1, .74], [.75, .84], [.5, .87], [.5, .9]], cap: [.56, .88, .1], lab: [.12, .66] },
  pail: { p: [[0, 0], [.9, 0], [1, .88], [1.03, .9]], cap: [1.07, .88, .1], lab: [.2, .7], lr: .96 },
};
for (const k in T) T[k].g = new THREE.LatheGeometry(T[k].p.map(([x, y]) => new THREE.Vector2(x, y)), 20);
const CAPG = new THREE.CylinderGeometry(1, 1, 1, 20); CAPG.translate(0, .5, 0);
const RINGG = new THREE.CylinderGeometry(1.04, 1.04, 1, 20, 1, true); RINGG.translate(0, .5, 0);
const CLR = { white: 0xf5f4ef, natural: 0xdfe6e2, amber: 0x6a3511, glass: 0xcfdee2, red: 0xd3262a, blue: 0x2a58a6, black: 0x1d1d1d };
for (const k in CLR) CLR[k] = new THREE.Color(CLR[k]);
export const KIND = { jar: 'plastic jar', boston: 'glass bottle', vial: 'small vial', jug: 'gallon jug', hdpe: 'plastic bottle', pail: 'large tub' };

/* Shape, size and colour of a container from brand, amount and contents, using vendors' standard packaging (inches). */
export function container(r) {
  const a = String(r.amt).replace(/,/g, ''), t = (r.p + ' ' + r.cn).toLowerCase(), b = r.br.toLowerCase();
  let ml = null, g = null, m;
  if ((m = a.match(/(\d[\d.]*)\s*(ml|l|liter|litre|gal|fl\s*oz)\b/i))) { const v = +m[1], u = m[2].toLowerCase(); ml = v * (u === 'ml' ? 1 : u[0] === 'l' ? 1000 : u === 'gal' ? 3785 : 29.6); }
  else if ((m = a.match(/(\d[\d.]*)\s*(kg|mg|g|lb|oz)\b/i))) { const v = +m[1], u = m[2].toLowerCase(); g = v * { kg: 1000, mg: .001, g: 1, lb: 454, oz: 28.35 }[u]; }
  else if (/tablet/i.test(a)) g = 25;
  else if (/\b(solution|solvent|liquid|ethanol|methanol|isopropanol|acetone|chloroform|oil|resin)\b/.test(t)) ml = 500;
  else g = 100;
  const sigma = /sigma|aldrich|merck|millipore|supelco|fluka/.test(b), fisher = /fisher|thermo|acros|invitrogen|gibco/.test(b);
  let type, body, cap, dh;
  if (ml != null) {
    const org = /koptec|ethanol|methanol|acetone|chloroform|dichloromethane|hexane|toluene|ether|tetrahydrofuran|dimethylformamide|dmso|dimethyl sulfoxide|alcohol|propanol|amine|acrylate|aldehyde|thiol|mercapto|anhydrous|octadecene|aniline|pyridine|formamide|benz|xylene|solvent/.test(t + ' ' + b);
    const acid = /hydrochloric|sulfuric|nitric|phosphoric|acetic acid|hydrofluoric/.test(t);
    if (ml >= 3000) { type = 'jug'; dh = [6, 11.5]; body = /koptec/.test(b) ? 'amber' : 'natural'; cap = body === 'amber' ? 'black' : 'white'; }
    else {
      const row = [[30, 1.4, 3], [60, 1.7, 3.6], [120, 1.95, 4.4], [260, 2.5, 5.6], [550, 3, 6.9], [1100, 3.5, 8.8], [1e9, 5, 11.2]].find(x => ml <= x[0]); dh = [row[1], row[2]];
      if (org) { type = 'boston'; body = 'amber'; cap = 'black'; } else if (acid) { type = 'boston'; body = 'glass'; cap = 'white'; } else { type = 'hdpe'; body = 'natural'; cap = fisher ? 'blue' : sigma ? 'red' : 'white'; }
    }
  } else if (g <= 1.5 || /sciencell/.test(b)) { type = 'vial'; dh = g < .05 ? [.9, 1.6] : [1.1, 2]; body = /tci/.test(b) ? 'amber' : 'glass'; cap = sigma ? 'red' : 'black'; }
  else if (g > 2600) { type = 'pail'; dh = [8.5, 8]; body = 'white'; cap = sigma || /aladdin/.test(b) ? 'red' : 'white'; }
  else {
    const row = [[10, 1.3, 2.1], [30, 1.8, 2.9], [60, 2.2, 3.4], [110, 2.5, 3.9], [260, 3.1, 4.7], [550, 3.6, 5.6], [1100, 4.3, 7], [1e9, 5.5, 9]].find(x => g <= x[0]); dh = [row[1], row[2]]; type = 'jar';
    if (/tci/.test(b) && g <= 110) { body = 'amber'; cap = 'white'; } else if (/alfa|acros/.test(b) && g <= 110) { body = 'glass'; cap = 'white'; } else { body = 'white'; cap = sigma || /aladdin/.test(b) ? 'red' : fisher ? 'blue' : 'white'; }
  }
  return { type, body, cap, R: dh[0] * IN / 2, H: dh[1] * IN };
}

function brand(b) {
  const l = b.toLowerCase();
  if (/aladdin/.test(l)) return { n: 'aladdin', bg: '#fff', fg: '#169c9c', dots: 1 };
  if (/supelco/.test(l)) return { n: 'Supelco', bg: '#d8232a', fg: '#fff' };
  if (/merck|millipore/.test(l)) return { n: 'MERCK', bg: '#503291', fg: '#fff' };
  if (/fluka/.test(l)) return { n: 'Fluka', bg: '#d8232a', fg: '#fff' };
  if (/aldrich/.test(l) && !/sigma/.test(l)) return { n: 'ALDRICH', bg: '#d8232a', fg: '#fff' };
  if (/sigma/.test(l)) return { n: /aldrich/.test(l) ? 'SIGMA-ALDRICH' : 'SIGMA', bg: '#d8232a', fg: '#fff' };
  if (/alfa/.test(l)) return { n: 'Alfa Aesar', bg: '#e2591b', fg: '#fff' };
  if (/acros/.test(l)) return { n: 'ACROS', bg: '#1c4f9c', fg: '#fff' };
  if (/fisher/.test(l)) return { n: 'Fisher Chemical', bg: '#1c4f9c', fg: '#fff' };
  if (/thermo/.test(l)) return { n: 'Thermo Scientific', bg: '#e1261c', fg: '#fff' };
  if (/tci/.test(l)) return { n: 'TCI', bg: '#0a8a4a', fg: '#fff' };
  if (/koptec/.test(l)) return { n: 'KOPTEC', bg: '#c41e3a', fg: '#fff' };
  return { n: b.slice(0, 24), bg: '#5c6670', fg: '#fff' };
}
function wrap(g, t, w, max) {
  const words = t.split(/\s+/), out = []; let line = '';
  for (const wd of words) { const tt = line ? line + ' ' + wd : wd; if (g.measureText(tt).width > w && line) { out.push(line); line = wd; if (out.length === max) break; } else line = tt; }
  if (out.length < max && line) out.push(line);
  if (out.length === max && words.join(' ') !== out.join(' ')) out[max - 1] = out[max - 1].replace(/\s*\S*$/, '…');
  return out;
}
function drawLabel(g, x, y, r) {
  const W = 256, H = 128, b = brand(r.br);
  g.save(); g.translate(x, y); g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, W, H);
  g.fillStyle = b.bg; g.fillRect(0, 0, W, 30); g.fillStyle = b.fg; g.font = '800 19px Inter,Arial,sans-serif'; g.textBaseline = 'middle'; g.fillText(b.n, 10, 16);
  if (b.dots) { ['#e94f4f', '#f2b632', '#4cae4c', '#3b7dd8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(W - 60 + i * 13, 15, 4.5, 0, 7); g.fill(); }); g.fillStyle = '#169c9c'; g.fillRect(0, 29, W, 2); }
  g.fillStyle = '#1c1c1c'; g.font = '700 18px Inter,Arial,sans-serif'; g.textBaseline = 'top';
  const nm = r.p.replace(/\s*\(.*?\)\s*/g, ' ').trim() || r.p;
  wrap(g, nm, r.h === 'Low' ? 236 : 186, 2).forEach((l, i) => g.fillText(l, 10, 38 + i * 21));
  g.fillStyle = '#555'; g.font = '500 14px Inter,Arial,sans-serif'; g.fillText([r.amt, r.cat].filter(Boolean).join('   '), 10, H - 22);
  const dia = cx => { g.save(); g.translate(cx, H - 44); g.rotate(Math.PI / 4); g.fillStyle = '#fff'; g.fillRect(-15, -15, 30, 30); g.strokeStyle = '#d8232a'; g.lineWidth = 4; g.strokeRect(-15, -15, 30, 30); g.restore(); g.fillStyle = '#111'; g.font = '900 22px Arial'; g.textAlign = 'center'; g.fillText('!', cx, H - 56); g.textAlign = 'left'; };
  if (r.h !== 'Low') dia(W - 30); if (r.h === 'Hazardous') dia(W - 58);
  g.restore();
}
function pack(reg, items) {
  const len = reg.a1 - reg.a0, dep = Math.abs(reg.d1 - reg.d0), lanes = Math.max(1, Math.floor(dep / .36)), lw = (reg.d1 - reg.d0) / lanes;
  for (let sc = 1; sc > .25; sc *= .9) {
    const out = []; let lev = 0, ok = true; const cur = new Array(lanes).fill(0);
    for (const it of items) {
      const D = it.R * 2 * sc, need = Math.min(lanes, Math.max(1, Math.ceil(D / Math.abs(lw) - .1))); let placed = false;
      while (lev < reg.ys.length) {
        let best = 0, bc = 1e9;
        for (let l = 0; l + need <= lanes; l++) { const c = Math.max(...cur.slice(l, l + need)); if (c < bc - 1e-6) { bc = c; best = l; } }
        if (bc + D <= len) { for (let l = best; l < best + need; l++) cur[l] = bc + D + .025; out.push({ a: reg.a0 + bc + D / 2, d: reg.d0 + lw * (best + need / 2), y: reg.ys[lev], sc }); placed = true; break; }
        lev++; cur.fill(0);
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return out;
  }
  return items.map(() => ({ a: reg.a0, d: reg.d0, y: reg.ys[0], sc: .25 }));
}

export function createLabScene({ stage, canvas, labelsEl, tipEl, onSelect }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 600);
  const C = new OrbitControls(cam, canvas); C.enableDamping = true; C.maxPolarAngle = Math.PI * .49; C.minDistance = 1.2; C.maxDistance = 180;
  const CX = 31, CZ = 17, V3 = { p: [0, 0, 0], t: [CX, 0, CZ] }, VT = { p: [0, 0, 0], t: [CX, 0, CZ + 2] };
  const frame = () => { const k = Math.max(1, 1.35 / cam.aspect); V3.p = [CX - 6, 62 * k, CZ + 80 * k]; VT.p = [CX, cam.aspect > 1.2 ? 96 : 110 * k, CZ + 2.01]; };
  frame(); cam.position.set(...V3.p); C.target.set(...V3.t);
  S.add(new THREE.HemisphereLight(0xffffff, 0x8a8f88, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(CX - 25, 60, CZ + 40); sun.target.position.set(CX, 0, CZ); S.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 40, bottom: -40, near: 10, far: 160 }); sun.shadow.bias = -.0008;

  const M = {};
  const mat = (k, o = {}) => M[k] || (M[k] = new THREE.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0 }, o)));
  mat('top', { color: 0x2a2c2e, roughness: .55 }); mat('oak', { color: 0xc99a62 }); mat('shelf', { color: 0xd6a96d, roughness: .7 }); mat('rail', { color: 0xb7bcc0, roughness: .5 }); mat('post', { color: 0xe2e4e6 }); mat('equip', { color: 0xc3c9cc }); mat('white', { color: 0xf0f1ee, roughness: .6 }); mat('box', { color: 0xb98a58, roughness: .95 }); mat('boxw', { color: 0xeeece6, roughness: .95 }); mat('yel', { color: 0xf0c21a, roughness: .55 }); mat('hood', { color: 0xf3f3f0, roughness: .5 }); mat('dark', { color: 0x34383b }); mat('panel', { color: 0x9ea4a8, roughness: .45, metalness: .2 }); mat('orange', { color: 0xe8731c, transparent: true, opacity: .8, roughness: .3 }); mat('blue', { color: 0x2f6fc4, roughness: .5 }); mat('red', { color: 0xc92a2a, roughness: .5 }); mat('incub', { color: 0xdfe2e3, roughness: .5 }); mat('rack', { color: 0x1e2124 }); mat('floor'); mat('wall', { transparent: true, opacity: .5 });
  const box = (x0, y0, z0, x1, y1, z1, m, cast = true, par = S) => { const g = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), m); g.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.castShadow = cast; g.receiveShadow = true; par.add(g); return g; };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const tex = (lines, fg, bg) => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 160); g.fillStyle = fg; g.textAlign = 'center'; lines.forEach(([t, sz, y]) => { g.font = `800 ${sz}px Inter,Arial,sans-serif`; g.fillText(t, 128, y); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(92, 40), mat('floor')); floor.rotation.x = -Math.PI / 2; floor.position.set(36.5, 0, 17.5); floor.receiveShadow = true; S.add(floor);
  const grid = new THREE.GridHelper(92, 46, 0x000000, 0x000000); grid.position.set(36.5, .01, 17.5); grid.scale.z = 40 / 92; grid.material.transparent = true; grid.material.opacity = .07; S.add(grid);
  box(-7.4, 0, -.4, 80.6, 9, 0, mat('wall'), false); box(-7.4, 0, 0, -7, 9, 37.5, mat('wall'), false);

  const HOV = [], DOORS = [];
  const tip = (m, t) => { m.userData.tip = t; HOV.push(m); return m; };

  /* Islands: sink and oak pillar at the aisle end, black top, oak drawers, grey service rail, three oak shelves a side. */
  const GAPS = { 2: { R: [[23.55, 25.65]] }, 3: { L: [[15, 17.1]], R: [[23.55, 25.65]] } };
  const run = (x0, x1, gaps) => { let z = Z0; (gaps || []).forEach(([a, b]) => { box(x0, .3, z, x1, CH - .12, a, mat('oak')); z = b; }); box(x0, .3, z, x1, CH - .12, Z1, mat('oak')); };
  IX.forEach((x, k) => {
    const xc = x + IW / 2, gp = GAPS[k] || {};
    const plinth = (x0, x1, gaps) => { let z = Z0 + .05; (gaps || []).forEach(([a, b]) => { box(x0, 0, z, x1, .3, a, mat('dark')); z = b; }); box(x0, 0, z, x1, .3, Z1 - .05, mat('dark')); };
    plinth(x + .1, xc, gp.L); plinth(xc, x + IW - .1, gp.R);
    run(x + .05, xc, gp.L); run(xc, x + IW - .05, gp.R);
    box(x - .06, CH - .12, Z0 - .06, x + IW + .06, CH, Z1 + .06, mat('top'));
    tip(box(xc - .8, 0, Z0 + 1.95, xc + .8, 9, Z0 + 3.35, mat('oak')), 'Oak pillar');
    tip(box(xc - .7, CH + .9, Z0 + 1.9, xc + .7, CH + 4, Z0 + 1.95, mat('rack')), 'Drying rack');
    box(xc - .22, CH, SZ0, xc + .22, CH + 1.05, Z1 - .2, mat('rail'));
    for (let z = SZ0 + .1; z <= Z1 - .2; z += 4.1) box(xc - .05, CH + 1.05, z, xc + .05, LV[2] + .3, z + .1, mat('post'));
    [-1, 1].forEach(sd => LV.forEach(y => box(xc + sd * .12, y - .07, SZ0, xc + sd * 1.15, y, Z1 - .2, mat('shelf'))));
    [-1, 1].forEach(sd => { let z = SZ0 + .2; while (z < Z1 - 1.4) { const L = .8 + rnd() * 1.6, H = .45 + rnd() * .75; if (rnd() < .7) box(xc + sd * .2, LV[2], z, xc + sd * 1.08, LV[2] + H, z + L, mat(rnd() < .55 ? 'box' : 'boxw')); z += L + .15 + rnd() * 1.2; } });
    if (k % 2 === 1) tip(box(x + 1.3, CH, Z0 + .25, x + IW - 1.3, CH + .06, Z0 + 1.8, mat('white')), 'Sink');
  });

  /* Back wall, left to right as in the photos. */
  [['SZ040', '-80 °C freezer', 235, 305, 6.6, 'white', 3.3], ['SZ011', 'Equipment SZ011', 310, 352, 3, 'equip'], ['SZ016', 'Fridge / freezer', 420, 472, 5.6, 'white'], ['SZ017', 'Fridge / freezer', 480, 532, 5.6, 'white'], ['SZ005', 'Refrigerator', 541, 617, 5.7, 'white', 2.4], ['SZ007', 'Incubators (stacked)', 623, 668, 6.4, 'incub', 2.3], ['HS017', 'Fridge / freezer', 1392, 1447, 5.7, 'white']]
    .forEach(([c, n, a, b, h, m, d = 2.6]) => tip(box(px(a) + .05, 0, .05, px(b) - .05, h, d, mat(m)), c + ' · ' + n));
  [1.2, 4.4].forEach(y => box(px(623) + .25, y, 2.3, px(668) - .25, y + 1.6, 2.33, mat('glass2', { color: 0x5d6a72, roughness: .2 })));
  const EP = px(745);
  tip(box(EP + .1, 1.3, .02, EP + 1.3, 6.3, .3, mat('panel')), 'Electrical panel');
  tip(box(EP + 1.5, 0, .1, EP + 2.9, 2.7, 1.9, mat('dark')), 'Drawer cart');
  box(px(810), 0, 0, px(850), 9, 1, mat('wall'), false);
  const TB0 = px(860), TB1 = px(983);
  box(TB0, 2.5, .1, TB1, 2.62, 2.4, mat('panel')); [[TB0 + .1, .15], [TB1 - .2, .15], [TB0 + .1, 2.2], [TB1 - .2, 2.2]].forEach(([x, z]) => box(x, 0, z, x + .1, 2.5, z + .1, mat('panel')));
  tip(box(TB0 + .3, 2.62, .5, TB0 + 1.3, 3.3, 1.5, mat('white')), 'SZ025 · Formlabs 3D printer'); tip(box(TB0 + .35, 3.3, .55, TB0 + 1.25, 4.1, 1.45, mat('orange')), 'SZ025 · Formlabs 3D printer');
  tip(box(TB0 + 1.7, 2.62, .4, TB0 + 4, 3.4, 2, mat('blue')), 'SZ025 · Desktop laser engraver');
  [5, 6, 7].forEach(y => { box(TB0, y - .06, .02, TB1, y, 1.1, mat('shelf')); let x = TB0 + .1; while (x < TB1 - .8) { const w = .6 + rnd() * .5; box(x, y, .1, x + w, y + .7, 1, mat(rnd() < .8 ? 'boxw' : 'box')); x += w + .05; } });
  tip(box(px(990), 0, .2, px(1050), 2.3, 2.2, mat('dark')), 'SZ019 · Laser cutter'); tip(box(px(990) + .1, 2.3, .3, px(1050) - .1, 3.3, 2.1, mat('blue')), 'SZ019 · Laser cutter');
  tip(box(px(1057), 0, .2, px(1167), 2.3, 2.4, mat('dark')), 'HS015 · Universal laser cutter'); tip(box(px(1057) + .1, 2.3, .3, px(1167) - .1, 3.4, 2.3, mat('red')), 'HS015 · Universal laser cutter');
  const ISL_EQ = [['SZ022', 'PCR instrument', 128, 232, 680, 720, 1], ['SZ008', 'Equipment SZ008', 128, 180, 780, 928, 1.1], ['SZ009', 'Equipment SZ009', 188, 233, 780, 815, 1], ['SZ010', 'Equipment SZ010', 188, 233, 855, 905, 1], ['SZ004', 'Equipment SZ004', 346, 412, 760, 788, 1], ['SZ001', 'Equipment SZ001', 587, 640, 680, 720, 1.2], ['SZ035', 'Microscope Olympus CKX31', 565, 605, 740, 780, 1.2], ['SZ037', 'Microscope station with PC', 562, 623, 845, 970, 1.2], ['SZ006', 'Equipment SZ006', 617, 679, 975, 1057, 1], ['SZ003', 'Equipment SZ003', 780, 832, 760, 845, 1.1], ['SZ002', 'Equipment SZ002', 780, 830, 875, 920, 1], ['SZ033', '3D printer and sample prep station', 992, 1043, 740, 792, 1.2], ['SZ023', 'Plate reader SpectraMax M3', 998, 1040, 878, 920, 1.1]];
  ISL_EQ.forEach(([c, n, a, b, y0, y1, h]) => tip(box(px(a) + .05, CH, pz(y0) + .05, px(b) - .05, CH + h, pz(y1) - .05, mat('equip')), c + ' · ' + n));

  /* Cabinets are built facing +z in a local frame, then turned to face the aisle. */
  function cabinet(face, x0, z0, x1, z1, y0, y1, m, shelves, label, doors) {
    const g = new THREE.Group(); let W, D;
    if (face === '+z') { g.position.set(x0, 0, z0); W = x1 - x0; D = z1 - z0; }
    else if (face === '-x') { g.position.set(x1, 0, z0); g.rotation.y = -Math.PI / 2; W = z1 - z0; D = x1 - x0; }
    else { g.position.set(x0, 0, z1); g.rotation.y = Math.PI / 2; W = z1 - z0; D = x1 - x0; }
    const t = .06; S.add(g);
    box(0, y0, 0, W, y1, t, m, true, g); box(0, y0, 0, t, y1, D, m, true, g); box(W - t, y0, 0, W, y1, D, m, true, g); box(0, y1 - t, 0, W, y1, D, m, true, g); box(0, y0, 0, W, y0 + t, D, m, true, g);
    shelves.forEach(y => box(t, y - .05, t, W - t, y, D - .06, m, false, g));
    const lm = label ? new THREE.MeshStandardMaterial({ map: label, roughness: .6 }) : m, mats = [m, m, m, m, lm, m];
    const mk = (hx, w, dir) => { const p = new THREE.Group(); p.position.set(hx, 0, D); g.add(p); const d = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0 - .04, .05), label ? mats : m); d.position.set(dir * w / 2, (y0 + y1) / 2, -.025); d.castShadow = true; p.add(d); p.userData = { dir, a: 0 }; DOORS.push(p); return p; };
    if (doors === 2) { mk(0, W / 2, 1); mk(W, W / 2, -1); } else mk(0, W, 1);
    g.updateMatrixWorld(true); return { g, W, D, y0, y1, t };
  }
  const FL = tex([['FLAMMABLE', 44, 70], ['KEEP FIRE AWAY', 26, 108]], '#d4332a', '#f6e04a');
  const FLW = tex([['FLAMMABLE', 44, 70], ['KEEP FIRE AWAY', 26, 108]], '#b3203a', '#f6f6f4');
  const CO = tex([['CORROSIVES', 40, 88]], '#b3203a', '#f6f6f4');
  const FLB = tex([['FLAMMABLE', 46, 64], ['KEEP FIRE AWAY', 30, 108]], '#c8202a', '#f0c21a');

  /* Fume hoods: corrosives cabinet on the left, flammables cabinet on the right. */
  const FX = px(1177), FX2 = px(1282), FW = 5.55;
  [FX, FX2].forEach((x, i) => {
    box(x, 2.9, .05, x + FW, 3.05, 3.1, mat('hood')); box(x, 7.4, .05, x + FW, 8.6, 3.2, mat('hood')); box(x, 3.05, .05, x + .35, 7.4, 3.1, mat('hood')); box(x + FW - .35, 3.05, .05, x + FW, 7.4, 3.1, mat('hood')); box(x, 3.05, .05, x + FW, 7.4, .15, mat('hood'));
    tip(box(x + .35, 5.1, 3, x + FW - .35, 7.4, 3.06, mat('glass', { color: 0xb6cde0, transparent: true, opacity: .22, roughness: .1 }), false), `Fume hood ${i + 1} (5 ft)`);
  });
  cabinet('+z', FX2 + FW / 2, .1, FX2 + FW - .05, 2.7, 0, 2.9, mat('hood'), [1.45], FLW, 2);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 4.6, 20), mat('rack')); cyl.position.set(FX + FW + .2, 2.3, 3.7); cyl.castShadow = true; S.add(cyl); tip(cyl, 'Gas cylinder');

  /* Clickable units. `chem` is the location key used by the chemicals table. */
  const locByUnit = Object.fromEntries(LOCATIONS.map(l => [l.unit, l]));
  const SHELF = { D: [1], E: [1], G: [1, 0], H: [1, 0] };
  const UNITS = [];
  ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].forEach((s, i) => {
    const isl = i >> 1, left = i % 2 === 0, xc = IX[isl] + IW / 2, sd = left ? -1 : 1, key = 'S' + s;
    UNITS.push({ key, name: 'Bench ' + s, short: s, letter: s, chem: locByUnit[key]?.key || null, where: `Island ${isl + 1}, ${left ? 'left' : 'right'} side`, par: S, face: [sd, 0],
      pick: [left ? IX[isl] + .05 : xc, 0, Z0 + 1.9, left ? xc : IX[isl] + IW - .05, LV[2] + .3, Z1],
      reg: SHELF[s] && { axis: 'z', a0: SZ0 + .15, a1: Z1 - .4, d0: xc + sd * 1.1, d1: xc + sd * .16, ys: SHELF[s].map(j => LV[j]) }, anchor: [xc + sd * .6, LV[2] + 1.3, Z1 - 1.5] });
  });
  const cabUnit = (key, short, c, shelves) => { const { g, W, D, y0, t } = c; UNITS.push({ key, short, chem: locByUnit[key].key, name: locByUnit[key].name, par: g, face: [0, 1], pick: [0, y0, 0, W, c.y1, D + .1], reg: { axis: 'x', a0: t + .06, a1: W - t - .06, d0: D - .1, d1: t + .05, ys: [y0 + t, ...shelves] }, anchor: [W / 2, c.y1 + .5, D] }); };
  const i4 = IX[3];
  cabUnit('YG', 'Cab. G', cabinet('-x', i4 + .08, 15, i4 + 1.85, 17.1, 0, 2.8, mat('yel'), [1.4], FL, 1), [1.4]);
  cabUnit('YF', 'Cab. F', cabinet('+x', IX[2] + IW - 1.85, 23.55, IX[2] + IW - .08, 25.65, 0, 2.8, mat('yel'), [1.4], FL, 1), [1.4]);
  cabUnit('YH', 'Cab. H', cabinet('+x', i4 + IW - 1.85, 23.55, i4 + IW - .08, 25.65, 0, 2.8, mat('yel'), [1.4], FL, 1), [1.4]);
  cabUnit('BY', 'Big cab.', cabinet('+z', px(676) - .15, .08, px(737) + .15, 1.6, 0, 5.5, mat('yel'), [1.42, 2.82, 4.2], FLB, 2), [1.42, 2.82, 4.2]);
  const BYU = UNITS[UNITS.length - 1];
  [[0, 1.75, 1.2, 0], [1.8, 3.65, 1.05, 0], [.2, 1.6, .9, 1.2]].forEach(([a, b, h, y]) => box(a, 5.5 + y, .1, b, 5.5 + y + h, 1.45, mat('box'), true, BYU.par));
  /* Freezer SZ015: 4th fridge to the left of the big yellow cabinet, white Kenmore labelled "General (chemical)". */
  const GEN = tex([['GENERAL', 42, 72], ['(CHEMICAL)', 30, 112]], '#2b3135', '#f0f1ee');
  const FZL = tex([['FREEZER', 44, 72], ['-20 °C', 34, 116]], '#2b3135', '#f0f1ee');
  tip(cabinet('+z', px(358) + .05, .05, px(412) - .05, 2.6, 0, 3.75, mat('white'), [1.25, 2.5], GEN, 1).g.children[0], 'SZ015 · Refrigerator (lower part)');
  cabUnit('FZ', 'Freezer', cabinet('+z', px(358) + .05, .05, px(412) - .05, 2.6, 3.8, 5.6, mat('white'), [4.7], FZL, 1), [4.7]);
  cabUnit('C3', 'Corr. 3', cabinet('+z', FX + .05, .1, FX + FW / 2, 2.7, 0, 2.9, mat('hood'), [1.45], CO, 2), [1.45]);
  cabUnit('XF', 'Flam. 1', cabinet('+z', FX + FW / 2, .1, FX + FW - .05, 2.7, 0, 2.9, mat('hood'), [1.45], FLW, 2), [1.45]);
  cabUnit('C2', 'Corr. 2', cabinet('+z', FX2 + .05, .1, FX2 + FW / 2, 2.7, 0, 2.9, mat('hood'), [1.45], CO, 2), [1.45]);
  UNITS.push({ key: 'XH', short: 'Hood', chem: locByUnit.XH.key, name: locByUnit.XH.name, par: S, face: [0, 1], pick: [FX2 + .4, 3.05, .2, FX2 + FW - .4, 7.3, 3], reg: { axis: 'x', a0: FX2 + .5, a1: FX2 + FW - .5, d0: 2.6, d1: .6, ys: [3.05] }, anchor: [FX2 + FW / 2, 9.3, 1.5] });
  const pickMat = mat('pick', { transparent: true, opacity: 0, depthWrite: false });
  UNITS.forEach(u => {
    const [x0, y0, z0, x1, y1, z1] = u.pick;
    const p = box(x0, y0, z0, x1, y1, z1, pickMat, false, u.par); p.userData = { unit: u }; u.pickMesh = p;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(x1 - x0 + .2, y1 - y0 + .3, z1 - z0 + .2)), new THREE.LineBasicMaterial({ color: 0x1f4fd8 })); e.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); e.visible = false; u.par.add(e); u.edge = e;
  });

  /* Aisle details from the lab photos: pillar shelf labels, labelled drawers and the equipment on each bench counter. */
  const plate = (lines, fg, bg, w = 256, h = 128) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([t, sz, y, wt = 700]) => { g.font = `${wt} ${sz}px Inter,Arial,sans-serif`; let f = sz; while (g.measureText(t).width > w - 16 && f > 10) { f--; g.font = `${wt} ${f}px Inter,Arial,sans-serif`; } g.fillText(t, w / 2, y); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const face = (t, w, h, x, y, z, ry, extra = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); m.position.set(x, y, z); m.rotation.y = ry; S.add(m); Object.assign(m.userData, extra); return m; };
  const occ = ISL_EQ.map(([, , a, b, y0, y1]) => [px(a), px(b), pz(y0), pz(y1)]);
  const drawerTex = label => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#c99a62'; g.fillRect(0, 0, 256, 96); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.strokeRect(2, 2, 252, 92); g.fillStyle = '#d9dcde'; g.fillRect(78, 18, 100, 9); g.fillStyle = '#fff'; g.fillRect(58, 42, 140, 36); g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 20; g.font = `600 ${f}px Inter,Arial,sans-serif`; while (g.measureText(label).width > 132 && f > 9) { f--; g.font = `600 ${f}px Inter,Arial,sans-serif`; } g.fillText(label, 128, 61); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const cylinder = (r, h, x, y, z, m, t) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m); c.position.set(x, y + h / 2, z); c.castShadow = true; c.receiveShadow = true; S.add(c); if (t) tip(c, t); return c; };
  mat('steel', { color: 0xc9ccce, roughness: .3, metalness: .6 }); mat('acryl', { color: 0xdbe8ee, transparent: true, opacity: .35, roughness: .1 }); mat('ink', { color: 0x2b2f33, roughness: .5 }); mat('beige', { color: 0xe8e1cc, roughness: .7 }); mat('gasy', { color: 0xe6c21c, roughness: .5, metalness: .2 }); mat('gasg', { color: 0x3f5e44, roughness: .5, metalness: .2 });
  /* Each model draws one piece of equipment in a local frame: u runs along the counter (z), v from the counter edge inwards, y up. */
  const MODELS = {
    'Vortex mixer': [.55, .5, (B) => { B(0, 0, 0, .55, .5, .18, 'white'); B(.12, .18, .1, .43, .4, .32, 'white'); }],
    'Dry bath incubator (Boekel)': [.8, .9, (B) => { B(0, 0, 0, .8, .9, .3, 'white'); B(.1, .15, .3, .7, .75, .36, 'steel'); }],
    'Thermal shaker (Lab-Line)': [1.2, 1.1, (B) => { B(0, 0, 0, 1.2, 1.1, .45, 'ink'); B(-.05, -.05, .45, 1.25, 1.15, .52, 'steel'); }],
    'Benchtop centrifuge (Thermo)': [2.4, 2, (B) => { B(0, 0, 0, 2.4, 2, 1.15, 'white'); B(.1, -.01, .6, 1.7, .02, .95, 'blue'); }],
    'Freeze dryer (lyophilizer) with vacuum pump': [2.6, 1.9, (B, C) => { B(0, 0, 0, .8, .7, .6, 'blue'); B(.9, 0, 0, 2.6, 1.9, 1.3, 'white'); B(1.9, -.01, .3, 2.6, .02, 1.2, 'blue'); C(.45, 1.5, 1.3, 1.6, .95, 'acryl'); C(.07, .8, .2, .9, 1.4, 'steel'); }],
    'Lab oven (do not take out the thermometer)': [1.6, 1.6, (B) => { B(0, 0, 0, 1.6, 1.6, 1.8, 'panel'); B(.05, -.01, 0, 1.55, .02, .4, 'ink'); }],
    'Power supply': [.6, .8, (B) => { B(0, 0, 0, .6, .8, .4, 'white'); }],
    'Microcentrifuge (Sorvall Legend Micro)': [1.1, 1.4, (B) => { B(0, 0, 0, 1.1, 1.4, .85, 'white'); }],
    'Vacuum desiccator': [1, 1, (B, C) => { C(.5, .5, 0, .5, .85, 'acryl'); }],
    'Universal testing machine (Instron) with computer': [2.4, 1.5, (B) => { B(0, .2, 0, 1.5, 1.4, .45, 'ink'); B(.55, .5, .45, 1.0, .95, 3.6, 'white'); B(.55, .45, 3.6, 1.0, 1.0, 3.9, 'ink'); B(.6, .6, .9, .95, .85, 1.0, 'steel'); B(1.7, .8, 0, 2.3, 1.0, .9, 'ink'); B(1.6, .85, .9, 2.4, .9, 1.9, 'ink'); }],
    'Vacuum oven (Fisher Isotemp 280A)': [1.6, 1.6, (B) => { B(0, 0, 0, 1.6, 1.6, 1.5, 'white'); B(.25, -.01, .3, 1.35, .02, 1.25, 'glass2'); }],
    'Mini incubator (VWR)': [1.4, 1.4, (B) => { B(.1, .1, 1.5, 1.5, 1.5, 2.5, 'white'); B(.3, .09, 1.85, 1.3, .11, 2.4, 'glass2'); }],
    'Mini centrifuge': [.5, .5, (B, C) => { C(.25, .25, 0, .22, .35, 'white'); }],
    'Plasma cleaner (Harrick)': [1.5, 1.5, (B, C) => { B(0, 0, 0, 1.5, 1.5, .95, 'ink'); C(.6, .02, .2, .32, .55, 'steel'); B(1.15, -.01, .25, 1.4, .02, .45, 'blue'); }],
    'Vacuum pump': [.9, .7, (B, C) => { B(0, 0, 0, .9, .7, .55, 'white'); C(.45, .35, .55, .12, .2, 'steel'); }],
    'Spin coater': [1.2, 1.2, (B, C) => { C(.6, .6, 0, .55, .55, 'white'); C(.6, .6, .55, .4, .25, 'acryl'); }],
    'Analytical balance (clean after use)': [.9, 1.1, (B) => { B(0, 0, 0, .9, 1.1, .3, 'white'); B(.08, .25, .3, .82, 1.05, 1.0, 'acryl'); }],
  };
  /* Drawers slide out when selected and show what they hold. Local frame: u along the counter (z), v from the drawer front inwards, y from the tray floor. */
  const DRAWERS = [];
  mat('tube', { color: 0xf4f6f6, transparent: true, opacity: .8, roughness: .3 }); mat('tipbox', { color: 0x2f6fd0, roughness: .5 }); mat('orange', { color: 0xe8792b, roughness: .5 }); mat('kgreen', { color: 0x2e8a4f, roughness: .6 }); mat('tray', { color: 0xb98a55, roughness: .8 }); mat('tape', { color: 0xe9e4d2, roughness: .7 });
  const fillDrawer = (label, P, Cyl, Lay) => {
    const t = label.toLowerCase();
    if (/falcon/.test(t)) { for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const u = -.6 + k * .24, v = .15 + r * .6; Lay(u, v, .06, .06, .5, r ? 'orange' : 'tube'); } return; }
    if (/eppendorf|microtube|vial|cryo/.test(t)) { P(-.68, .08, 0, .68, 1.2, .05, 'white'); for (let r = 0; r < 5; r++) for (let k = 0; k < 8; k++) { const u = -.56 + k * .16, v = .18 + r * .22; Cyl(u, v, .05, .035, .15, 'tube'); Cyl(u, v, .2, .04, .03, ['blue', 'orange', 'kgreen', 'white'][(r + k) % 4]); } return; }
    if (/parafilm/.test(t)) { [[-.4, .3], [.05, .3], [-.4, .8], [.05, .8]].forEach(([u, v]) => { P(u, v - .18, 0, u + .38, v + .18, .3, 'white'); }); Lay(.5, .3, .2, .1, .5, 'tape'); return; }
    if (/serological/.test(t)) { for (let k = 0; k < 14; k++) Lay(-.65 + k * .09, .6, .02, .015, 1.15, k % 3 ? 'tube' : 'orange', true); return; }
    if (/micropipette/.test(t)) { for (let k = 0; k < 4; k++) { const u = -.5 + k * .33; Lay(u, .45, .06, .045, .6, k % 2 ? 'steel' : 'white'); Lay(u, .95, .03, .02, .3, 'ink'); } return; }
    if (/tip/.test(t)) { [[-.62, .1], [-.05, .1], [-.62, .7], [-.05, .7]].forEach(([u, v]) => { P(u, v, 0, u + .52, v + .45, .12, 'tipbox'); P(u, v, .12, u + .52, v + .45, .3, 'acryl'); }); return; }
    if (/kimwipe/.test(t)) { [[-.65, .1], [-.05, .1], [-.65, .65], [-.05, .65]].forEach(([u, v]) => { P(u, v, 0, u + .55, v + .45, .25, 'white'); P(u + .02, v - .005, .08, u + .53, v + .002, .16, 'kgreen'); }); return; }
    if (/autoclave/.test(t)) { P(-.65, .1, 0, .15, 1.15, .14, 'white'); P(-.6, .15, .14, .1, 1.1, .2, 'tape'); [-.05, .2, .45].forEach((u, k) => Cyl(.45, .25 + k * .3, 0, .13, .08, 'tape')); return; }
    if (/glass/.test(t)) { [[-.45, .3, .14, .26], [-.05, .3, .1, .2], [.35, .3, .12, .24], [-.3, .8, .09, .3], [.15, .8, .13, .22]].forEach(([u, v, r, h]) => Cyl(u, v, 0, r, h, 'acryl')); return; }
    if (/pipettor/.test(t)) { P(-.5, .3, 0, -.1, .55, .18, 'tipbox'); Lay(-.3, .42, .2, .04, .5, 'steel'); P(.1, .2, 0, .6, 1.0, .1, 'white'); return; }
    if (/stericup/.test(t)) { [[-.4, .35], [.1, .35], [-.4, .85], [.1, .85]].forEach(([u, v]) => { Cyl(u, v, 0, .2, .16, 'white'); Cyl(u, v, .16, .19, .1, 'tipbox'); }); return; }
    [[-.6, .15], [0, .15], [-.3, .7]].forEach(([u, v]) => P(u, v, 0, u + .5, v + .45, .22, 'white'));
  };
  const buildDrawer = (L, j, label, edge, y, zc, sd, ry) => {
    const key = `dr:${L}:${j}`, g = new THREE.Group(); g.position.set(edge, y, zc); S.add(g);
    const X = v => -sd * (v + .06), T = `Bench ${L} drawer: ${label}`;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .55), new THREE.MeshStandardMaterial({ map: drawerTex(label), roughness: .7 })); front.position.set(sd * .03, 0, 0); front.rotation.y = ry; g.add(front);
    Object.assign(front.userData, { sel: key, noEq: true }); tip(front, T);
    const fy = -.22, P = (u0, v0, y0, u1, v1, y1, m) => { const b = box(Math.min(X(v0), X(v1)), fy + y0, u0, Math.max(X(v0), X(v1)), fy + y1, u1, mat(m), false, g); b.userData.sel = key; b.userData.noEq = true; tip(b, T); return b; };
    const Cyl = (u, v, y0, r, h, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), mat(m)); c.position.set(X(v), fy + y0 + h / 2, u); g.add(c); };
    const Lay = (u, v, y, r, len, m, alongU) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), mat(m)); if (alongU) { c.rotation.x = Math.PI / 2; c.position.set(X(v), fy + y + r, u); } else { c.rotation.z = Math.PI / 2; c.position.set(X(v + len / 2 - .2), fy + y + r, u); } g.add(c); };
    P(-.75, 0, -.02, .75, 1.3, 0, 'tray'); P(-.75, 0, 0, -.72, 1.3, .3, 'tray'); P(.72, 0, 0, .75, 1.3, .3, 'tray'); P(-.75, 1.27, 0, .75, 1.3, .3, 'tray');
    fillDrawer(label, (u0, v0, y0, u1, v1, y1, m) => { const b = box(Math.min(X(v0), X(v1)), fy + y0, u0, Math.max(X(v0), X(v1)), fy + y1, u1, mat(m), false, g); return b; }, Cyl, Lay);
    DRAWERS.push({ key, bench: L, label, g, edge, sd, a: 0, front });
  };
  ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].forEach((L, i) => {
    const isl = i >> 1, left = i % 2 === 0, x0 = IX[isl], xc = x0 + IW / 2, sd = left ? -1 : 1, edge = left ? x0 : x0 + IW, info = BENCH_INFO[L] || {};
    const ry = left ? -Math.PI / 2 : Math.PI / 2;
    /* Pillar label: aisle letter and what the shelf holds. */
    face(plate([[L, 70, 48, 800], ...(info.shelf ? [[info.shelf, 20, 104, 600]] : [])], '#15171a', '#f4f2ec'), 1.2, .6, xc + sd * .81, 7.2, Z0 + 2.65, ry);
    /* Labelled drawers right after the pillar, top first. */
    (info.drawers || []).slice(0, 2).forEach((d, j) => buildDrawer(L, j, d, edge, j === 0 ? 2.5 : 1.85, SZ0 + 1.1, sd, ry));
    /* Equipment on the counter, placed in free stretches between the inventory's asset boxes. */
    let z = SZ0 + 2.2;
    (info.equipment || []).forEach(name => {
      const md = MODELS[name]; if (!md) return;
      const [len, dep, draw] = md, vx0 = Math.min(edge, edge - sd * (dep + .12)), vx1 = Math.max(edge, edge - sd * (dep + .12));
      for (let tries = 0; tries < 60; tries++) { const hitR = occ.find(([a, b, c, d]) => a < vx1 && b > vx0 && c < z + len + .1 && d > z - .1); if (!hitR) break; z = hitR[3] + .15; }
      if (z + len > Z1 - .3) return;
      const ux = v => edge - sd * (v + .1), label = `Bench ${L} · ${name.replace(/ \(.*?\)$/, '')}`;
      const B = (u0, v0, y0, u1, v1, y1, m) => { const xa = ux(v0), xb = ux(v1); tip(box(Math.min(xa, xb), CH + y0, z + u0, Math.max(xa, xb), CH + y1, z + u1, mat(m)), label); };
      const Cy = (u, v, y0, r, h, m) => cylinder(r, h, ux(v), CH + y0, z + u, mat(m), label);
      draw(B, Cy); occ.push([vx0, vx1, z, z + len]); z += len + .25;
    });
  });
  /* Gas cylinder at aisle C and paper towel dispensers on the C and G pillars. */
  cylinder(.32, 4.6, IX[1] - .45, 0, SZ0 + 2.5, mat('gasy'), 'Bench C · Gas cylinder');
  cylinder(.32, 4.6, IX[1] + IW + .45, 0, SZ0 + 2.5, mat('gasg'), 'Bench D · Gas cylinder (plasma cleaner)');
  [['C', 1, -1], ['G', 3, -1]].forEach(([L, isl, sd]) => tip(box(IX[isl] + IW / 2 + sd * .8 + sd * .35, 4.6, Z0 + 2.2, IX[isl] + IW / 2 + sd * .8, 5.6, Z0 + 3.1, mat('steel')), `Bench ${L} · Paper towel dispenser`));
  tip(box(IX[0] + IW / 2 + .8, 4.4, Z0 + 2.1, IX[0] + IW / 2 + 1.3, 5.7, Z0 + 3.2, mat('beige')), 'Bench B · Wall cabinet');
  /* Named equipment: every hover tip with a code or a fixed name becomes a searchable, clickable object. */
  const GENERIC = new Set(['Oak pillar', 'Drying rack', 'Sink']);
  const EQ = [];
  HOV.forEach(m => {
    const t = m.userData.tip; if (!t || GENERIC.has(t) || m.userData.noEq) return;
    let e = EQ.find(x => x.label === t);
    if (!e) { const [code, nm] = t.includes(' · ') ? t.split(' · ') : ['', t]; e = { key: 'eq:' + (EQ.length + 1), label: t, code, name: nm, meshes: [] }; EQ.push(e); }
    e.meshes.push(m); m.userData.eq = e.key;
  });
  EQ.forEach(e => {
    const b = new THREE.Box3(); e.meshes.forEach(m => { m.updateWorldMatrix(true, false); b.expandByObject(m); });
    e.box = b; const c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    const isl = IX.findIndex(x => c.x >= x - .2 && c.x <= x + IW + .2);
    e.where = c.z < 4.5 ? 'Back wall' : isl >= 0 ? `Island ${isl + 1} counter` : 'Lab floor';
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x + .2, sz.y + .2, sz.z + .2)), new THREE.LineBasicMaterial({ color: 0x1f4fd8 }));
    ed.position.copy(c); ed.visible = false; S.add(ed); e.edge = ed;
  });
  UNITS.filter(u => u.letter).forEach(u => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '600 96px "Space Grotesk",Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#6b726d'; g.fillText(u.letter, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set((u.pick[0] + u.pick[3]) / 2, .03, Z1 + 1.8); S.add(m);
  });

  /* State supplied by React. */
  let st = { sel: null, hz: 'all', onlyAlerts: false, q: '', real: true }, byLoc = {}, names = {};
  const passes = r => (st.hz === 'all' || r.h === st.hz) && (!st.onlyAlerts || r.al) && (!st.q || r.s.includes(st.q));
  const recsOf = u => (u.chem && byLoc[u.chem]) || [];
  const cssColor = n => { const d = document.createElement('i'); d.style.color = `var(${n})`; stage.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return new THREE.Color(c); };
  let HZC = {}, FADE = new THREE.Color();
  const applyTheme = () => { mat('floor').color.copy(cssColor('--floor')); mat('wall').color.copy(cssColor('--wall')); HZC = { Hazardous: cssColor('--haz'), Caution: cssColor('--cau'), Low: cssColor('--low') }; FADE = cssColor('--line'); recolor(); };

  const BOT = [], dummy = new THREE.Object3D(), MB = new THREE.MeshStandardMaterial({ roughness: .32 }), MC = new THREE.MeshStandardMaterial({ roughness: .55 });
  function clearBottles() {
    UNITS.forEach(u => { (u.meshes || []).forEach(m => { u.par.remove(m); m.dispose(); }); if (u.label) { u.par.remove(u.label); u.label.geometry.dispose(); u.label.material.map.dispose(); u.label.material.dispose(); } u.items = null; u.meshes = null; u.label = null; });
    BOT.length = 0;
  }
  function buildBottles() {
    clearBottles();
    UNITS.forEach(u => {
      const rs = recsOf(u); if (!rs.length || !u.reg) return;
      rs.forEach(r => { r.c = container(r); });
      const pos = pack(u.reg, rs.map(r => r.c));
      u.items = rs.map((r, i) => { const p = pos[i]; return { r, x: u.reg.axis === 'z' ? p.d : p.a, y: p.y, z: u.reg.axis === 'z' ? p.a : p.d, R: r.c.R * p.sc, H: r.c.H * p.sc }; });
      const grp = {}; u.items.forEach((it, i) => (grp[it.r.c.type] = grp[it.r.c.type] || []).push(i)); u.meshes = [];
      for (const k in grp) {
        const ids = grp[k];
        [['body', T[k].g, MB], ['cap', CAPG, MC], ['ring', RINGG, MC]].forEach(([role, g, m]) => { const im = new THREE.InstancedMesh(g, m, ids.length); im.castShadow = role !== 'ring'; im.receiveShadow = true; im.userData = { unit: u, ids, role, type: k }; u.par.add(im); u.meshes.push(im); if (role === 'body') BOT.push(im); });
      }
      const cols = 8, rows = Math.ceil(rs.length / cols), c = document.createElement('canvas'); c.width = 2048; c.height = rows * 128; const g = c.getContext('2d');
      u.items.forEach((it, i) => drawLabel(g, (i % cols) * 256, Math.floor(i / cols) * 128, it.r));
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = R.capabilities.getMaxAnisotropy(); u.atlas = { cols, rows };
      u.label = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: tx, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); u.label.receiveShadow = true; u.par.add(u.label);
      let cx = 0, cz = 0, mx = -1e9; u.items.forEach(it => { cx += it.x; cz += it.z; mx = Math.max(mx, it.y + it.H); }); cx /= u.items.length; cz /= u.items.length; u.center = [cx, mx, cz];
      u.spread = u.items.reduce((s, it) => Math.max(s, Math.hypot(it.x - cx, it.z - cz)), 0);
      if (u.letter) u.anchor = [cx, LV[2] + 1.3, cz];
    });
  }
  function buildLabels(u) {
    const P = [], N = [], UV = [], I = [], { cols, rows } = u.atlas, af = Math.atan2(u.face[0], u.face[1]), span = 3.3, seg = 10;
    u.items.forEach((it, i) => {
      if (!passes(it.r)) return;
      const t = T[it.r.c.type], Rr = it.R * 1.012 * (t.lr || 1), y0 = it.y + t.lab[0] * it.H, y1 = it.y + t.lab[1] * it.H, c = i % cols, rw = Math.floor(i / cols), u0 = c / cols, u1 = (c + 1) / cols, vt = 1 - rw / rows, vb = 1 - (rw + 1) / rows, base = P.length / 3;
      for (let s = 0; s <= seg; s++) { const a = af - span / 2 + span * s / seg, sx = Math.sin(a), cz = Math.cos(a), uu = u0 + (u1 - u0) * s / seg; P.push(it.x + Rr * sx, y0, it.z + Rr * cz, it.x + Rr * sx, y1, it.z + Rr * cz); N.push(sx, 0, cz, sx, 0, cz); UV.push(uu, vb, uu, vt); }
      for (let s = 0; s < seg; s++) { const a = base + s * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    u.label.geometry.dispose(); u.label.geometry = g;
  }
  function recolor() {
    UNITS.forEach(u => {
      if (!u.items || !u.meshes || !u.label) return;
      u.meshes.forEach(im => {
        const { ids, role, type } = im.userData, t = T[type];
        ids.forEach((i, j) => {
          const it = u.items[i], r = it.r, ok = passes(r), k = 1;
          if (role === 'body') { dummy.position.set(it.x, it.y, it.z); dummy.scale.set(it.R, it.H * k, it.R); }
          else if (role === 'cap') { dummy.position.set(it.x, it.y + t.cap[1] * it.H * k, it.z); dummy.scale.set(it.R * t.cap[0], it.H * t.cap[2] * k, it.R * t.cap[0]); }
          else { const s = st.real && ok ? 1 : 0; dummy.position.set(it.x, it.y + .003, it.z); dummy.scale.set(it.R * s + 1e-5, Math.max(.025, it.H * .07) * s + 1e-5, it.R * s + 1e-5); }
          dummy.updateMatrix(); im.setMatrixAt(j, dummy.matrix);
          im.setColorAt(j, !ok ? FADE : role === 'body' ? (st.real ? CLR[r.c.body] : HZC[r.h]) || FADE : role === 'cap' ? CLR[r.c.cap] || FADE : HZC[r.h] || FADE);
        });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      });
      buildLabels(u);
    });
    const filtering = !!st.q || st.hz !== 'all' || st.onlyAlerts;
    DOORS.forEach(d => { d.userData.a = 0; });
    UNITS.forEach(u => { if (u.par !== S) { const want = st.sel === u.key || (filtering && recsOf(u).some(passes)); u.par.children.forEach(c => { if (DOORS.includes(c)) c.userData.a = want ? 1 : .55; }); } });
    DRAWERS.forEach(d => { d.a = st.sel === d.key ? 1 : 0; });
    UNITS.forEach(u => { u.edge.visible = u.key === st.sel; }); EQ.forEach(e => { e.edge.visible = e.key === st.sel; });
    drawPills();
  }

  /* Location pills drawn over the canvas. */
  const LBL = UNITS.filter(u => u.chem).map(u => { const d = document.createElement('div'); d.className = 'lab'; d.addEventListener('click', () => onSelect(u.key, null)); labelsEl.appendChild(d); return { u, d }; });
  function drawPills() {
    const narrow = stage.clientWidth < 560, filtering = !!st.q || st.hz !== 'all' || st.onlyAlerts;
    LBL.forEach(({ u, d }) => {
      const rs = recsOf(u).filter(passes), n = rs.length, c = { Hazardous: 0, Caution: 0, Low: 0 }; rs.forEach(r => c[r.h]++);
      const nm = narrow ? u.short : (names[u.chem] || u.name).replace('Extraction Hood ', 'Hood · ').replace('Yellow Cabinet ', 'Yellow cab. ');
      d.innerHTML = `${esc(nm)} <span class="lab-n">${n}</span><div class="mb">${HZ.map(h => `<i style="width:${n ? c[h] / n * 100 : 0}%;background:var(--${h === 'Hazardous' ? 'haz' : h === 'Caution' ? 'cau' : 'low'})"></i>`).join('')}</div>`;
      d.classList.toggle('on', st.sel === u.key); d.classList.toggle('dim', filtering && !n);
    });
  }
  const v = new THREE.Vector3();
  function placePills() {
    const W = stage.clientWidth, H = stage.clientHeight, put = [];
    LBL.map(o => { v.set(...o.u.anchor); o.u.par.localToWorld(v); v.project(cam); return { o, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, vis: v.z < 1 && Math.abs(v.x) < .98 && Math.abs(v.y) < .98 }; })
      .sort((a, b) => (b.o.u.key === st.sel) - (a.o.u.key === st.sel) || b.y - a.y)
      .forEach(L => {
        const d = L.o.d; d.style.display = L.vis ? '' : 'none'; if (!L.vis) return;
        const w = d.offsetWidth || 110, h = d.offsetHeight || 30; let y = L.y;
        for (let i = 0; i < 6; i++) { const hr = put.find(r => Math.abs(r.x - L.x) < (r.w + w) / 2 + 2 && Math.abs(r.y - y) < h + 2); if (!hr) break; y = hr.y - h - 3; }
        const x = Math.min(Math.max(L.x, w / 2 + 4), W - w / 2 - 4); put.push({ x: L.x, y, w }); d.style.left = x + 'px'; d.style.top = y + 'px';
      });
  }

  /* Picking and hover. */
  const ray = new THREE.Raycaster(), mp = new THREE.Vector2();
  const recOf = h => { const o = h.object; return o.isInstancedMesh ? o.userData.unit?.items?.[o.userData.ids[h.instanceId]]?.r || null : null; };
  const hit = e => { const r = canvas.getBoundingClientRect(); mp.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mp, cam); const b = ray.intersectObjects(BOT)[0]; if (b) return b; const q = ray.intersectObjects(HOV.filter(m => m.userData.eq || m.userData.sel))[0]; if (q) return q; return ray.intersectObjects([...UNITS.map(u => u.pickMesh), ...HOV])[0]; };
  let down = null, lastMove = 0;
  const onDown = e => { down = [e.clientX, e.clientY]; };
  const onUp = e => { try { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const h = hit(e); if (!h) { onSelect(null, null); return; } const o = h.object; if (o.isInstancedMesh) { const rc = recOf(h); if (rc) onSelect(o.userData.unit.key, rc.id); } else if (o.userData.unit) onSelect(o.userData.unit.key, null); else if (o.userData.sel) onSelect(o.userData.sel, null); else if (o.userData.eq) onSelect(o.userData.eq, null); } catch (err) { console.warn(err); } };
  const onMove = e => {
    const t = performance.now(); if (t - lastMove < 40 || e.pointerType === 'touch') return; lastMove = t;
    let h = null; try { h = hit(e); } catch { h = null; }
    const r = stage.getBoundingClientRect(); let txt = '';
    if (h) { const o = h.object; if (o.isInstancedMesh) { const rc = recOf(h); txt = rc ? `${rc.p} · ${rc.amt || ''} · ${rc.h}` : ''; } else if (o.userData.unit) txt = names[o.userData.unit.chem] || o.userData.unit.name; else txt = o.userData.tip || ''; }
    canvas.style.cursor = txt ? 'pointer' : 'grab'; tipEl.hidden = !txt; tipEl.textContent = txt; tipEl.style.left = (e.clientX - r.left) + 'px'; tipEl.style.top = (e.clientY - r.top) + 'px';
  };
  const onLeave = () => { tipEl.hidden = true; };
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerleave', onLeave);

  /* Camera moves. */
  let fly = null;
  const flyTo = (p, t) => { fly = { p0: cam.position.clone(), t0: C.target.clone(), p1: new THREE.Vector3(...p), t1: new THREE.Vector3(...t), k: 0 }; };
  function focus(key, id) {
    const dw = DRAWERS.find(x => x.key === key);
    if (dw) { const c = new THREE.Vector3(dw.edge + dw.sd * .55, dw.g.position.y - .05, dw.g.position.z); const k = stage.clientWidth < 560 ? 1.7 : 1; flyTo([c.x + dw.sd * 3.2 * k, c.y + 3.3 * k, c.z + 2.4 * k], [c.x, c.y, c.z]); return; }
    const e = EQ.find(x => x.key === key);
    if (e) { const c = e.box.getCenter(new THREE.Vector3()), d = Math.max(6, e.box.getSize(new THREE.Vector3()).length() * 1.6); const isl = IX.findIndex(x => c.x >= x - .2 && c.x <= x + IW + .2);
      if (isl >= 0 && c.z > Z0) { const sd = c.x < IX[isl] + IW / 2 ? -1 : 1; flyTo([c.x + sd * d * .85, c.y + d * .5, c.z + d * .45], [c.x, c.y, c.z]); return; }
      flyTo([c.x - d * .2, c.y + d * .45, c.z + d], [c.x, c.y, c.z]); return; }
    const u = UNITS.find(x => x.key === key); if (!u || !u.face) return;
    const it = id != null && u.items ? u.items.find(i => i.r.id === id) : null;
    const c = new THREE.Vector3(), n = new THREE.Vector3(u.face[0], 0, u.face[1]).applyQuaternion(u.par.quaternion); let dist;
    if (it) { c.set(it.x, it.y + it.H / 2, it.z); u.par.localToWorld(c); dist = 1.6; }
    else if (u.center) { c.set(u.center[0], u.center[1] - .4, u.center[2]); u.par.localToWorld(c); dist = Math.min(14, Math.max(4, u.spread * 1.3 + 2.5)); }
    else { u.pickMesh.getWorldPosition(c); dist = 10; }
    if (!it && (u.key === 'YG' || u.key === 'YH' || u.key === 'YF')) { c.y = 1.2; const k = u.center ? 5.2 : 8; flyTo([c.x + n.x * k, 2.2, c.z + n.z * k + .01], [c.x, c.y, c.z]); return; }
    flyTo([c.x + n.x * dist + (u.letter ? 0 : -.6), c.y + dist * .35 + .4, c.z + n.z * dist + (u.letter ? dist * .35 : .4)], [c.x, c.y, c.z]);
  }

  /* Render loop. */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastNarrow = null;
  /* Floating card / bottom sheet covers part of the canvas: shift the view centre into the visible area. */
  let INSET = { l: 0, b: 0 };
  const resize = () => { const W = stage.clientWidth, H = stage.clientHeight; R.setSize(W, H, false);
    if (INSET.l || INSET.b) { cam.aspect = (W + INSET.l) / Math.max(H + INSET.b, 1); cam.setViewOffset(W + INSET.l, H + INSET.b, 0, INSET.b, W, H); } else { cam.aspect = W / Math.max(H, 1); cam.clearViewOffset(); }
    cam.updateProjectionMatrix(); frame(); const nr = W < 560; if (nr !== lastNarrow) { lastNarrow = nr; drawPills(); } };
  const ro = new ResizeObserver(resize); ro.observe(stage); resize(); cam.position.set(...V3.p);
  let raf = 0;
  const loop = () => {
    if (fly) { fly.k = reduce ? 1 : Math.min(1, fly.k + .035); const e = 1 - Math.pow(1 - fly.k, 3); cam.position.lerpVectors(fly.p0, fly.p1, e); C.target.lerpVectors(fly.t0, fly.t1, e); if (fly.k >= 1) fly = null; }
    DRAWERS.forEach(d => { const tgt = d.edge + d.sd * 1.15 * d.a, cur = d.g.position.x; d.g.position.x = reduce ? tgt : cur + (tgt - cur) * .1; });
    DOORS.forEach(d => { const tgt = d.userData.dir * -1.85 * d.userData.a, cur = d.rotation.y; d.rotation.y = reduce ? tgt : cur + (tgt - cur) * .12; });
    try { C.update(); R.render(S, cam); placePills(); } catch (err) { console.warn(err); }
    raf = requestAnimationFrame(loop);
  };
  const themeObs = new MutationObserver(applyTheme); themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener?.('change', applyTheme);
  applyTheme(); loop();

  return {
    units: UNITS.map(({ key, name, letter, chem, where }) => ({ key, name, letter, chem, where })),
    drawers: DRAWERS.map(({ key, bench, label }) => ({ key, bench, label, name: label, where: `Bench ${bench} drawer` })),
    equipment: EQ.map(({ key, code, name, where }) => ({ key, code, name, where })),
    setData(records, locNames) { names = locNames || {}; byLoc = {}; records.forEach(r => (byLoc[r.loc] = byLoc[r.loc] || []).push(r)); buildBottles(); recolor(); },
    setState(next) { st = { ...st, ...next }; recolor(); },
    focus,
    setInset(l, b) { INSET = { l: Math.round(l), b: Math.round(b) }; resize(); },
    home() { flyTo(V3.p, V3.t); },
    plan() { flyTo(VT.p, VT.t); },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); themeObs.disconnect(); mq.removeEventListener?.('change', applyTheme);
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave);
      LBL.forEach(({ d }) => d.remove()); clearBottles(); C.dispose(); R.dispose();
    },
  };
}
