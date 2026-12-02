// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
// CT scanner geometry (millimetres). World axes: x along the couch (the scanner's z-axis; +x is into
// the gantry, the patient goes in head first), y lateral, z up. Isocentre at (0, 0, ZI).
// The viewer is on the +y side, so y < 0 is the far half of the gantry (drawn solid) and y > 0 the
// near half (drawn translucent).
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { makeMesh } from "./mesh.mjs";
import { torsoAB, HEAD, NECK, LEGS, ARMS, FEET } from "./patient.mjs";

export const WIDTH = 960;
export const HEIGHT = 620;

export const ZI = 1000; // isocentre height above the floor
export const RB = 350; // bore radius (70 cm bore)
export const GX = 440; // gantry half depth along x
export const GY = 1020; // gantry half width
export const GTOP = 1960; // gantry top
export const SKIN = 26; // cover thickness
export const DRUM = { r0: 420, r1: 880, x0: -95, x1: 95 };
export const FOCUS_R = 570; // focus to isocentre
export const SDD = 1040; // focus to detector
export const FAN = (26 * Math.PI) / 180; // half fan angle (≈ 50 cm field at isocentre)
export const ZT_SCAN = ZI - 112; // tabletop surface during the scan
export const ZT_LOAD = 640; // tabletop surface for loading
export const TABLE = { front: 330, len: 2200, hw: 235, th: 46 }; // front = distance ahead of the head
export const BASE = { x0: -1900, x1: -820, hw: 330 };
export const FLOOR = { x: -2650, y: -1200, w: 3950, d: 2400, r: 60 };

const fitPts = [
  ...k.boxCorners(FLOOR, -30, 0), [-GX, -GY, GTOP], [GX, GY, GTOP], [-GX, GY, GTOP], [GX, -GY, GTOP], [1350, 0, ZI + 300], [-2600, 0, ZI],
];
export const P = k.fitProjection(fitPts, WIDTH, HEIGHT, { pad: 14, azimuth: 140, elevation: 22 });
export const V = G.viewOf(P);
const M = makeMesh(P);
export const at = M.at;
export const depth = M.depth;
const part = (id, html, extra = "") => `<g class="part" data-part="${id}"${extra}>${html}</g>`;
const X_ = [1, 0, 0], Y_ = [0, 1, 0], Z_ = [0, 0, 1];

/* ---------- gantry cover: a thin shell ---------- */
function outline(side, inset = 0) {
  const R = 640 - inset, w = GY - inset, top = GTOP - inset, bot = 70 + inset;
  const pts = [[0, top]];
  const cx = w - R, cz = top - R;
  for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 - (i / 14) * (Math.PI / 2); pts.push([side * (cx + R * Math.cos(a)), cz + R * Math.sin(a)]); }
  pts.push([side * w, bot]);
  pts.push([0, bot]);
  return pts;
}
function arc(side, r, n = 24) {
  return Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI; return [side * r * Math.cos(a), ZI + r * Math.sin(a)]; });
}
const yzPrism = (poly, x0, x1, opt) => M.prism(poly, [0, 0, 0], Y_, Z_, X_, x0, x1, opt);
const onCut = (a, b) => (Math.abs(a[0]) < 0.5 && Math.abs(b[0]) < 0.5 ? "cut-shell" : "");

export function coverFaces(side) {
  const faces = [];
  const outer = outline(side), inner = outline(side, SKIN);
  faces.push(...yzPrism([...outer.slice(0, -1), ...inner.slice(0, -1).reverse()], -GX, GX, { sectEdges: onCut }));
  const wall = [...outer, ...arc(side, RB).reverse()];
  faces.push(...yzPrism(wall, -GX, -GX + SKIN, { sectEdges: onCut }));
  faces.push(...yzPrism(wall, GX - SKIN, GX, { sectEdges: onCut }));
  faces.push(...yzPrism([...arc(side, RB + 16), ...arc(side, RB).reverse()], -GX, GX, { sectEdges: onCut }));
  faces.push(...yzPrism([[0, 0], [side * (GY - 40), 0], [side * (GY - 40), 70], [0, 70]], -GX + 30, GX - 30, { sectEdges: onCut }));
  // control panels on the front face, either side of the bore
  faces.push(...M.box([-GX - 22, side > 0 ? 470 : -640, ZI - 330], [-GX, side > 0 ? 640 : -470, ZI - 210]));
  return faces;
}
const annulus = (side, r0, r1, n = 30) => [...arc(side, r1, n), ...arc(side, r0, n).reverse()];
export const drumFaces = (side) => yzPrism(annulus(side, DRUM.r0, DRUM.r1), DRUM.x0, DRUM.x1, { sectEdges: onCut });
export function frameFaces() {
  const f = yzPrism(annulus(-1, 410, 940), 150, 250, { sectEdges: onCut });
  f.push(...M.box([150, -980, 70], [250, -720, 620]));
  // drive motor housing at the bottom of the bearing ring
  f.push(...M.box([150, -300, 70], [300, -80, 260]));
  return f;
}
export function slipFaces() {
  const faces = [];
  for (const [r0, r1] of [[598, 632], [648, 682], [698, 732], [748, 782]]) faces.push(...yzPrism(annulus(-1, r0, r1), 95, 128, { sectEdges: onCut }));
  // brush block on the stationary frame
  faces.push(...M.box([108, -120, ZI + 790], [150, -20, ZI + 830]));
  return faces;
}

