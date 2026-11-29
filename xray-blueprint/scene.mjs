// Blueprint-style side-view section of the rotating-anode X-ray tube. Same world dimensions as
// ../xray-tube/geometry.mjs and the same projection as ../xray-flat/scene.mjs, drawn in drafting
// conventions: white ink on blueprint paper, hatched sections by material, centre lines, a
// dimensioned target angle, a detail view of the anode face and a title block.
import { ZA, ANODE_S, ANODE_R, ANGLE, TRACK_R, FX, FZ, CUP, COLL, APERTURE, DET_Z, FIELD, PLATE, COLUMN, COLUMN_TOP, STEPS, WEDGE } from "../xray-tube/geometry.mjs";

export const W = 640, H = 470, K = 1.62, OX = 320, OY = 422;
export const sx = (x) => OX + x * K, sz = (z) => OY - z * K;
const f = (n) => (Math.round(n * 10) / 10).toString();
const P = (x, z) => `${f(sx(x))} ${f(sz(z))}`;
const rr = (x0, z0, x1, z1, r) => { const a = sx(x0), b = sz(z1), w = (x1 - x0) * K, h = (z1 - z0) * K, rad = Math.min(r * K, w / 2, h / 2); return `M${f(a + rad)} ${f(b)}H${f(a + w - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a + w)} ${f(b + rad)}V${f(b + h - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a + w - rad)} ${f(b + h)}H${f(a + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a)} ${f(b + h - rad)}V${f(b + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a + rad)} ${f(b)}Z`; };
const part = (id, html) => `<g class="part" data-part="${id}">${html}</g>`;
const KIND = {
  solid: 'fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1.1"',
  al: 'fill="url(#h-al)" stroke="var(--ink-line)" stroke-width="1.1"',
  pb: 'fill="url(#h-pb)" stroke="var(--ink-line)" stroke-width="1"',
  cu: 'fill="url(#h-cu)" stroke="var(--ink-line)" stroke-width="1"',
  glass: 'fill="url(#h-glass)" stroke="var(--ink-line)" stroke-width=".8"',
  void: 'fill="var(--paper-deep)" stroke="var(--ink-line)" stroke-width=".9"',
  line: 'fill="none" stroke="var(--ink-line)" stroke-width="1"',
  thin: 'fill="none" stroke="var(--ink-line)" stroke-width=".55" opacity=".85"',
  centre: 'fill="none" stroke="var(--ink-line)" stroke-width=".6" stroke-dasharray="14 3 2 3" opacity=".8"',
  hidden: 'fill="none" stroke="var(--ink-line)" stroke-width=".7" stroke-dasharray="4 3" opacity=".75"',
};
const sh = (d, kind = "solid", extra = "") => `<path d="${d}" ${KIND[kind]}${extra}/>`;

function capsule(xs, xe, r, zc = ZA) {
  const k = 0.56;
  return `M${P(-xs, zc + r)}L${P(xs, zc + r)}C${P(xs + (xe - xs) * k, zc + r)} ${P(xe, zc + r * k)} ${P(xe, zc)}C${P(xe, zc - r * k)} ${P(xs + (xe - xs) * k, zc - r)} ${P(xs, zc - r)}L${P(-xs, zc - r)}C${P(-xs - (xe - xs) * k, zc - r)} ${P(-xe, zc - r * k)} ${P(-xe, zc)}C${P(-xe, zc + r * k)} ${P(-xs - (xe - xs) * k, zc + r)} ${P(-xs, zc + r)}Z`;
}
const profile = (pts, zc = ZA) => "M" + [...pts.map(([s, r]) => P(s, zc + r)), ...pts.slice().reverse().map(([s, r]) => P(s, zc - r))].join("L") + "Z";
const GLASS_OUT = [[-104, 8], [-104, 12.5], [-66, 12.5], [-56, 24], [-44, 33], [-30, 37.5], [-12, 38.5], [36, 38.5], [46, 34], [54, 22], [60, 17.5], [100, 17.5], [104, 13], [106, 8]];
const GLASS_IN = [[-102.5, 8], [-102.5, 11], [-64.6, 11], [-54.6, 23], [-43, 31.8], [-29.6, 36], [-12, 37], [35.6, 37], [44.6, 32.8], [52.6, 21], [61.2, 16], [98.8, 16], [102.6, 12], [104.5, 8]];
const coneS = (r) => ANODE_S + (r - 8) * Math.tan(ANGLE);

