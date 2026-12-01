// Clinical mode: dual-head SPECT gamma camera with a patient for a thyroid scan.
// World: millimetres. x along the patient (head toward +x, into the gantry), y to the patient's
// right... (+y = patient's right), z up. The rotation axis is the x axis (through the neck).
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { cutLathe, cutFrame } from "./engine/section.mjs";

export const WIDTH = 1000;
export const HEIGHT = 650;
export const FLOOR = -1000;
export const GAN = { x0: 300, x1: 740, R: 960, bore: 410 };
export const PALLET = { x0: -1850, x1: 420, hw: 235, z0: -118, z1: -100 };
export const BASE = { x0: -1500, x1: -620, hw: 240 };
export const THY = { lobes: [{ x: 8, y: 19, z: 38, ax: 24, ay: 9, az: 10 }, { x: 8, y: -19, z: 38, ax: 24, ay: 9, az: 10 }], isth: { x: -12, y: 0, z: 46, ax: 6, ay: 14, az: 4 } };
export const SAL = [{ x: 72, y: 37, z: -2, r: 11 }, { x: 72, y: -37, z: -2, r: 11 }, { x: 118, y: 58, z: 10, r: 13 }, { x: 118, y: -58, z: 10, r: 13 }];
export const NECK = { y: 58, zc: -13, hz: 75 }; // neck cross-section (ellipse) at the thyroid
export const HEAD_BOX = { col: 55, depth: 330, t: 330, a: 265, colT: 300, colA: 240 };

export const P = k.fitProjection(
  [[PALLET.x0, PALLET.hw, FLOOR], [PALLET.x0, -PALLET.hw, FLOOR], [GAN.x1, -GAN.R, GAN.R], [GAN.x1, GAN.R, GAN.R], [GAN.x0, 0, GAN.R], [GAN.x1, -GAN.R, FLOOR], [GAN.x0, GAN.R, FLOOR], [-250, 760, 0], [-250, -760, 0], [-1800, 0, 120]],
  WIDTH, HEIGHT, { pad: 18, azimuth: 122, elevation: 22 },
);
export const V = G.viewOf(P);
export const LIGHT = G.lightOf(P);
export const at = (p) => k.iso(p, P);
export const depth = (p) => G.dot3(p, V);
const Sd = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const poly = (pts) => k.pathOf(pts.map(at), true);
const part = (id, html, extra = "") => `<g class="part" data-part="${id}"${extra}>${html}</g>`;
const box = (x0, x1, y0, y1, z0, z1, steps = 2, bevel = 0, r = 0.6) => k.slabOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r }, z0, z1 - z0, P, steps, bevel);

/* ---------- loft (patient body) ---------- */
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
function loftRings(stations, n, ex = 0.8) {
  // station: [x, hw, zl, zh, yc]
  return stations.map(([x, hw, zl, zh, yc = 0]) => {
    const zc = (zl + zh) / 2, hh = (zh - zl) / 2;
    return Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2; return [x, yc + hw * spow(Math.cos(a), ex), zc + hh * spow(Math.sin(a), ex)]; });
  });
}
function loftSvg(stations, { n = 36, ex = 0.8, cls = "skin" } = {}) {
  const rings = loftRings(stations, n, ex);
  const faces = [], vis = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const row = [];
    const ax = [(stations[i][0] + stations[i + 1][0]) / 2, ((stations[i][4] || 0) + (stations[i + 1][4] || 0)) / 2, (stations[i][2] + stations[i][3] + stations[i + 1][2] + stations[i + 1][3]) / 4];
    for (let j = 0; j < n; j++) {
      const q = [rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % n], rings[i][(j + 1) % n]];
      let nn = G.cross3(G.sub3(q[2], q[0]), G.sub3(q[3], q[1]));
      if (G.len3(nn) < 1e-6) { row.push(false); continue; }
      const mid = q.reduce((m, p) => G.add3(m, G.mul3(p, 0.25)), [0, 0, 0]);
      if (G.dot3(nn, G.sub3(mid, ax)) < 0) nn = G.mul3(nn, -1);
      const seen = G.dot3(nn, V) > 0;
      row.push(seen);
      if (seen) faces.push({ d: depth(mid), path: poly(q), tone: G.toneOf(nn, P) });
    }
    vis.push(row);
  }
  faces.sort((a, b) => a.d - b.d);
  const lines = [];
  for (let i = 0; i < vis.length; i++) for (let j = 0; j < n; j++) {
    const a = vis[i][j], b = vis[i][(j + n - 1) % n];
    if (a !== b) lines.push(k.pathOf([at(rings[i][j]), at(rings[i + 1][j])]));
    const c = i > 0 ? vis[i - 1][j] : false;
    if (a !== c) lines.push(k.pathOf([at(rings[i][j]), at(rings[i][(j + 1) % n])]));
    if (i === vis.length - 1 && a) lines.push(k.pathOf([at(rings[i + 1][j]), at(rings[i + 1][(j + 1) % n])]));
  }
  return `<g class="${cls}">` + faces.map((f) => `<path class="cf" data-shade="${f.tone}" d="${f.path}"/>`).join("") + `<path class="iso-line" data-tone="mid" d="${lines.join("")}"/></g>`;
}