/* ---------- couch ---------- */
const CAR = { x: -1880, y: -200, w: 1100, d: 400, r: 24 };
function couchBase() {
  const out = [];
  const plan = { x: BASE.x0, y: -BASE.hw, w: BASE.x1 - BASE.x0, d: BASE.hw * 2, r: 40 };
  out.push(`<path class="iso-halo" d="${k.haloOf(plan, 0, 20, P)}"/>`);
  out.push(k.solidSvg(k.slabOf(plan, 0, 110, P, 8, 8), { tone: "mid", inner: k.lineSvg(k.sideSeam(plan, 40, P, 8), { tone: "faint" }) }));
  const shroud = { x: -1560, y: -210, w: 520, d: 420, r: 30 };
  out.push(k.solidSvg(k.slabOf(shroud, 110, 360, P, 8, 4), { tone: "mid", inner: k.lineSvg(k.sideSeam(shroud, 300, P, 8), { tone: "faint" }) }));
  for (const y of [-BASE.hw + 60, BASE.hw - 140]) out.push(k.solidSvg(k.slabOf({ x: BASE.x1 - 150, y, w: 100, d: 80, r: 12 }, 110, 18, P, 4, 2), { tone: "mid" }));
  out.push(k.dotsSvg(k.corners(plan, 40).map(([x, y]) => at([x, y, 110])), { size: 0.6 }));
  return out.join("");
}
function couchLift(zt) {
  const out = [];
  const col = { x: -1520, y: -170, w: 440, d: 340, r: 20 };
  const top = zt - 190;
  // tall inner column (it slides inside the shroud, so drawn long enough for the lowest couch height)
  out.push(k.solidSvg(k.slabOf(col, 470 - (ZT_SCAN - ZT_LOAD), top - 470 + (ZT_SCAN - ZT_LOAD), P, 8, 2), { tone: "mid", inner: k.lineSvg([560, 640].map((z) => k.sideSeam(col, z, P, 8)).join(""), { tone: "faint" }) }));
  out.push(k.solidSvg(k.slabOf(CAR, top, 130, P, 8, 4), { tone: "mid", inner: k.lineSvg(k.sideSeam(CAR, top + 60, P, 8), { tone: "faint" }) }));
  return out.join("");
}

