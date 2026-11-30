import * as k from "../../assets/kit/iso-kit.mjs";
import * as G from "../../assets/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../../assets/kit/tube.mjs";
import { cutLathe, cutFrame } from "../../assets/engine/section.mjs";

// World units are millimetres. z = 0 is the bench top. Chamber axis at x = y = 0.
export const WIDTH = 640;
export const HEIGHT = 470;
export const PLATE = { x: -190, y: -125, w: 560, d: 250, r: 8 };
export const BASE = { x: -84, y: -84, w: 168, d: 168, r: 12 };
export const R = { liner0: 28.6, liner1: 30.2, well0: 30.5, well1: 32.5, col0: 46.4, col1: 47.2, out0: 61, out1: 64, pb0: 64.5, pb1: 72.5, case1: 75 };
export const Z = { base: 14, vessel0: 14, floor0: 55, floor1: 57, top: 310, cap: 318, lip: 322, gas0: 20, gas1: 306 };
export const DIP = { cradle0: 100, vial0: 104, vial1: 150, cap1: 156, rod1: 338, raise: 110 };
export const READ = { x: 150, y: -104, w: 200, d: 124, r: 6 };
export const READ_Z = 84;
export const FACE_Y = READ.y + READ.d;
export const LCD = { x0: 165, x1: 277, z0: 40, z1: 74 };
export const KEYS = [{ id: "Tc99m", label: "Tc-99m", z: 62 }, { id: "I131", label: "I-131", z: 46 }, { id: "F18", label: "F-18", z: 30 }];
export const POT = [-120, 70];

export const P = k.fitProjection(
  [...k.boxCorners(PLATE, -17, 0), [0, 0, DIP.rod1 + DIP.raise + 12], [READ.x + READ.w, READ.y, READ_Z + 10]],
  WIDTH,
  HEIGHT,
  { pad: 16, azimuth: 40, elevation: 24 },
);
export const V = G.viewOf(P);
export const at = (p) => k.iso(p, P);
export const depth = (p) => G.dot3(p, V);
const Sd = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const poly = (pts) => k.pathOf(pts.map(at), true);