const hatch = (id, angle, gap, width, opacity, cross = false) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${gap}" height="${gap}" patternTransform="rotate(${angle})"><rect width="${gap}" height="${gap}" fill="var(--paper)"/><line x1="0" y1="0" x2="0" y2="${gap}" stroke="var(--ink-line)" stroke-width="${width}" opacity="${opacity}"/>${cross ? `<line x1="0" y1="0" x2="${gap}" y2="0" stroke="var(--ink-line)" stroke-width="${width}" opacity="${opacity}"/>` : ""}</pattern>`;
const DEFS = `<defs>
${hatch("h-al", 45, 4.2, .6, .7)}
${hatch("h-pb", 45, 2.2, .55, .75, true)}
${hatch("h-cu", -45, 3.2, .7, .75)}
<pattern id="h-glass" patternUnits="userSpaceOnUse" width="5" height="5"><rect width="5" height="5" fill="var(--paper)"/><circle cx="1.2" cy="1.2" r=".45" fill="var(--ink-line)" opacity=".55"/><circle cx="3.7" cy="3.7" r=".45" fill="var(--ink-line)" opacity=".35"/></pattern>
<pattern id="grid-minor" patternUnits="userSpaceOnUse" width="8.1" height="8.1"><path d="M8.1 0H0V8.1" fill="none" stroke="var(--ink-line)" stroke-width=".3" opacity=".12"/></pattern>
<pattern id="grid-major" patternUnits="userSpaceOnUse" width="40.5" height="40.5"><rect width="40.5" height="40.5" fill="url(#grid-minor)"/><path d="M40.5 0H0V40.5" fill="none" stroke="var(--ink-line)" stroke-width=".5" opacity=".18"/></pattern>
<radialGradient id="bp-hot"><stop offset="0" stop-color="#fff6d8"/><stop offset=".35" stop-color="#ffcc4d" stop-opacity=".85"/><stop offset="1" stop-color="#ffcc4d" stop-opacity="0"/></radialGradient>
<marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1.5L10 5L0 8.5Z" fill="var(--ink-line)"/></marker>
</defs>`;

function sheet() {
  return `<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="url(#grid-major)"/>`;
}
function frame() {
  return `<g class="sheet" aria-hidden="true"><rect x="5" y="5" width="${W - 10}" height="${H - 10}" fill="none" stroke="var(--ink-line)" stroke-width="1.2" opacity=".7"/><rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="none" stroke="var(--ink-line)" stroke-width=".4" opacity=".5"/>
<g class="title-block"><rect x="14" y="14" width="132" height="58" fill="var(--paper)" stroke="var(--ink-line)" stroke-width=".8"/><path d="M14 30H146M14 44H146M14 58H146M80 44V72" stroke="var(--ink-line)" stroke-width=".5" opacity=".7"/>
<text x="19" y="25.5" class="tb-big">X-RAY TUBE ASSY</text><text x="19" y="40" class="tb">ROTATING ANODE · HALF SECTION</text><text x="19" y="54.5" class="tb">DRG XT-01</text><text x="84" y="54.5" class="tb">REV B</text><text x="19" y="68" class="tb">SCALE: N.T.S.</text><text x="84" y="68" class="tb">SHEET 1/1</text></g></g>`;
}