const TORSO = [
  [300, 0, -12, -8], [292, 40, -70, 50], [270, 66, -92, 80], [225, 78, -100, 92], [175, 76, -100, 90], [130, 66, -96, 78], [100, 55, -90, 62], [70, 50, -92, 56],
  [30, 56, -96, 60], [-20, 64, -100, 62], [-60, 120, -100, 72], [-95, 200, -100, 96], [-140, 222, -100, 112], [-260, 212, -100, 122], [-420, 192, -100, 118],
  [-600, 172, -100, 104], [-760, 184, -100, 100], [-880, 180, -100, 92], [-930, 150, -100, 80], [-950, 0, -60, -40],
];
const leg = (s) => [[-860, 0, -100, -10, s * 92], [-880, 84, -100, 60, s * 92], [-1100, 72, -100, 44, s * 94], [-1300, 52, -100, 20, s * 96], [-1480, 46, -100, 10, s * 98], [-1640, 38, -100, 0, s * 98], [-1660, 40, -100, 36, s * 98], [-1700, 34, -98, 80, s * 98], [-1712, 0, -60, 50, s * 98]];
const arm = (s) => [[-120, 0, -50, 10, s * 236], [-130, 46, -80, 40, s * 240], [-300, 42, -100, 8, s * 250], [-480, 36, -100, -10, s * 254], [-700, 30, -100, -30, s * 252], [-760, 34, -102, -34, s * 250], [-860, 28, -102, -40, s * 248], [-880, 0, -98, -60, s * 248]];

function patient() {
  const nose = Sd(G.sphereOf([200, 0, 96], 13, P, { steps: 24 }), { tone: "hi" });
  return {
    far: loftSvg(arm(-1)) + loftSvg(leg(-1)),
    body: loftSvg(TORSO, { n: 40 }) + nose,
    near: loftSvg(leg(1)) + loftSvg(arm(1)),
  };
}