export const CF = cutFrame([0, 0, 0], [0, 0, 1], P);
export const AX = G.frameOf([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
export const inPlane = (u, s, v = 0) => G.add3(G.add3(CF.o, G.mul3(CF.a, s)), G.add3(G.mul3(CF.u, u), G.mul3(CF.v, v)));
const part = (id, html, extra = "") => `<g class="part" data-part="${id}"${extra}>${html}</g>`;

function fbox(F, u0, u1, s0, s1, v0, v1, tone = "mid", cls = "") {
  const c = (u, s, v) => G.add3(G.add3(F.o, G.mul3(F.a, s)), G.add3(G.mul3(F.u, u), G.mul3(F.v, v)));
  const faces = [
    [[u0, s0, v0], [u1, s0, v0], [u1, s1, v0], [u0, s1, v0]], [[u0, s0, v1], [u0, s1, v1], [u1, s1, v1], [u1, s0, v1]],
    [[u0, s0, v0], [u0, s1, v0], [u0, s1, v1], [u0, s0, v1]], [[u1, s0, v0], [u1, s0, v1], [u1, s1, v1], [u1, s1, v0]],
    [[u0, s0, v0], [u0, s0, v1], [u1, s0, v1], [u1, s0, v0]], [[u0, s1, v0], [u1, s1, v0], [u1, s1, v1], [u0, s1, v1]],
  ].map((q) => q.map(([u, s, v]) => c(u, s, v)));
  const center = c((u0 + u1) / 2, (s0 + s1) / 2, (v0 + v1) / 2);
  const out = [];
  for (const q of faces) {
    const n = G.cross3(G.sub3(q[1], q[0]), G.sub3(q[3], q[0]));
    const mid = q.reduce((m, p) => G.add3(m, G.mul3(p, 0.25)), [0, 0, 0]);
    const outward = G.dot3(n, G.sub3(mid, center)) >= 0 ? n : G.mul3(n, -1);
    if (G.dot3(outward, V) <= 0) continue;
    out.push(`<path class="cf ${cls}" data-shade="${G.toneOf(outward, P)}" d="${poly(q)}"/>`);
  }
  return `<g class="iso-solid">${out.join("")}<path class="iso-line iso-edge" data-tone="${tone}" d="${k.pathOf(G.hullOf(faces.flat().map(at)), true)}"/></g>`;
}

function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -17, 12, P)}"/>`];
  for (const [x, y] of k.corners(PLATE, 22).sort((a, b) => depth([...a, 0]) - depth([...b, 0]))) {
    out.push(Sd(k.cylinder(x, y, 7, -17, 1.6, P, 28), { tone: "lo" }));
    out.push(Sd(k.cylinder(x, y, 5.4, -15.4, 3.4, P, 28), { tone: "mid" }));
  }
  out.push(Sd(k.slabOf(PLATE, -12, 12, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  out.push(D(k.corners(PLATE, 10).map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  const strip = { x: -170, y: PLATE.y + PLATE.d - 14, w: 160, d: 7, r: 1 };
  out.push(Sd(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 5, 2, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  return out.join("");
}

function plinth() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, 0, 4, P)}" style="filter:blur(6px)"/>`];
  out.push(Sd(k.slabOf(BASE, 0, Z.base, P, 6, 1), { tone: "mid", inner: L(k.sideSeam(BASE, 5, P, 6), { tone: "faint" }) }));
  out.push(D(k.corners(BASE, 10).map(([x, y]) => at([x, y, Z.base])), { size: 0.5 }));
  return out.join("");
}

const SHIELD = [
  { section: [[Z.vessel0, R.pb0], [Z.vessel0, R.pb1], [Z.top + 2, R.pb1], [Z.top + 2, R.pb0]], cut: "cut-pb", edge: "mid" },
  { section: [[Z.vessel0, R.pb1], [Z.vessel0, R.case1], [Z.cap, R.case1], [Z.cap, R.well1], [Z.top + 2, R.well1], [Z.top + 2, R.pb1]], cut: "cut-al", edge: "hi" },
];
const VESSEL = [
  { section: [[Z.vessel0, 0], [Z.vessel0, R.out1], [Z.top, R.out1], [Z.top, R.out0], [Z.gas0, R.out0], [Z.gas0, 0]], cut: "cut-al", edge: "hi" },
  { section: [[Z.gas1, R.well1], [Z.gas1, R.out0], [Z.top, R.out0], [Z.top, R.well1]], cut: "cut-al", edge: "hi" },
];
const WELL = [{ section: [[Z.floor0, 0], [Z.floor0, R.well1], [Z.top, R.well1], [Z.top, R.well0], [Z.floor1, R.well0], [Z.floor1, 0]], cut: "cut-al", edge: "hi" }];
const COLLECTOR = [{ section: [[37.2, 0], [37.2, R.col1], [292, R.col1], [292, R.col0], [38, R.col0], [38, 0]], cut: "cut-cu", edge: "hi" }];
const LINER = [{ section: [[57.5, 0], [57.5, R.liner1], [Z.cap, R.liner1], [Z.cap, 36], [Z.lip, 36], [Z.lip, R.liner0], [59, R.liner0], [59, 0]], cls: "glass", cut: "cut-liner", edge: "mid" }];

function gasTint() {
  const ring = [[R.well1, Z.floor0], [R.well1, Z.gas1], [R.out0, Z.gas1], [R.out0, Z.gas0], [0, Z.gas0], [0, Z.floor0]];
  const side = (sgn) => `<path class="gas" d="${poly(ring.map(([u, s]) => inPlane(sgn * u, s)))}"/>`;
  return side(1) + side(-1);
}

function insulators() {
  const out = [];
  for (const sgn of [1, -1]) for (const s of [60, 280]) out.push(fbox(CF, sgn * 44.6, sgn * 49, s - 3, s + 3, -2, 2, "lo", "ins"));
  return out.join("");
}

// Chamber connector on the casing, facing the readout; readout socket on its front panel.
const CDIR = G.unit3([0.72, 0.69, 0]);
export const CONN = { o: G.mul3(CDIR, R.case1).map((v, i) => (i === 2 ? 34 : v)), d: CDIR };
CONN.o[2] = 34;
export const SOCK = { o: [244, FACE_Y, 13], d: [0, 1, 0] };
function connector() {
  const F = G.frameAlong(CONN.o, CONN.d);
  return Sd(G.disc(0, 5, 8.5, F, P), { tone: "mid" }) + Sd(G.disc(5, 15, 6.5, F, P), { tone: "hi", inner: k.fadedSvg(G.ribsOf(F, 5.4, 14.6, 6.5, 18, P, { fade: [0.05, 0.4] }), { tone: "lo" }) });
}
function socketPart() {
  const F = G.frameAlong(SOCK.o, SOCK.d);
  return Sd(G.disc(0, 3, 9, F, P), { tone: "mid" }) + Sd(G.disc(3, 13, 6.5, F, P), { tone: "hi", inner: k.fadedSvg(G.ribsOf(F, 3.4, 12.6, 6.5, 18, P, { fade: [0.05, 0.4] }), { tone: "lo" }) });
}
export function cableRoute() {
  const a = G.add3(CONN.o, G.mul3(CONN.d, 15));
  const b = G.add3(CONN.o, G.mul3(CONN.d, 34));
  const e = G.add3(SOCK.o, [0, 13, 0]);
  return [a, b, [b[0] + 6, b[1] + 6, 6], [b[0] + 14, b[1] + 16, 3.2], [150, 96, 3.2], [SOCK.o[0], 80, 3.2], [SOCK.o[0], e[1] + 18, SOCK.o[2]], e];
}
function cable() {
  const pts = G.fillet(cableRoute(), 12, 8, { P, tube: 3 });
  return tubePieces(pts, 3, P, { maxLength: 22 }).sort((a, b) => depth(a.mid) - depth(b.mid)).map((p) => tubeSvg(p, { tone: "mid" })).join("");
}
export function cablePath() { return G.resample(G.fillet(cableRoute(), 12, 8, { P, tube: 3 }), 3).map(at).map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]); }

function readout() {
  const out = [`<path class="iso-halo" d="${k.haloOf(READ, 0, 6, P)}" style="filter:blur(6px)"/>`];
  for (const [x, y] of k.corners(READ, 14)) out.push(Sd(k.cylinder(x, y, 5, -0.5, 2, P, 20), { tone: "lo" }));
  out.push(Sd(k.slabOf(READ, 1.5, READ_Z - 1.5, P, 6, 1.2), { tone: "mid", inner: L(k.sideSeam(READ, 12, P, 6), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(READ, 5), READ_Z, P, 4), { tone: "lo" }));
  out.push(D(k.corners(k.insetPlan(READ, 5), 4).map(([x, y]) => at([x, y, READ_Z])), { size: 0.5 }));
  const plateL = { x: READ.x + 16, y: FACE_Y, w: 60, d: 0.8, r: 0.4 };
  out.push(Sd(k.slabOf(plateL, 10, 12, P, 2), { tone: "mid", crease: "none" }));
  const rule = (z, x1) => k.segment([plateL.x + 4, FACE_Y + 0.85, z], [x1, FACE_Y + 0.85, z], P);
  out.push(L(rule(18, plateL.x + 44) + rule(15, plateL.x + 30) + rule(12.5, plateL.x + 52), { tone: "lo", free: true }));
  return out.join("");
}
function display() {
  const out = [];
  out.push(Sd(k.slabOf({ x: LCD.x0 - 5, y: FACE_Y, w: LCD.x1 - LCD.x0 + 10, d: 1.6, r: 2 }, LCD.z0 - 5, LCD.z1 - LCD.z0 + 10, P, 3, 0.4), { tone: "mid" }));
  const y = FACE_Y + 1.65;
  out.push(`<path class="lcd" d="${poly([[LCD.x0, y, LCD.z0], [LCD.x1, y, LCD.z0], [LCD.x1, y, LCD.z1], [LCD.x0, y, LCD.z1]])}"/>`);
  out.push(`<g class="lcd-ink">`);
  out.push(k.faceTextSvg(k.sideMatrix([LCD.x1 - 22, y + 0.05], LCD.z1 - 9, P, "left"), "0.0", { size: 16, tone: "hi", anchor: "end" }).replace("<text ", '<text data-lcd="rate" '));
  out.push(k.faceTextSvg(k.sideMatrix([LCD.x1 - 19, y + 0.05], LCD.z1 - 13, P, "left"), "MBq", { size: 5, tone: "hi" }).replace("<text ", '<text data-lcd="unit" '));
  out.push(k.faceTextSvg(k.sideMatrix([LCD.x0 + 5, y + 0.05], LCD.z0 + 5, P, "left"), "Tc-99m", { size: 5.5, tone: "hi" }).replace("<text ", '<text data-lcd="nuc" '));
  out.push(`</g>`);
  return out.join("");
}
function keys() {
  const out = [];
  for (const key of KEYS) {
    out.push(`<g data-key="${key.id}">${Sd(k.slabOf({ x: 293, y: FACE_Y, w: 40, d: 2.4, r: 1.5 }, key.z - 5, 10, P, 3, 0.4), { tone: "mid" })}</g>`);
    out.push(k.faceTextSvg(k.sideMatrix([297, FACE_Y + 2.45], key.z - 1.8, P, "left"), key.label, { size: 4.4, tone: "lo" }));
  }
  out.push(Sd(k.slabOf({ x: 165, y: FACE_Y, w: 26, d: 2.4, r: 1.5 }, 20, 9, P, 3, 0.4), { tone: "hi" }));
  out.push(k.faceTextSvg(k.sideMatrix([169, FACE_Y + 2.45], 23, P, "left"), "ZERO", { size: 4, tone: "lo" }));
  return out.join("");
}

function pot() {
  const [x, y] = POT;
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: x - 24, y: y - 24, w: 48, d: 48, r: 24 }, 0, 4, P)}" style="filter:blur(5px)"/>`];
  out.push(Sd(k.cylinder(x, y, 24, 0, 58, P, 48, 0.8), { tone: "lo", inner: L([12, 46].map((z) => k.sideArc(x, y, 24, z, P, 32)).join(""), { tone: "faint" }) }));
  out.push(Sd(k.cylinder(x, y, 25, 58, 12, P, 48, 0.8), { tone: "mid" }));
  out.push(Sd(k.cylinder(x, y, 7, 70, 6, P, 24), { tone: "mid" }));
  out.push(L(k.knurl(x, y, 7, 70, 76, 18, P), { tone: "lo" }));
  return out.join("");
}