function base() {
  return sh(rr(PLATE.x, -12, PLATE.x + PLATE.w, 0, 3)) + sh(`M${P(PLATE.x + 4, -2.5)}L${P(PLATE.x + PLATE.w - 4, -2.5)}`, "thin") +
    [PLATE.x + 22, PLATE.x + PLATE.w - 22].map((x) => sh(rr(x - 8, -18, x + 8, -12, 1.5))).join("");
}
function stand() {
  return sh(rr(COLUMN.x - 8, 0, COLUMN.x + COLUMN.w + 8, 6, 1)) + sh(rr(COLUMN.x, 6, COLUMN.x + COLUMN.w, COLUMN_TOP, 1.5)) +
    sh(`M${P(0, 2)}L${P(0, COLUMN_TOP + 8)}`, "centre") + sh(rr(COLUMN.x - 1.5, COLUMN_TOP, COLUMN.x + COLUMN.w + 1.5, COLUMN_TOP + 4, 1)) +
    sh(rr(-15, ZA - 22, 15, ZA + 22, 2)) + `<circle cx="${f(sx(19))}" cy="${f(sz(ZA + 12))}" r="${f(3.2 * K)}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1"/>`;
}
function cables() {
  const route = (s) => `M${P(s * 96, 216)}L${P(s * 96, 221)}Q${P(s * 96, 228)} ${P(s * 88, 228)}L${P(s * 12, 228)}`;
  return [1, -1].map((s) => part(s < 0 ? "cathode-cable" : "anode-cable", `<path d="${route(s)}" fill="none" stroke="var(--ink-line)" stroke-width="${f(6.4 * K)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${route(s)}" fill="none" stroke="var(--paper)" stroke-width="${f(6.4 * K - 2.2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${route(s)}" ${KIND.centre}/>`)).join("") + part("cathode-cable", sh(rr(-14, 220, 14, 232, 2)));
}
function receptacle(x, id) {
  return part(id, sh(rr(x - 7.5, ZA + 4, x + 7.5, 204, 2)) + sh(rr(x - 11, 204, x + 11, 208, 1)) + sh(rr(x - 6.5, 208, x + 6.5, 214, 1.5)) + sh(rr(x - 4.4, 214, x + 4.4, 216, 1)) + sh(`M${P(x, ZA)}L${P(x, 220)}`, "centre"));
}
function housingBack() {
  return sh(capsule(118, 129, 46), "al") + sh(capsule(117, 126.6, 44), "pb") + sh(capsule(116, 125, 42.4), "void") +
    `<text x="${f(sx(-112))}" y="${f(sz(ZA - 36))}" class="dn">OIL</text>`;
}
function housingFront() {
  return sh(rr(-10, ZA + 46, 10, ZA + 50, 1), "al") + `<path d="M${P(FX - 12, ZA - 46.6)}L${P(FX + 12, ZA - 46.6)}L${P(FX + 12, ZA - 41.8)}L${P(FX - 12, ZA - 41.8)}Z" fill="var(--paper-deep)" stroke="none"/>` +
    sh(rr(FX - 20, ZA - 51, FX - 12, ZA - 44, 1), "al") + sh(rr(FX + 12, ZA - 51, FX + 20, ZA - 44, 1), "al");
}
const windowPart = () => sh(rr(FX - 12, ZA - 46.5, FX + 12, ZA - 45.3, 0.3), "glass");
const filterPart = () => sh(rr(FX - 16, ZA - 52.6, FX + 16, ZA - 51, 0.3), "al");
function stator() {
  let out = "";
  for (const s of [1, -1]) {
    const z0 = s > 0 ? ZA + 19.5 : ZA - 31, z1 = s > 0 ? ZA + 31 : ZA - 19.5;
    out += sh(rr(52, z0, 92, z1, 1), "cu");
    for (let x = 54.5; x < 90; x += 3.4) out += `<circle class="coil" cx="${f(sx(x + 1.2))}" cy="${f(sz((z0 + z1) / 2))}" r="${f(1.3 * K)}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width=".6"/>`;
  }
  return out;
}
const glass = () => sh(profile(GLASS_OUT), "glass") + sh(profile(GLASS_IN), "void") + `<text x="${f(sx(-36))}" y="${f(sz(ZA + 26))}" class="dn">VACUUM</text>`;
function rotor() {
  return sh(rr(96, ZA - 4.5, 108, ZA + 4.5, 1)) + sh(rr(102, ZA - 7, 106, ZA + 7, 1)) + sh(rr(44, ZA - 12.5, 96, ZA + 12.5, 3)) + `<g class="rotor-stripes"></g>`;
}
const stem = () => sh(rr(30, ZA - 3.6, 44, ZA + 3.6, 1)) + sh(rr(40, ZA - 6, 44.5, ZA + 6, 1));
function anode() {
  const front = [[ANODE_S - 4, 4], [ANODE_S - 4, 7], [ANODE_S, 8], [coneS(ANODE_R), ANODE_R], [22, ANODE_R], [22, 4]];
  let out = sh(profile([[22, 22], [24, 24.5], [29, 24.5], [31, 22]]), "pb") + sh(profile(front));
  out += `<path class="track-hot" d="M${P(coneS(TRACK_R - 1.6), ZA - TRACK_R + 1.6)}L${P(coneS(TRACK_R + 1.6), ZA - TRACK_R - 1.6)}M${P(coneS(TRACK_R - 1.6), ZA + TRACK_R - 1.6)}L${P(coneS(TRACK_R + 1.6), ZA + TRACK_R + 1.6)}" stroke="#ffcc4d" stroke-width="3" stroke-linecap="round"/>`;
  out += sh(rr(ANODE_S - 7, ZA - 5, ANODE_S - 3.8, ZA + 5, 1)) + sh(rr(ANODE_S - 8.5, ZA - 2.6, ANODE_S - 7, ZA + 2.6, 0.5));
  return out;
}
function cathode() {
  let out = sh(rr(-104, ZA - 9, -100, ZA + 9, 1)) + sh(rr(-100, ZA - 4, -60, ZA + 4, 1.5)) + sh(rr(-62, ZA - 6, -56, ZA + 6, 1.5));
  const ax = -58, az = ZA, bx = CUP.s0 - 4, bz = FZ, len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI;
  out += `<rect x="${f(sx(ax))}" y="${f(sz(az) - 2.8 * K)}" width="${f(len * K)}" height="${f(5.6 * K)}" rx="${f(2.8 * K)}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1.1" transform="rotate(${f(ang)} ${f(sx(ax))} ${f(sz(az))})"/>`;
  out += sh(rr(-14, FZ - 5, CUP.s0, FZ + 5, 1));
  out += sh(`M${P(CUP.s0, FZ + CUP.r)}L${P(CUP.s1, FZ + CUP.r)}L${P(CUP.s1, FZ + 5.6)}L${P(CUP.s1 - 3.2, FZ + 5.6)}L${P(CUP.s1 - 3.2, FZ - 5.6)}L${P(CUP.s1, FZ - 5.6)}L${P(CUP.s1, FZ - CUP.r)}L${P(CUP.s0, FZ - CUP.r)}Z`, "al");
  return out;
}
function filaments() {
  let d = ""; for (let i = 0; i <= 16; i++) { const z = FZ - 3 + (6 * i) / 16; d += (i ? "L" : "M") + P(CUP.s1 - 1.6 + (i % 2 ? 0.9 : -0.9), z); }
  return `<path class="fil" data-fil="large" d="${d}" fill="none" stroke="var(--ink-line)" stroke-width="1.1" stroke-linejoin="round"/>`;
}
function collimator() {
  const { x0, x1, z0, z1 } = COLL;
  let out = sh(rr(x0, z0, x1, z1, 2), "al") + sh(rr(x0 + 3, z0 + 3, x1 - 3, z1 - 3, 1), "void");
  const up = 88, lo = 58, upGap = 12 * (FZ - up) / (FZ - z0), loGap = APERTURE * (FZ - lo) / (FZ - z0);
  for (const [z, g, h] of [[up, upGap, 4], [lo, loGap, 5]]) out += sh(rr(x0 + 3, z, FX - g, z + h, 0.5), "pb") + sh(rr(FX + g, z, x1 - 3, z + h, 0.5), "pb");
  out += sh(`M${P(FX - 13, 66)}L${P(FX + 13, 92)}`, "line");
  out += `<circle class="lamp" cx="${f(sx(x1 - 10))}" cy="${f(sz(79))}" r="${f(3.6 * K)}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1"/>`;
  for (const z of [64, 88]) out += `<circle cx="${f(sx(x0 - 3))}" cy="${f(sz(z))}" r="${f(5.5 * K)}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1"/><circle cx="${f(sx(x0 - 3))}" cy="${f(sz(z))}" r="${f(2 * K)}" fill="none" stroke="var(--ink-line)" stroke-width=".6"/>`;
  return out;
}
function detector() {
  return sh(rr(FX - 58, 0, FX + 58, DET_Z, 1.5)) + sh(`M${P(FX - 55, DET_Z - 2)}L${P(FX + 55, DET_Z - 2)}`, "thin") +
    `<rect class="det-glow" x="${f(sx(FX - FIELD))}" y="${f(sz(DET_Z) - 2.5)}" width="${f(2 * FIELD * K)}" height="4" fill="#ffcc4d"/>`;
}
const wedge = () => STEPS.map((h, i) => sh(rr(WEDGE.x0 + i * WEDGE.w, DET_Z, WEDGE.x0 + (i + 1) * WEDGE.w, DET_Z + h, 0.2), "al")).join("");
function consolePart() {
  const x0 = -150, x1 = -80;
  let out = sh(rr(x0, 0, x1, 22, 2));
  [["kV", x0 + 6], ["mA", x0 + 28], ["ms", x0 + 50]].forEach(([n, x]) => {
    out += sh(rr(x, 12, x + 15, 19, 1), "void");
    out += `<text data-disp="${n}" x="${f(sx(x + 7.5))}" y="${f(sz(13.6))}" text-anchor="middle" font-size="7.5" font-family="var(--font-mono)" fill="var(--ink-line)">080</text>`;
  });
  out += `<circle cx="${f(sx(x0 + 14))}" cy="${f(sz(7.5))}" r="${f(3 * K)}" fill="var(--paper)" stroke="var(--ink-line)"/><circle cx="${f(sx(x0 + 32))}" cy="${f(sz(7.5))}" r="${f(3 * K)}" fill="var(--paper)" stroke="var(--ink-line)"/>`;
  out += `<circle class="expose" cx="${f(sx(x1 - 10))}" cy="${f(sz(8))}" r="${f(4 * K)}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1.2"/>`;
  return out;
}