/* ---------- thyroid and glands ---------- */
const lobeF = (l) => G.frameOf([l.x - l.ax, l.y, l.z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const lobeProfile = (l) => [[0, 0], [l.ax * 0.15, l.ay * 0.62, 1], [l.ax * 0.6, l.ay, 1], [l.ax * 1.1, l.ay * 0.98, 1], [l.ax * 1.7, l.ay * 0.7, 1], [l.ax * 2, 0]];
function thyroid() {
  const out = [];
  const isF = G.frameOf([THY.isth.x, -THY.isth.ay, THY.isth.z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  out.push(Sd(G.disc(0, THY.isth.ay * 2, THY.isth.ax * 0.7, isF, P), { tone: "hi" }));
  for (const l of [...THY.lobes].sort((a, b) => depth([a.x, a.y, a.z]) - depth([b.x, b.y, b.z]))) out.push(Sd(G.solidOf(lobeProfile(l), lobeF(l), P), { tone: "hi" }));
  return `<g class="thy-solid">${out.join("")}</g>`;
}
function glands() {
  return `<g class="sal-solid">${SAL.map((g) => Sd(G.sphereOf([g.x, g.y, g.z], g.r, P, { steps: 20 }), { tone: "hi" })).join("")}</g>`;
}

/* ---------- gantry ---------- */
const GF = cutFrame([GAN.x0, 0, 0], [1, 0, 0], P);
function gantry() {
  const L0 = GAN.x1 - GAN.x0;
  const cover = cutLathe([{ section: [[0, GAN.bore], [0, GAN.R], [L0, GAN.R], [L0, GAN.bore], [L0 - 14, GAN.bore], [L0 - 14, GAN.R - 14], [14, GAN.R - 14], [14, GAN.bore]], cls: "glass", cut: "cut-cover", edge: "mid" }], GF, P, { steps: 72 });
  const rotor = cutLathe([{ section: [[-10, 430], [-10, 650], [110, 650], [110, 600], [24, 600], [24, 430]], cut: "cut-steel", edge: "hi" }], GF, P, { steps: 72 });
  const bearing = cutLathe([{ section: [[110, 640], [110, 700], [150, 700], [150, 640]], cut: "cut-cu", edge: "mid" }], GF, P, { steps: 72 });
  const stand = Sd(box(GAN.x0 - 40, GAN.x1 + 40, -700, 0, FLOOR, FLOOR + 60, 2, 2), { tone: "lo" });
  const standF = Sd(box(GAN.x0 + 40, GAN.x1 - 40, -560, 0, FLOOR + 60, -820, 2), { tone: "mid" });
  const motor = Sd(box(GAN.x0 + 180, GAN.x0 + 360, -420, -240, -820, -660, 2, 2), { tone: "mid" }) + Sd(k.cylinder(GAN.x0 + 270, -330, 50, -660, 60, P, 28), { tone: "lo" });
  const elec = Sd(box(GAN.x0 + 170, GAN.x0 + 380, -360, -160, 640, 820, 2, 2), { tone: "lo" });
  return { cover, rotor, bearing, stand, standF, motor, elec };
}

/* ---------- couch ---------- */
function couchBase() {
  const out = [];
  out.push(Sd(box(BASE.x0 - 60, BASE.x1 + 60, -BASE.hw - 60, BASE.hw + 60, FLOOR, FLOOR + 50, 2, 2), { tone: "lo" }));
  out.push(Sd(box(BASE.x0 + 120, BASE.x1 - 120, -150, 150, FLOOR + 50, -480, 2, 2), { tone: "mid", inner: L(k.sideSeam({ x: BASE.x0 + 120, y: -150, w: BASE.x1 - BASE.x0 - 240, d: 300, r: .6 }, -620, P, 2), { tone: "faint" }) }));
  out.push(Sd(box(BASE.x0, BASE.x1, -BASE.hw, BASE.hw, -480, -300, 2, 2), { tone: "mid" }));
  out.push(Sd(box(BASE.x0 - 200, BASE.x1 + 260, -190, 190, -300, PALLET.z0, 2, 2), { tone: "mid" }));
  return out.join("");
}
function pallet() {
  const out = [Sd(box(PALLET.x0, PALLET.x1, -PALLET.hw, PALLET.hw, PALLET.z0, PALLET.z1, 6, 2, 20), { tone: "hi" })];
  out.push(L(k.planOutline(k.insetPlan({ x: PALLET.x0, y: -PALLET.hw, w: PALLET.x1 - PALLET.x0, d: PALLET.hw * 2, r: 20 }, 10), PALLET.z1, P, 6), { tone: "faint" }));
  // mattress + head rest
  out.push(Sd(box(-1800, 60, -205, 205, PALLET.z1, PALLET.z1 + 0.1, 4, 0, 30), { tone: "hi", crease: "none" }));
  return out.join("");
}
/* ---------- syringe (in tungsten shield) at the left elbow ---------- */
export const SYR = { tip: [-470, 232, -52], axis: G.unit3([0.25, 1, 0.55]) };
const SYRF = G.frameOf(SYR.tip, SYR.axis, G.unit3(G.cross3(SYR.axis, [0, 0, 1])), G.unit3(G.cross3(G.cross3(SYR.axis, [0, 0, 1]), SYR.axis)));
function syringe() {
  const out = [];
  out.push(Sd(G.disc(0, 22, 0.9, SYRF, P), { tone: "mid" }));
  out.push(Sd(G.disc(22, 30, 5, SYRF, P), { tone: "hi" }));
  out.push(Sd(G.disc(30, 110, 13, SYRF, P), { tone: "lo" }));          // tungsten shield
  out.push(`<g class="glassy">${Sd(G.disc(110, 140, 8, SYRF, P), { tone: "mid" })}</g>`);
  out.push(Sd(G.disc(140, 146, 14, SYRF, P), { tone: "mid" }));
  out.push(Sd(G.disc(146, 175, 2.4, SYRF, P), { tone: "hi" }));
  out.push(Sd(G.disc(175, 179, 12, SYRF, P), { tone: "hi" }));
  return out.join("");
}

export function build() {
  const g = gantry(), p = patient();
  const body = [
    `<path class="floor" d="${poly([[-1900, -800, FLOOR], [900, -800, FLOOR], [900, 800, FLOOR], [-1900, 800, FLOOR]])}"/>`,
    part("gantry", g.stand + g.standF + g.cover.body),
    part("drive", g.motor + g.elec),
    part("rotor", g.rotor.body + g.bearing.body),
    part("rotor", g.rotor.sect + g.bearing.sect),
    part("gantry", g.cover.sect),
    part("couch", couchBase()),
    `<g class="heads-back"><g class="part" data-part="heads" data-layer="back"></g><g class="part" data-part="collimators" data-layer="back"></g></g>`,
    part("pallet", pallet()),
    part("patient", p.far),
    part("patient", p.body),
    part("salivary", glands()),
    part("thyroid", thyroid()),
    `<g class="fx fx-tracer"></g>`,
    part("patient", p.near),
    part("syringe", syringe(), ' data-show="syr"'),
    `<g class="fx fx-photons"></g>`,
    `<g class="heads-front"><g class="part" data-part="collimators" data-layer="front"></g><g class="part" data-part="heads" data-layer="front"></g></g>`,
    `<g class="fx fx-hits"></g>`,
  ];
  return k.figureSvg({
    width: WIDTH, height: HEIGHT,
    label: "A dual-head SPECT gamma camera. A patient lies on their back on the couch with the neck under two opposed detector heads, which are mounted on a ring gantry drawn cut open. The thyroid and salivary glands are drawn inside the neck.",
    body: [`<g class="cam">`, ...body, `</g>`],
  });
}

export function extras() {
  const O = at([0, 0, 0]);
  const vec = (p) => { const q = at(p); return [q[0] - O[0], q[1] - O[1]]; };
  const anchors = {
    gantry: [GAN.x0, -GAN.R * 0.7, GAN.R * 0.7], rotor: [GAN.x0, 0, 640], drive: [GAN.x0 + 270, -330, -700], heads: [0, 0, 400], collimators: [0, 0, 150],
    patient: [-400, 0, 120], thyroid: [8, 0, 50], salivary: [72, 37, 10], pallet: [-1500, PALLET.hw, PALLET.z1], couch: [BASE.x1, BASE.hw, -400], syringe: G.add3(SYR.tip, G.mul3(SYR.axis, 70)),
  };
  // tracer targets (blood points inside the torso)
  const blood = [];
  for (let i = 0; i < 220; i++) {
    const s = TORSO[2 + Math.floor(Math.random() * (TORSO.length - 4))];
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.75;
    blood.push([+(s[0] + (Math.random() - .5) * 40).toFixed(1), +(Math.cos(a) * s[1] * r).toFixed(1), +((s[2] + s[3]) / 2 + Math.sin(a) * (s[3] - s[2]) / 2 * r).toFixed(1)]);
  }
  return {
    O, ex: vec([1, 0, 0]), ey: vec([0, 1, 0]), ez: vec([0, 0, 1]),
    anchorPx: Object.fromEntries(Object.entries(anchors).map(([key, p]) => [key, at(p)])),
    V, LIGHT, BANDS: [0, 0.2, 0.42, 0.62], HB: HEAD_BOX, THY, SAL, NECK, PALLET, GAN, SYR, BLOOD: blood,
    VEIN: [SYR.tip, [-470, 240, -40], [-300, 236, -20], [-140, 226, 10], [-200, 120, 40], [-300, 30, 20]],
  };
}

export function models() {
  const Fr = (F) => ({ o: F.o, a: F.a, u: F.u, v: F.v });
  const rev = (F, sec, t, phi = null) => ({ k: "rev", F, sec, t, phi });
  const bx = (x0, y0, z0, x1, y1, z1, t) => ({ k: "box", a: [x0, y0, z0], b: [x1, y1, z1], t });
  const HALF = [0, Math.PI];
  const M = {};
  M.thyroid = [...THY.lobes.map((l) => rev(Fr(lobeF(l)), lobeProfile(l).map(([s, r]) => [s, r]), "heat")), rev({ o: [THY.isth.x, -THY.isth.ay, THY.isth.z], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, [[0, 0], [0, THY.isth.ax * .7], [THY.isth.ay * 2, THY.isth.ax * .7], [THY.isth.ay * 2, 0]], "heat")];
  M.rotor = [rev(Fr(GF), [[-10, 430], [-10, 650], [110, 650], [110, 600], [24, 600], [24, 430]], "alu", HALF), rev(Fr(GF), [[110, 640], [110, 700], [150, 700], [150, 640]], "copper", HALF)];
  M.syringe = [rev(Fr(SYRF), [[0, 0], [0, 0.9], [22, 0.9], [22, 5], [30, 5], [30, 13], [110, 13], [110, 8], [140, 8], [140, 14], [146, 14], [146, 2.4], [175, 2.4], [175, 12], [179, 12], [179, 0]], "lead")];
  M.gantry = [rev(Fr(GF), [[0, GAN.bore], [0, GAN.R], [GAN.x1 - GAN.x0, GAN.R], [GAN.x1 - GAN.x0, GAN.bore]], "glass", HALF)];
  M.drive = [bx(GAN.x0 + 180, -420, -820, GAN.x0 + 360, -240, -660, "mid"), bx(GAN.x0 + 170, -360, 640, GAN.x0 + 380, -160, 820, "mid")];
  M.couch = [bx(BASE.x0, -BASE.hw, -480, BASE.x1, BASE.hw, -300, "mid")];
  M.pallet = [bx(PALLET.x0, -PALLET.hw, PALLET.z0, PALLET.x1, PALLET.hw, PALLET.z1, "hi")];
  const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === "number" ? Math.round(v * 1000) / 1000 : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, round(b)])) : v);
  return round(M);
}