function dipper() {
  const out = [];
  out.push(Sd(G.disc(DIP.cradle0, DIP.cradle0 + 3, 15, AX, P), { tone: "mid" }));
  out.push(Sd(G.ringBand(DIP.cradle0 + 3, DIP.cradle0 + 12, 13.4, 15, AX, P), { tone: "mid" }));
  out.push(`<g class="glassy">${Sd(G.disc(DIP.cradle0 + 12, DIP.rod1, 2.4, G.frameOf([16, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]), P), { tone: "mid" })}</g>`);
  const hF = G.frameOf([16, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  out.push(Sd(G.disc(DIP.rod1, DIP.rod1 + 4, 9, hF, P), { tone: "mid" }));
  out.push(L(G.circleOf(hF, DIP.rod1 + 4, 4, P), { tone: "lo" }));
  return out.join("");
}
function vial() {
  const out = [];
  out.push(`<g class="glassy">${Sd(G.solidOf([[DIP.vial0, 10], [DIP.vial0 + 1.5, 12, 1], [DIP.vial1 - 8, 12], [DIP.vial1 - 4, 7, 1], [DIP.vial1, 7]], AX, P), { tone: "mid" })}</g>`);
  out.push(`<g class="liquid">${Sd(G.disc(DIP.vial0 + 1.5, DIP.vial0 + 18, 11, AX, P), { tone: "hi" })}</g>`);
  out.push(Sd(G.disc(DIP.vial1, DIP.cap1, 8.5, AX, P), { tone: "hi", inner: k.fadedSvg(G.ribsOf(AX, DIP.vial1 + 0.4, DIP.cap1 - 0.4, 8.5, 20, P, { fade: [0.05, 0.4] }), { tone: "lo" }) }));
  return out.join("");
}

export function build() {
  const SH = cutLathe(SHIELD, CF, P, { steps: 56 });
  const VS = cutLathe(VESSEL, CF, P, { steps: 56 });
  const CO = cutLathe(COLLECTOR, CF, P, { steps: 48 });
  const LI = cutLathe(LINER, CF, P, { steps: 48 });
  const WE = cutLathe(WELL, CF, P, { steps: 48 });
  const body = [
    plate(),
    part("pot", pot()),
    part("chamber", plinth()),
    part("shield", SH.body),
    part("chamber", VS.body),
    part("well", WE.body),
    part("collector", CO.body + insulators()),
    part("liner", LI.body),
    `<g class="fx gas-g">${gasTint()}</g>`,
    part("shield", SH.sect),
    part("chamber", VS.sect),
    part("well", WE.sect),
    part("collector", CO.sect),
    part("liner", LI.sect),
    part("readout", readout()),
    part("display", display()),
    part("keys", keys()),
    part("cable", connector() + cable() + socketPart()),
    `<g class="fx fx-ions"></g>`,
    part("dipper", dipper(), ` data-move="dipper"`),
    part("vial", vial(), ` data-move="dipper"`),
    `<g class="fx fx-photons"></g><g class="fx fx-cable"></g>`,
  ];
  return k.figureSvg({
    width: WIDTH,
    height: HEIGHT,
    label: "A radionuclide calibrator on a bench, drawn in half section: a lead-shielded well-type ionisation chamber filled with pressurised argon, with a plastic liner and an acrylic dipper holding a vial in the well, connected by cable to a readout unit with a display and nuclide keys. A lead pot stands beside it.",
    body: [`<g class="cam">`, ...body, `</g>`],
  });
}

export function extras() {
  const O = at([0, 0, 0]);
  const vec = (p) => { const q = at(p); return [q[0] - O[0], q[1] - O[1]]; };
  const anchors = {
    chamber: inPlane(-R.out1, 200), well: inPlane(-R.well1, 260), shield: inPlane(R.case1, 250), collector: inPlane(-R.col1, 220), liner: [0, 0, Z.lip], dipper: [16, 0, DIP.rod1 + 4],
    vial: [0, 0, DIP.cap1], cable: cableRoute()[4], readout: [READ.x + 20, READ.y + 20, READ_Z], display: [(LCD.x0 + LCD.x1) / 2, FACE_Y, LCD.z1], keys: [313, FACE_Y, 68], pot: [POT[0], POT[1], 76],
  };
  return {
    O, ex: vec([1, 0, 0]), ey: vec([0, 1, 0]), ez: vec([0, 0, 1]),
    anchorPx: Object.fromEntries(Object.entries(anchors).map(([key, p]) => [key, at(p)])),
    CF: { o: CF.o, a: CF.a, u: CF.u, v: CF.v },
    R, Z, DIP, cablePath: cablePath(),
  };
}

export function models() {
  const Fr = (F) => ({ o: F.o, a: F.a, u: F.u, v: F.v });
  const cf = Fr(CF), ax = Fr(AX);
  const HALF = [0, Math.PI];
  const rev = (F, sec, t, phi = null) => ({ k: "rev", F, sec, t, phi });
  const disc = (F, s0, s1, r, t) => rev(F, [[s0, 0], [s0, r], [s1, r], [s1, 0]], t);
  const box = (x0, y0, z0, x1, y1, z1, t) => ({ k: "box", a: [x0, y0, z0], b: [x1, y1, z1], t });
  const plan = (p, z0, z1, t) => box(p.x, p.y, z0, p.x + p.w, p.y + p.d, z1, t);
  const M = {};
  M.shield = SHIELD.map((r, i) => rev(cf, r.section, i ? "alu" : "lead", HALF));
  M.chamber = [plan(BASE, 0, Z.base, "mid"), ...VESSEL.map((r) => rev(cf, r.section, "alu", HALF))];
  M.well = [rev(cf, WELL[0].section, "alu", HALF)];
  M.collector = [rev(cf, COLLECTOR[0].section, "copper", HALF)];
  M.liner = [rev(cf, LINER[0].section, "glass", HALF)];
  const rodF = { o: [16, 0, 0], a: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] };
  M.dipper = [disc(ax, DIP.cradle0, DIP.cradle0 + 3, 15, "mid"), rev(ax, [[DIP.cradle0 + 3, 13.4], [DIP.cradle0 + 3, 15], [DIP.cradle0 + 12, 15], [DIP.cradle0 + 12, 13.4]], "mid"), disc(rodF, DIP.cradle0 + 12, DIP.rod1, 2.4, "glass"), disc(rodF, DIP.rod1, DIP.rod1 + 4, 9, "mid")];
  M.vial = [rev(ax, [[DIP.vial0, 0], [DIP.vial0, 10], [DIP.vial0 + 1.5, 12], [DIP.vial1 - 8, 12], [DIP.vial1 - 4, 7], [DIP.vial1, 7], [DIP.vial1, 0]], "glass"), disc(ax, DIP.vial0 + 1.5, DIP.vial0 + 18, 11, "heat"), disc(ax, DIP.vial1, DIP.cap1, 8.5, "hi")];
  const cF = G.frameAlong(CONN.o, CONN.d), sF = G.frameAlong(SOCK.o, SOCK.d);
  M.cable = [{ k: "tube", r: 3, t: "lo", pts: G.fillet(cableRoute(), 12, 8, { P, tube: 3 }) }, disc(Fr(cF), 0, 5, 8.5, "mid"), disc(Fr(cF), 5, 15, 6.5, "hi"), disc(Fr(sF), 0, 3, 9, "mid"), disc(Fr(sF), 3, 13, 6.5, "hi")];
  M.readout = [plan(READ, 1.5, READ_Z, "mid")];
  M.display = [box(LCD.x0 - 5, FACE_Y, LCD.z0 - 5, LCD.x1 + 5, FACE_Y + 1.6, LCD.z1 + 5, "mid"), box(LCD.x0, FACE_Y + 1.6, LCD.z0, LCD.x1, FACE_Y + 1.8, LCD.z1, "glass")];
  M.keys = [...KEYS.map((key) => box(293, FACE_Y, key.z - 5, 333, FACE_Y + 2.4, key.z + 5, "mid")), box(165, FACE_Y, 20, 191, FACE_Y + 2.4, 29, "hi")];
  M.pot = [disc(VERTF(POT[0], POT[1]), 0, 58, 24, "lead"), disc(VERTF(POT[0], POT[1]), 58, 70, 25, "mid"), disc(VERTF(POT[0], POT[1]), 70, 76, 7, "mid")];
  const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === "number" ? Math.round(v * 1000) / 1000 : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, round(b)])) : v);
  return round(M);
}
const VERTF = (x, y) => ({ o: [x, y, 0], a: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] });