function annotations() {
  let out = sh(`M${P(-140, ZA)}L${P(140, ZA)}`, "centre") + `<text x="${f(sx(132))}" y="${f(sz(ZA) - 4)}" class="dn">℄ TUBE AXIS</text>`;
  const sp = [coneS(TRACK_R), ZA - TRACK_R];
  out += sh(`M${P(sp[0], sp[1])}L${P(sp[0], DET_Z + 2)}`, "centre") + `<text x="${f(sx(sp[0]) + 4)}" y="${f(sz(DET_Z + 26))}" class="dn">CR</text>`;
  const a0 = [coneS(ANODE_R), ZA - ANODE_R], a1 = [ANODE_S, ZA - 8];
  const ext = [a0[0] - (a1[0] - a0[0]) * 0.0, a0[1]];
  const vert = [a0[0], a0[1] + 16];
  out += sh(`M${P(a0[0], a0[1])}L${P(vert[0], vert[1])}`, "thin");
  const r = 13, angS = Math.PI / 2, angE = Math.PI / 2 + ANGLE;
  const pA = [a0[0] + Math.cos(angS) * r, a0[1] + Math.sin(angS) * r], pB = [a0[0] - Math.sin(ANGLE) * r, a0[1] + Math.cos(ANGLE) * r];
  void ext; void angE;
  out += `<path d="M${P(pB[0], pB[1])}A${f(r * K)} ${f(r * K)} 0 0 1 ${P(pA[0], pA[1])}" fill="none" stroke="var(--ink-line)" stroke-width=".7" marker-start="url(#arw)" marker-end="url(#arw)"/>`;
  out += `<text x="${f(sx(a0[0]) + 9)}" y="${f(sz(a0[1]) + 20)}" class="dim">12°</text>`;
  out += `<text x="${f(sx(-2))}" y="${f(sz(FZ - 15))}" class="dn">e⁻ →</text>`;
  return out;
}