/* ---------- patient mannequin and tabletop, in patient coordinates ---------- */
// world x = xHead - u, y = y, z = zt + h. Drawn at xHead = 0, zt = 0 and moved as a group.
const sring = (u, a, b, h0, n = 28, ex = 2.4) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
  const r = 1 / Math.pow(Math.pow(Math.abs(c), ex) + Math.pow(Math.abs(s), ex), 1 / ex);
  return [-u, a * c * r, h0 + b * s * r];
});
export function patientFaces() {
  const faces = [];
  const us = [];
  for (let u = NECK.u1 - 12; u <= 1050; u += 18) us.push(u);
  faces.push(...M.loft(us.map((u) => { const { a, b } = torsoAB(u); return sring(u, a, b, b); })));
  faces.push(...M.loft([NECK.u0 - 10, NECK.u1].map((u) => sring(u, NECK.r, NECK.r * 0.95, NECK.h, 20, 2))));
  const hr = [];
  for (let i = 0; i <= 12; i++) {
    const t = -Math.PI / 2 + (i / 12) * Math.PI, s = Math.cos(t);
    hr.push(sring(HEAD.uc + HEAD.l * Math.sin(t), Math.max(3, HEAD.a * s), Math.max(3, HEAD.b * s), HEAD.h, 24, 2));
  }
  faces.push(...M.loft(hr, { caps: [false, false] }));
  for (const side of [-1, 1]) {
    faces.push(...M.loft(LEGS.map(([u, y, r]) => sring(u, r, r * 0.92, r * 0.92, 20, 2.1).map((p) => [p[0], p[1] + side * y, p[2]]))));
    faces.push(...M.loft([24, 80, 150, 205].map((h, i) => Array.from({ length: 16 }, (_, j) => { const t = (j / 16) * Math.PI * 2; const sc = [1, 1.05, 0.95, 0.75][i]; return [-(FEET.u + Math.cos(t) * 40 * sc - i * 8), side * FEET.y + Math.sin(t) * 46 * sc, h]; }))));
    const pts = ARMS.map(([u, y, h]) => [-u, side * y, h]);
    const rings = pts.map((p, i) => {
      const tan = G.unit3(G.sub3(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      const e1 = G.unit3(G.cross3(tan, [0, 0, 1])), e2 = G.cross3(e1, tan), r = ARMS[i][3];
      return Array.from({ length: 16 }, (_, j) => { const t = (j / 16) * Math.PI * 2; return G.add3(p, G.add3(G.mul3(e1, r * Math.cos(t)), G.mul3(e2, r * Math.sin(t)))); });
    });
    faces.push(...M.loft(rings));
  }
  return faces;
}
export function tableFaces() {
  const t = TABLE, xf = t.front, xb = t.front - t.len;
  return [
    ...M.box([xb, -t.hw, -t.th], [xf, t.hw, -8]),
    ...M.box([xb + 40, -t.hw + 18, -8], [xf - 70, t.hw - 18, 0]),
    ...M.box([xf - 20, -120, -8], [xf + 40, 120, 36]),
  ];
}

/* ---------- rotating parts, in the rotor frame ---------- */
// Rotor frame at tube angle θ: d = (0, sinθ, cosθ) points from the isocentre to the focus
// (θ = 0: tube at 12 o'clock), t = (0, cosθ, −sinθ). A local point (x, p, q) is iso + p·d + q·t.
// Each prism is a polygon in (p, q) extruded from x0 to x1.
const rectPQ = (p0, p1, q0, q1) => [[p0, q0], [p1, q0], [p1, q1], [p0, q1]];
const turn = (poly, phi) => poly.map(([p, q]) => [p * Math.cos(phi) - q * Math.sin(phi), p * Math.sin(phi) + q * Math.cos(phi)]);
function detArc(d0, d1, x0, x1, n, part) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const g0 = -FAN * 1.04 + (2 * FAN * 1.04 * i) / n, g1 = -FAN * 1.04 + (2 * FAN * 1.04 * (i + 1)) / n;
    const pt = (dist, g) => [FOCUS_R - dist * Math.cos(g), dist * Math.sin(g)];
    out.push({ part, poly: [pt(d0, g0), pt(d0, g1), pt(d1, g1), pt(d1, g0)], x0, x1, cls: i % 2 ? "" : "alt" });
  }
  return out;
}
const tubePoly = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [FOCUS_R + 128 + 108 * Math.cos(a), 108 * Math.sin(a)]; });
export const ROTOR = [
  { part: "tube", poly: tubePoly, x0: -235, x1: 235 },
  { part: "tube", poly: tubePoly.map(([p, q]) => [FOCUS_R + 128 + (p - FOCUS_R - 128) * 0.55, q * 0.55]), x0: -275, x1: -235 },
  { part: "tube", poly: rectPQ(FOCUS_R + 10, FOCUS_R + 30, -42, 42), x0: -50, x1: 50 },
  { part: "collimator", poly: rectPQ(478, FOCUS_R + 10, -96, 96), x0: -80, x1: 80 },
  { part: "bowtie", poly: [[470, -112], [470, 112], [432, 112], [452, 26], [452, -26], [432, -112]], x0: -64, x1: 64 },
  ...detArc(SDD, SDD + 52, -78, 78, 14, "detector"),
  ...detArc(SDD + 60, SDD + 128, -96, 96, 6, "das"),
  { part: "generator", poly: turn(rectPQ(560, 850, -175, 175), (80 * Math.PI) / 180), x0: -120, x1: 120 },
  { part: "cooler", poly: turn(rectPQ(610, 850, -140, 140), (-80 * Math.PI) / 180), x0: -110, x1: 110 },
  { part: "cooler", poly: turn(rectPQ(850, 868, -100, 100), (-80 * Math.PI) / 180), x0: -80, x1: 80 },
];

