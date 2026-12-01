// Detector mode: one rectangular Anger gamma-camera head, face down, in half section (cut on y = 0,
// near half removed), over a two-lobe thyroid phantom. World units: millimetres. z up.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { tubePieces, tubeSvg } from "./kit/tube.mjs";
import { cutLathe, cutFrame } from "./engine/section.mjs";

export const WIDTH = 900;
export const HEIGHT = 640;

// Layer heights (z) of the stack, bottom up
export const Z = {
  col0: 0, col1: 30,          // LEHR collimator (30 mm here; real 24–35 mm)
  win0: 30, win1: 31.5,       // aluminium entrance window of the crystal can
  x0: 31.5, x1: 41,           // NaI(Tl) crystal, 9.5 mm
  lg0: 41, lg1: 53,           // glass light guide / optical window
  pm0: 53, pmNeck: 100, pm1: 128, // PMT glass envelope
  base1: 150, amp1: 160,      // PMT base (divider) and preamp
  top0: 262, top1: 274,       // housing top
};
export const HX = 330, HY = 258;           // housing half width (x) and depth (y from 0 to -HY)
export const XT = { x: 295, y: 228 };      // crystal half width, depth
export const COL = { x: 322, y: 250 };
export const HOLE = 6, SEPTUM = 1.6;       // drawn hole and septum widths (exaggerated about 4x)
export const PITCH = HOLE + SEPTUM;
export const R_PMT = 18, PMT_PITCH = 39;   // drawn ≈ 36 mm tubes (about half a typical 3-inch tube)
// hex-packed PMT array over the full face (both halves): rows every PITCH·√3/2
export const PMTS = (() => {
  const out = [];
  const dy = PMT_PITCH * Math.sqrt(3) / 2;
  for (let r = -7; r <= 7; r++) {
    const y = r * dy, odd = Math.abs(r) % 2 === 1;
    for (let i = -9; i <= 9; i++) {
      const x = odd ? (i + 0.5) * PMT_PITCH : i * PMT_PITCH;
      if (Math.abs(x) + R_PMT > XT.x - 1 || Math.abs(y) + R_PMT > XT.y) continue;
      out.push({ x: +x.toFixed(2), y: +y.toFixed(2), row: r });
    }
  }
  return out;
})();
export const CUT_ROW = PMTS.filter((p) => p.row === 0);
// phantom: two lobes and an isthmus, just behind the cut plane
export const PH = { x: -80, y: -64, w: 160, d: 64, z0: -118, z1: -70 };
export const LOBES = [{ x: -20, y0: -2, y1: -44, z: -94, r: 9.4 }, { x: 20, y0: -2, y1: -44, z: -94, r: 9.4 }];
export const SUPPORT = { x: -170, y: -150, w: 340, d: 150, z0: -140, z1: -118 };
export const ARM = { x: -110, y: -340, w: 220, d: 70, z0: 70, z1: 380 };

export const P = k.fitProjection(
  [[-HX, 0, Z.col0], [HX, 0, Z.col0], [-HX, -HY, Z.top1], [HX, -HY, Z.top1], [HX, 0, Z.top1], [-HX, 0, Z.top1],
   [SUPPORT.x, 0, -160], [SUPPORT.x + SUPPORT.w, 0, -160], [ARM.x, ARM.y, ARM.z1], [ARM.x + ARM.w, ARM.y, ARM.z1]],
  WIDTH, HEIGHT, { pad: 26, azimuth: 70, elevation: 20 },
);
export const V = G.viewOf(P);
export const at = (p) => k.iso(p, P);
export const depth = (p) => G.dot3(p, V);
const Sd = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const poly = (pts) => k.pathOf(pts.map(at), true);
const part = (id, html, extra = "") => `<g class="part" data-part="${id}"${extra}>${html}</g>`;
const box = (x0, x1, y0, y1, z0, z1, steps = 2, bevel = 0) => k.slabOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r: 0.6 }, z0, z1 - z0, P, steps, bevel);
const face = (x0, x1, z0, z1, y = 0) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
const sect = (x0, x1, z0, z1, cls, tone = "mid") => `<path class="cs ${cls}" d="${face(x0, x1, z0, z1)}"/><path class="iso-line" data-tone="${tone}" d="${face(x0, x1, z0, z1)}"/>`;