export const INSET = { x: W - 86, y: 104, r: 62 };
function inset() {
  const { x, y, r } = INSET;
  return `<g class="inset" aria-hidden="true">
<line class="inset-link" x1="${x}" y1="${y}" x2="${x}" y2="${y}" stroke="var(--ink-line)" stroke-width=".8" stroke-dasharray="14 3 2 3"/>
<circle cx="${x}" cy="${y}" r="${r + 8}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1.2"/>
<circle cx="${x}" cy="${y}" r="${r + 4}" fill="none" stroke="var(--ink-line)" stroke-width=".4"/>
<circle cx="${x}" cy="${y}" r="${r - 4}" fill="url(#h-pb)" stroke="var(--ink-line)" stroke-width=".8"/>
<circle cx="${x}" cy="${y}" r="${r - 8}" fill="var(--paper)" stroke="var(--ink-line)" stroke-width="1"/>
<circle cx="${x}" cy="${y}" r="${r - 19}" fill="none" stroke="var(--ink-line)" stroke-width=".5" stroke-dasharray="3 2"/>
<path d="M${x - r - 2} ${y}H${x + r + 2}M${x} ${y - r - 2}V${y + r + 2}" stroke="var(--ink-line)" stroke-width=".5" stroke-dasharray="10 2 2 2" opacity=".7"/>
<g class="inset-trail"></g>
<g class="inset-slots"></g>
<circle cx="${x}" cy="${y}" r="10" fill="var(--paper)" stroke="var(--ink-line)"/><circle cx="${x}" cy="${y}" r="4" fill="none" stroke="var(--ink-line)" stroke-width=".7"/>
<circle class="inset-spot" cx="${x}" cy="${y + r - 19}" r="11" fill="url(#bp-hot)"/>
<g class="inset-sparks"></g>
<rect x="${x - 58}" y="${y - r - 27}" width="116" height="16" fill="var(--paper)"/><text x="${x}" y="${y - r - 15}" text-anchor="middle" class="inset-label">DETAIL A · ANODE FACE</text>
<rect x="${x - 52}" y="${y + r + 11}" width="104" height="15" fill="var(--paper)"/><text x="${x}" y="${y + r + 22}" text-anchor="middle" class="inset-sub">SPIN SHOWN SLOWED</text>
</g>`;
}