/* ---------- build the figure ---------- */
export function build() {
  const far = M.mesh(coverFaces(-1), { tone: "mid" });
  const near = M.mesh(coverFaces(1), { tone: "mid", cls: "ghostcover" });
  const drumFar = M.mesh(drumFaces(-1), { tone: "mid" });
  const drumNear = M.mesh(drumFaces(1), { tone: "lo", cls: "ghostdrum" });
  const frame = M.mesh(frameFaces(), { tone: "lo" });
  const slip = M.mesh(slipFaces(), { tone: "mid" });
  const pat = M.mesh(patientFaces(), { tone: "hi", crease: 0.9 });
  const tab = M.mesh(tableFaces(), { tone: "mid" });
  const body = [
    floor(),
    part("gantry", M.render(far)),
    part("frame", M.render(frame)),
    part("slip-ring", M.render(slip)),
    part("drum", M.render(drumFar)),
    `<g class="rotor-back"></g>`,
    `<g class="beam-back fx"></g>`,
    part("couch-base", couchBase()),
    `<g data-move="lift">${part("couch-lift", couchLift(ZT_SCAN))}</g>`,
    `<g data-move="table">${part("couch-top", M.render(tab))}${part("patient", M.render(pat))}<g class="helix fx"></g><g class="lasers fx"></g></g>`,
    `<g class="slices fx"></g>`,
    `<g class="beam fx"></g>`,
    `<g class="rotor-front"></g>`,
    part("drum", M.render(drumNear)),
    part("gantry", M.render(near)),
    `<g class="laser-src fx"></g>`,
  ];
  return k.figureSvg({ width: WIDTH, height: HEIGHT, label: "A CT scanner gantry cut in half along its axis, the near half drawn translucent, with a patient on the couch.", body: `<g class="cam">${body.join("")}</g>` });
}

function floor() {
  return `<path class="iso-halo" d="${k.haloOf(FLOOR, -30, 30, P)}"/>` + k.solidSvg(k.slabOf(FLOOR, -30, 30, P, 8, 4), { tone: "lo" }) + k.lineSvg(k.planOutline(k.insetPlan(FLOOR, 40), 0, P), { tone: "faint" });
}

/* ---------- runtime data ---------- */
export function extras() {
  const O = at([0, 0, 0]);
  const vec = (p) => G.sub3([...at(p), 0], [...O, 0]).slice(0, 2);
  const anchors = {
    gantry: [-GX, 600, GTOP - 300], frame: [200, -850, 400], "slip-ring": [110, -500, ZI + 560], drum: [0, -700, ZI + 400],
    "couch-base": [-1350, BASE.hw, 110], "couch-lift": [-1300, 200, ZT_SCAN - 120], "couch-top": [-1500, TABLE.hw, -20],
    patient: [-620, 140, 190],
    tube: [0, 0, ZI + FOCUS_R + 236], collimator: [0, 0, ZI + 520], bowtie: [0, 0, ZI + 452], detector: [0, 0, ZI - 480],
    das: [0, 0, ZI - 640], generator: [0, 700, ZI + 120], cooler: [0, -700, ZI + 120],
  };
  return {
    O, ex: vec(X_), ey: vec(Y_), ez: vec(Z_),
    anchorPx: Object.fromEntries(Object.entries(anchors).map(([id, p]) => [id, at(p)])),
    anchor3: anchors,
    L: G.lightOf(P), V, BANDS: [0, 0.2, 0.42, 0.62],
    world: { ZI, RB, GX, GY, FOCUS_R, SDD, FAN, ZT_SCAN, ZT_LOAD, TABLE, DRUM },
    ROTOR,
  };
}

/* ---------- 3D models ---------- */
export function models() {
  const r = (v) => Math.round(v * 10) / 10;
  const meshOf = (faces, t) => ({ k: "mesh", t, faces: faces.map((f) => f.pts.map((p) => p.map(r))) });
  const boxM = (a, b, t) => ({ k: "box", a, b, t });
  const MOD = {};
  MOD.gantry = [meshOf(coverFaces(-1), "mid"), meshOf(coverFaces(1), "glass")];
  MOD.drum = [meshOf([...drumFaces(-1), ...drumFaces(1)], "alu")];
  MOD.frame = [meshOf(frameFaces(), "lo")];
  MOD["slip-ring"] = [meshOf(slipFaces(), "copper")];
  MOD.patient = [meshOf(patientFaces(), "hi")];
  MOD["couch-top"] = [meshOf(tableFaces(), "mid")];
  MOD["couch-base"] = [boxM([BASE.x0, -BASE.hw, 0], [BASE.x1, BASE.hw, 110], "mid"), boxM([-1560, -210, 110], [-1040, 210, 470], "mid")];
  MOD["couch-lift"] = [boxM([-1520, -170, 470], [-1080, 170, ZT_SCAN - 190], "mid"), boxM([CAR.x, CAR.y, ZT_SCAN - 190], [CAR.x + CAR.w, CAR.y + CAR.d, ZT_SCAN - 60], "mid")];
  // rotor parts at θ = 0 (tube at the top); the page rotates them to the current angle before a pull
  const tone = { tube: "mid", collimator: "lead", bowtie: "alu", detector: "hi", das: "lo", generator: "mid", cooler: "mid" };
  for (const c of ROTOR) {
    const pt = (x, [p, q]) => [x, q, ZI + p];
    const faces = M.prism(c.poly.map(([p, q]) => [q, p]), [0, 0, ZI], Y_, Z_, X_, c.x0, c.x1).map((f) => ({ pts: f.pts }));
    void pt;
    (MOD[c.part] ||= []).push(meshOf(faces, tone[c.part]));
  }
  return MOD;
}