/* ---------- housing ---------- */
const WALL = 16, STEEL = 3;
function housingBack() {
  const out = [];
  out.push(Sd(box(-HX, HX, -HY, -HY + WALL, Z.col1, Z.top1, 2), { tone: "mid" }));
  out.push(Sd(box(-HX, -HX + WALL, -HY, 0, Z.col1, Z.top1, 2), { tone: "mid" }));
  // bolts on back wall inner face
  const bolts = [];
  for (const x of [-280, -140, 0, 140, 280]) for (const z of [70, 240]) bolts.push(at([x, -HY + WALL, z]));
  out.push(D(bolts, { size: 0.6, tone: "lo" }));
  return out.join("");
}
function housingSect() {
  // cut faces of the walls at y = 0: steel skin + lead lining
  return [
    sect(-HX, -HX + STEEL, Z.col1, Z.top1, "cut-steel"), sect(-HX + STEEL, -HX + WALL, Z.col1, Z.top0, "cut-pb"),
    sect(HX - STEEL, HX, Z.col1, Z.top1, "cut-steel"), sect(HX - WALL, HX - STEEL, Z.col1, Z.top0, "cut-pb"),
    sect(-HX, HX, Z.top1 - STEEL, Z.top1, "cut-steel"), sect(-HX + WALL, HX - WALL, Z.top0, Z.top1 - STEEL, "cut-pb"),
  ].join("");
}
function housingFront() {
  // right wall and top cover drawn see-through so the inside stays visible
  return `<g class="glassy see">${Sd(box(HX - WALL, HX, -HY, 0, Z.col1, Z.top1, 2), { tone: "lo" })}${Sd(box(-HX, HX, -HY, 0, Z.top0, Z.top1, 2), { tone: "lo" })}</g>`;
}
function arm() {
  const out = [Sd(box(ARM.x, ARM.x + ARM.w, ARM.y, ARM.y + ARM.d, ARM.z0, ARM.z1, 3, 2), { tone: "lo", inner: L(k.sideSeam({ x: ARM.x, y: ARM.y, w: ARM.w, d: ARM.d, r: 0.6 }, ARM.z1 - 30, P, 2), { tone: "faint" }) })];
  // mounting plate on the back of the head
  out.push(Sd(box(-150, 150, -HY - 12, -HY, 90, 250, 2, 1), { tone: "mid" }));
  out.push(D([[-130, 110], [130, 110], [-130, 230], [130, 230]].map(([x, z]) => at([x, -HY - 12, z])), { size: 0.7, tone: "lo" }));
  return out.join("");
}

/* ---------- collimator ---------- */
export const HOLES = (() => { const out = []; for (let x = -COL.x + 10 + HOLE / 2; x < COL.x - 10; x += PITCH) out.push(+x.toFixed(2)); return out; })();
function collimator() {
  const out = [];
  out.push(Sd(box(-COL.x - 8, COL.x + 8, -COL.y - 8, 0, Z.col0, Z.col1, 2), { tone: "mid" }));
  // cut face: dark channels (holes) between lead septa
  out.push(`<path class="cs hole" d="${face(-COL.x + 10, COL.x - 10, Z.col0, Z.col1)}"/>`);
  const septa = [];
  for (const x of HOLES) septa.push(face(x + HOLE / 2, x + HOLE / 2 + SEPTUM, Z.col0, Z.col1));
  out.push(`<path class="cs cut-pb sept" d="${septa.join("")}"/>`);
  out.push(sect(-COL.x - 8, -COL.x + 10, Z.col0, Z.col1, "cut-steel"), sect(COL.x - 10, COL.x + 8, Z.col0, Z.col1, "cut-steel"));
  out.push(`<path class="iso-line" data-tone="mid" d="${face(-COL.x - 8, COL.x + 8, Z.col0, Z.col1)}"/>`);
  out.push(`<path class="holes-top" fill="url(#hexpat)" d="${poly([[-COL.x + 10, -COL.y + 10, Z.col1 + .05], [COL.x - 10, -COL.y + 10, Z.col1 + .05], [COL.x - 10, 0, Z.col1 + .05], [-COL.x + 10, 0, Z.col1 + .05]])}"/>`);
  return out.join("");
}
// hexagonal hole pattern laid on the collimator top face (world mm mapped by the face's affine projection)
export function hexPattern() {
  const O = at([0, 0, 0]), ex = G.sub3([...at([1, 0, 0]), 0], [...O, 0]), ey = G.sub3([...at([0, 1, 0]), 0], [...O, 0]), ez = G.sub3([...at([0, 0, 1]), 0], [...O, 0]);
  const e0 = O[0] + ez[0] * Z.col1 + ex[0] * HOLES[0], e1 = O[1] + ez[1] * Z.col1 + ex[1] * HOLES[0];
  const W = PITCH, Hh = PITCH * Math.sqrt(3), Rc = HOLE / Math.sqrt(3);
  const hex = (cx, cy) => "M" + Array.from({ length: 6 }, (_, i) => { const a = (30 + 60 * i) * Math.PI / 180; return (cx + Math.cos(a) * Rc).toFixed(3) + " " + (cy + Math.sin(a) * Rc).toFixed(3); }).join("L") + "Z";
  const cells = [[0, 0], [W, 0], [0, Hh], [W, Hh], [W / 2, Hh / 2]].map(([a, b]) => hex(a, b)).join("");
  return `<pattern id="hexpat" patternUnits="userSpaceOnUse" width="${W}" height="${Hh.toFixed(4)}" patternTransform="matrix(${ex[0].toFixed(5)} ${ex[1].toFixed(5)} ${ey[0].toFixed(5)} ${ey[1].toFixed(5)} ${e0.toFixed(3)} ${e1.toFixed(3)})"><rect width="${W}" height="${Hh.toFixed(4)}" class="hp-lead"/><path class="hp-hole" d="${cells}"/></pattern>`;
}