export function build() {
  const body = [
    base(),
    part("stand", stand()),
    part("detector", detector()),
    part("phantom", wedge()),
    `<g class="fx beam-out"><path d="M${P(FX - APERTURE, COLL.z0)}L${P(FX + APERTURE, COLL.z0)}L${P(FX + FIELD, DET_Z)}L${P(FX - FIELD, DET_Z)}Z" fill="#ffcc4d" fill-opacity=".1" stroke="#ffcc4d" stroke-width=".8" stroke-dasharray="5 3"/></g>`,
    part("console", consolePart()),
    cables(),
    part("collimator", collimator()),
    part("housing", housingBack()),
    `<g class="fx beam-in"><path d="M${P(FX, FZ)}L${P(FX + APERTURE * (FZ - COLL.z1) / (FZ - COLL.z0), COLL.z1)}L${P(FX + APERTURE, COLL.z0)}L${P(FX - APERTURE, COLL.z0)}L${P(FX - APERTURE * (FZ - COLL.z1) / (FZ - COLL.z0), COLL.z1)}Z" fill="#ffcc4d" fill-opacity=".14" stroke="#ffcc4d" stroke-width=".7" stroke-dasharray="5 3"/></g>`,
    receptacle(-96, "cathode-cable"),
    receptacle(96, "anode-cable"),
    part("stator", stator()),
    part("envelope", glass()),
    part("rotor", rotor()),
    part("stem", stem()),
    part("anode", anode()),
    part("cathode", cathode()),
    part("filament", filaments()),
    `<g class="annot" aria-hidden="true">${annotations()}</g>`,
    `<g class="fx glows"><circle class="fil-glow" cx="${f(sx(CUP.s1 - 1.6))}" cy="${f(sz(FZ))}" r="12" fill="url(#bp-hot)"/><circle class="spot-glow" cx="${f(sx(coneS(TRACK_R)))}" cy="${f(sz(ZA - TRACK_R))}" r="14" fill="url(#bp-hot)"/></g>`,
    `<g class="fx cloud"></g><g class="fx electrons"></g><g class="fx photons"></g>`,
    part("housing", housingFront()),
    part("window", windowPart()),
    part("filter", filterPart()),
    `<!--balloons-->`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Blueprint-style half-section drawing of a rotating-anode X-ray tube in its lead-lined oil-filled housing, with collimator, detector, step wedge, console and stand, numbered item balloons, a tube-axis centre line, the central ray, the 12 degree target angle and a detail view of the anode face.">${DEFS}${sheet()}<g class="cam">${body.join("")}</g>${frame()}${inset()}</svg>`;
}

export const ANODE_C = [(ANODE_S + 22) / 2, ZA];
export const SPOT = [coneS(TRACK_R), ZA - TRACK_R];
export const FIL = [CUP.s1 - 1.6, FZ];