/* ---------- crystal stack ---------- */
function windowAl() { return Sd(box(-XT.x - 4, XT.x + 4, -XT.y - 4, 0, Z.win0, Z.win1, 2), { tone: "mid", crease: "none" }) + sect(-XT.x - 4, XT.x + 4, Z.win0, Z.win1, "cut-al"); }
function crystal() {
  return `<g class="xtal">${Sd(box(-XT.x, XT.x, -XT.y, 0, Z.x0, Z.x1, 2), { tone: "hi" })}<path class="cs xtal-cut" d="${face(-XT.x, XT.x, Z.x0, Z.x1)}"/><path class="iso-line" data-tone="hi" d="${face(-XT.x, XT.x, Z.x0, Z.x1)}"/></g>`;
}
function reflector() {
  // thin white reflector on the crystal sides + can rim
  return Sd(box(-XT.x - 4, -XT.x, -XT.y - 4, 0, Z.x0, Z.lg1, 2), { tone: "hi" }) + Sd(box(XT.x, XT.x + 4, -XT.y - 4, 0, Z.x0, Z.lg1, 2), { tone: "hi" }) + Sd(box(-XT.x - 4, XT.x + 4, -XT.y - 4, -XT.y, Z.x0, Z.lg1, 2), { tone: "hi" });
}
function lightGuide() {
  return `<g class="glassy lg">${Sd(box(-XT.x, XT.x, -XT.y, 0, Z.lg0, Z.lg1, 2), { tone: "mid" })}</g><path class="cs cut-glass" d="${face(-XT.x, XT.x, Z.lg0, Z.lg1)}"/><path class="iso-line" data-tone="mid" d="${face(-XT.x, XT.x, Z.lg0, Z.lg1)}"/>`;
}

/* ---------- photomultipliers ---------- */
// PMT section, s along the axis from the face (z = Z.pm0), r radius
const SA = 0.9, SR = 0.53;
const scl = (sec) => sec.map(([s, r]) => [+(s * SA).toFixed(2), +(r * SR).toFixed(2)]);
export const PMT_SEC = scl([[0, 0], [0, 33], [2, 34], [44, 34], [56, 24], [75, 24], [75, 0]]);
const GLASS_SEC = scl([[0, 30.5], [0, 33], [2, 34], [44, 34], [56, 24], [75, 24], [75, 22.5], [55.2, 22.5], [43, 32.5], [2.6, 32.5], [1.4, 31.6], [1.4, 30.5]]);
const MU_SEC = [[1.8, 18.6], [1.8, 19.2], [63, 19.2], [63, 18.6]];
const BASE_SEC = scl([[75, 0], [75, 25.5], [97, 25.5], [97, 0]]);
export const PM_LEN = 75 * SA, PM_TOP = 97 * SA;
export const DYN = Array.from({ length: 10 }, (_, i) => ({ s: (50 + i * 3) * SA, side: i % 2 ? 1 : -1 }));
const pmFrame = (x) => cutFrame([x, 0, Z.pm0], [0, 0, 1], P);
export const inPlaneOf = (F, u, s, v = 0) => G.add3(G.add3(F.o, G.mul3(F.a, s)), G.add3(G.mul3(F.u, u), G.mul3(F.v, v)));

function pmtWhole(p) {
  const out = [];
  out.push(Sd(k.cylinder(p.x, p.y, 19.2, Z.pm0 + 1.8, 61, P, 24), { tone: "mid" }));
  out.push(Sd(k.cylinder(p.x, p.y, 13.3, Z.pm0 + 63, PM_TOP - 63, P, 20), { tone: "lo" }));
  out.push(Sd(k.cylinder(p.x, p.y, 7.5, Z.pm0 + PM_TOP, 6, P, 16), { tone: "mid" }));
  return out.join("");
}
export function dynodeQuad(d) { const { s, side } = d; return [[side * 0.8, s + 1.2], [side * 6.4, s - 0.7], [side * 6.4, s - 1.4], [side * 0.8, s + 0.5]]; }
function pmtCutParts(p, i) {
  const F = pmFrame(p.x);
  const GL = cutLathe([{ section: GLASS_SEC, cls: "glass", cut: "cut-glass", edge: "mid" }], F, P, { steps: 24 });
  const MU = cutLathe([{ section: MU_SEC, cut: "cut-mu", edge: "mid" }], F, P, { steps: 24 });
  const BS = cutLathe([{ section: BASE_SEC, cut: "cut-al", edge: "mid" }], F, P, { steps: 20 });
  const inner = [];
  // photocathode on the inside of the face
  const pc = [[-16, 1.3], [16, 1.3], [16, 2.0], [-16, 2.0]].map(([u, s]) => inPlaneOf(F, u, s));
  inner.push(`<path class="pc" data-pmt="${i}" d="${poly(pc)}"/>`);
  // focusing electrode and dynodes
  const foc = [[-10.6, 27], [-7.4, 36], [-6.6, 36], [-9.8, 27]].map(([u, s]) => inPlaneOf(F, u, s));
  const foc2 = [[10.6, 27], [7.4, 36], [6.6, 36], [9.8, 27]].map(([u, s]) => inPlaneOf(F, u, s));
  inner.push(`<path class="dyn" d="${poly(foc)}${poly(foc2)}"/>`);
  for (const d of DYN) { const q = dynodeQuad(d).map(([u, s]) => inPlaneOf(F, u, s)); inner.push(`<path class="dyn" d="${poly(q)}"/><path class="iso-line" data-tone="hi" d="${poly(q)}"/>`); }
  const an = [[-2.2, 63.9], [2.2, 63.9], [2.2, 64.8], [-2.2, 64.8]].map(([u, s]) => inPlaneOf(F, u, s));
  inner.push(`<path class="dyn" d="${poly(an)}"/>`);
  return { GL, MU, BS, inner: inner.join(""), amp: Sd(box(p.x - 6, p.x + 6, -6, -2, Z.pm0 + PM_TOP, Z.pm0 + PM_TOP + 5, 1), { tone: "lo", className: "ic" }) };
}

/* ---------- electronics ---------- */
export const BOARD = { x0: -240, x1: 240, y: -HY + WALL + 4, z0: 175, z1: 252 };
function board() {
  const out = [];
  out.push(Sd(box(BOARD.x0, BOARD.x1, BOARD.y, BOARD.y + 3, BOARD.z0, BOARD.z1, 2), { tone: "mid" }).replace(/class="iso-solid/, 'class="iso-solid pcbg'));
  const chips = [];
  for (const [x, z, w, h] of [[-200, 200, 40, 26], [-130, 205, 60, 34], [-40, 200, 34, 22], [20, 208, 70, 30], [120, 200, 44, 28], [190, 210, 30, 20]]) chips.push(box(x, x + w, BOARD.y + 3, BOARD.y + 7, z, z + h, 1));
  for (const c of chips) out.push(Sd(c, { tone: "lo", className: "ic" }));
  out.push(D(Array.from({ length: 24 }, (_, i) => at([BOARD.x0 + 20 + i * 19, BOARD.y + 3.2, BOARD.z0 + 8])), { size: 0.5, tone: "mid" }));
  return out.join("");
}
// ribbon cables from each cut-row preamp up and back to the board (data for pulses)
export const WIRE = (x) => [[x, -4, Z.pm0 + PM_TOP + 5], [x, -4, 236], [x * 0.55, BOARD.y + 6, 236]];
function wires() {
  const d = CUT_ROW.map((p) => k.pathOf(WIRE(p.x).map(at))).join("");
  return L(d, { tone: "lo" });
}
function cableOut() {
  const pts = G.fillet([[60, BOARD.y + 2, 252], [60, BOARD.y + 2, 300], [60, -HY - 30, 330], [40, ARM.y + 40, 360]], 18, 8, { P, tube: 6 });
  return tubePieces(pts, 6, P, { maxLength: 24 }).sort((a, b) => depth(a.mid) - depth(b.mid)).map((pc) => tubeSvg(pc, { tone: "lo" })).join("");
}

/* ---------- phantom ---------- */
function support() {
  const out = [Sd(box(SUPPORT.x, SUPPORT.x + SUPPORT.w, SUPPORT.y, 0, SUPPORT.z0, SUPPORT.z1, 3, 1), { tone: "lo" })];
  out.push(L(k.planOutline(k.insetPlan({ x: SUPPORT.x, y: SUPPORT.y, w: SUPPORT.w, d: -SUPPORT.y, r: 1 }, 8), SUPPORT.z1, P), { tone: "faint" }));
  return out.join("");
}
export const LOBE_PROFILE = [[0, 0], [3, 5.5, 1], [10, 8.6, 1], [20, 9.4, 1], [30, 8.4, 1], [38, 5, 1], [42, 0]];
export const lobeFrame = (l) => G.frameOf([l.x, l.y0, l.z], [0, -1, 0], [1, 0, 0], [0, 0, 1]);
function phantom() {
  const out = [];
  out.push(`<g class="glassy acrylic">${Sd(box(PH.x, PH.x + PH.w, PH.y, 0, PH.z0, PH.z1, 2, 1), { tone: "mid" })}</g>`);
  const isF = G.frameOf([-14, -26, LOBES[0].z - 5], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const solids = [Sd(G.disc(0, 28, 4.5, isF, P), { tone: "hi" }), ...LOBES.map((l) => Sd(G.solidOf(LOBE_PROFILE, lobeFrame(l), P), { tone: "hi" }))];
  out.push(`<g class="lobe-g">${solids.join("")}</g>`);
  out.push(`<path class="cs cut-acr" d="${face(PH.x, PH.x + PH.w, PH.z0, PH.z1)}"/><path class="iso-line" data-tone="lo" d="${face(PH.x, PH.x + PH.w, PH.z0, PH.z1)}"/>`);
  return out.join("");
}

export function build() {
  const rows = [...new Set(PMTS.filter((p) => p.y < -1).map((p) => p.y))].sort((a, b) => a - b);
  const back = [];
  for (const y of rows) for (const p of PMTS.filter((q) => q.y === y).sort((a, b) => depth([a.x, a.y, 0]) - depth([b.x, b.y, 0]))) back.push(pmtWhole(p));
  const cut = CUT_ROW.map((p, i) => pmtCutParts(p, i));
  const body = [
    part("support", support()),
    part("phantom", phantom()),
    `<g class="fx fx-src"></g>`,
    part("mount", arm()),
    part("cable", cableOut()),
    part("housing", housingBack()),
    part("electronics", board()),
    part("collimator", collimator()),
    part("window", windowAl()),
    part("crystal", crystal()),
    part("window", reflector()),
    part("light-guide", lightGuide()),
    part("pmt-array", back.join("")),
    part("mu-metal", cut.map((c) => c.MU.body).join("")),
    part("pmt", cut.map((c) => c.GL.body).join("")),
    part("pmt", cut.map((c) => c.inner).join("")),
    part("preamps", cut.map((c) => c.BS.body + c.amp).join("")),
    part("pmt", cut.map((c) => c.GL.sect).join("")),
    part("mu-metal", cut.map((c) => c.MU.sect).join("")),
    part("preamps", cut.map((c) => c.BS.sect).join("") + wires()),
    `<g class="fx fx-gamma"></g><g class="fx fx-in"></g><g class="fx fx-wire"></g>`,
    part("shielding", housingSect()),
    part("housing", housingFront()),
  ];
  return k.figureSvg({
    width: WIDTH, height: HEIGHT,
    label: "One gamma camera detector head in half section, face down over a two-lobe thyroid phantom. From the bottom up: lead parallel-hole collimator, aluminium window, sodium iodide crystal, glass light guide, a hexagonal array of photomultiplier tubes in mu-metal shields with preamplifiers, the position and energy electronics, and the lead-lined housing on its gantry arm.",
    body: [`<defs>${hexPattern()}</defs>`, `<g class="cam">`, ...body, `</g>`],
  });
}

export function extras() {
  const O = at([0, 0, 0]);
  const vec = (p) => { const q = at(p); return [q[0] - O[0], q[1] - O[1]]; };
  const anchors = {
    collimator: [-200, 0, Z.col0], window: [250, 0, Z.win0], crystal: [-120, 0, Z.x0], "light-guide": [150, 0, Z.lg1],
    "pmt-array": [-180, -125, Z.pm0 + 64], pmt: [0, 0, Z.pm0 + 50], "mu-metal": [CUT_ROW[0].x - 19, 0, Z.pm0 + 34], preamps: [CUT_ROW[CUT_ROW.length - 3].x, 0, Z.pm0 + PM_TOP],
    electronics: [-120, BOARD.y, BOARD.z1], shielding: [-HX, 0, 200], housing: [200, -HY / 2, Z.top1], mount: [0, ARM.y, ARM.z1], cable: [50, -HY - 30, 330],
    phantom: [0, 0, PH.z1], support: [-140, 0, SUPPORT.z0],
  };
  const F0 = pmFrame(0);
  return {
    O, ex: vec([1, 0, 0]), ey: vec([0, 1, 0]), ez: vec([0, 0, 1]),
    anchorPx: Object.fromEntries(Object.entries(anchors).map(([key, p]) => [key, at(p)])),
    Z, HOLES, HOLE, SEPTUM, PITCH, XT, R_PMT, PMTS, CUT_ROW, LOBES, PH, BOARD,
    WIRES: CUT_ROW.map((p) => G.resample(WIRE(p.x), 6).map(at).map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)])),
    PF: { o: F0.o, a: F0.a, u: F0.u, v: F0.v },
    DYN: DYN.map((d) => ({ ...d, face: [d.side * 3.2, d.s + 0.8] })), PM_TOP,
  };
}

export function models() {
  const Fr = (F) => ({ o: F.o, a: F.a, u: F.u, v: F.v });
  const HALF = [0, Math.PI];
  const rev = (F, sec, t, phi = null) => ({ k: "rev", F, sec, t, phi });
  const bx = (x0, y0, z0, x1, y1, z1, t) => ({ k: "box", a: [x0, y0, z0], b: [x1, y1, z1], t });
  const M = {};
  M.collimator = [{ k: "honey", t: "lead", x0: -COL.x + 10, x1: COL.x - 10, y0: -COL.y + 10, y1: 0, z0: Z.col0, z1: Z.col1, pitch: PITCH, cx0: HOLES[0] },
    bx(-COL.x - 8, -COL.y - 8, Z.col0, -COL.x + 10, 0, Z.col1, "lead"), bx(COL.x - 10, -COL.y - 8, Z.col0, COL.x + 8, 0, Z.col1, "lead"), bx(-COL.x + 10, -COL.y - 8, Z.col0, COL.x - 10, -COL.y + 10, Z.col1, "lead")];
  M.window = [bx(-XT.x - 4, -XT.y - 4, Z.win0, XT.x + 4, 0, Z.win1, "alu"), bx(-XT.x - 4, -XT.y - 4, Z.x0, -XT.x, 0, Z.lg1, "hi"), bx(XT.x, -XT.y - 4, Z.x0, XT.x + 4, 0, Z.lg1, "hi")];
  M.crystal = [bx(-XT.x, -XT.y, Z.x0, XT.x, 0, Z.x1, "hi")];
  M["light-guide"] = [bx(-XT.x, -XT.y, Z.lg0, XT.x, 0, Z.lg1, "glass")];
  const cyl = (x, y, z0, z1, r, t, phi = null) => rev({ o: [x, y, z0], a: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, [[0, 0], [0, r], [z1 - z0, r], [z1 - z0, 0]], t, phi);
  M["pmt-array"] = PMTS.filter((p) => p.y < -1).flatMap((p) => [cyl(p.x, p.y, Z.pm0 + 1.8, Z.pm0 + 63, 19.2, "mid"), cyl(p.x, p.y, Z.pm0 + 63, Z.pm0 + PM_TOP, 13.3, "lo")]);
  const F0 = Fr(pmFrame(0));
  const quadIn = (pts, t, F = F0) => ({ k: "quad", t, pts: pts.map(([u, s]) => inPlaneOf(F, u, s)) });
  M.pmt = [rev(F0, GLASS_SEC.map(([s, r]) => [s, r]), "glass", null), quadIn([[-16, 1.3], [16, 1.3], [16, 2.0], [-16, 2.0]], "copper"), ...DYN.map((d) => quadIn(dynodeQuad(d), "hi"))];
  M["mu-metal"] = CUT_ROW.map((p) => rev(Fr(pmFrame(p.x)), MU_SEC, "mid", HALF));
  M.preamps = CUT_ROW.flatMap((p) => [rev(Fr(pmFrame(p.x)), BASE_SEC, "lo", HALF), bx(p.x - 6, -6, Z.pm0 + PM_TOP, p.x + 6, -2, Z.pm0 + PM_TOP + 5, "lo")]);
  M.electronics = [bx(BOARD.x0, BOARD.y, BOARD.z0, BOARD.x1, BOARD.y + 3, BOARD.z1, "mid"), bx(-130, BOARD.y + 3, 205, -70, BOARD.y + 7, 239, "lo"), bx(20, BOARD.y + 3, 208, 90, BOARD.y + 7, 238, "lo")];
  M.shielding = [bx(-HX + STEEL, -HY + STEEL, Z.col1, -HX + WALL, 0, Z.top0, "lead"), bx(HX - WALL, -HY + STEEL, Z.col1, HX - STEEL, 0, Z.top0, "lead"), bx(-HX + WALL, -HY + STEEL, Z.top0, HX - WALL, 0, Z.top1 - STEEL, "lead"), bx(-HX + WALL, -HY + STEEL, Z.col1, HX - WALL, -HY + WALL, Z.top0, "lead")];
  M.housing = [bx(-HX, -HY, Z.col1, HX, -HY + STEEL, Z.top1, "mid"), bx(-HX, -HY, Z.col1, -HX + STEEL, 0, Z.top1, "mid"), bx(HX - STEEL, -HY, Z.col1, HX, 0, Z.top1, "mid"), bx(-HX, -HY, Z.top1 - STEEL, HX, 0, Z.top1, "glass")];
  M.mount = [bx(ARM.x, ARM.y, ARM.z0, ARM.x + ARM.w, ARM.y + ARM.d, ARM.z1, "lo"), bx(-150, -HY - 12, 90, 150, -HY, 250, "mid")];
  M.cable = [{ k: "tube", r: 6, t: "lo", pts: G.fillet([[60, BOARD.y + 2, 252], [60, BOARD.y + 2, 300], [60, -HY - 30, 330], [40, ARM.y + 40, 360]], 18, 8, { P, tube: 6 }) }];
  M.phantom = [bx(PH.x, PH.y, PH.z0, PH.x + PH.w, 0, PH.z1, "glass"), ...LOBES.map((l) => ({ k: "rev", F: (({ o, a, u, v }) => ({ o, a, u, v }))(lobeFrame(l)), sec: LOBE_PROFILE.map(([s2, r]) => [s2, r]), t: "heat", phi: null }))];
  M.support = [bx(SUPPORT.x, SUPPORT.y, SUPPORT.z0, SUPPORT.x + SUPPORT.w, 0, SUPPORT.z1, "lo")];
  const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === "number" ? Math.round(v * 1000) / 1000 : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, round(b)])) : v);
  return round(M);
}
