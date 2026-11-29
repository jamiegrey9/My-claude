// Flat-vector side-view cutaway of the rotating-anode X-ray tube. Same world dimensions (mm) as
// ../xray-tube/geometry.mjs, drawn as an orthographic side view: screen x = OX + x·K, y = OY − z·K.
import { ZA, ANODE_S, ANODE_R, ANGLE, TRACK_R, FX, FZ, CUP, COLL, APERTURE, DET_Z, FIELD, PLATE, COLUMN, COLUMN_TOP, STEPS, WEDGE } from "../xray-tube/geometry.mjs";

export const W = 640, H = 470, K = 1.62, OX = 320, OY = 422;
export const sx = (x) => OX + x * K, sz = (z) => OY - z * K;
const f = (n) => (Math.round(n * 10) / 10).toString();
const P = (x, z) => `${f(sx(x))} ${f(sz(z))}`;
const poly = (pts) => "M" + pts.map(([x, z]) => P(x, z)).join("L") + "Z";
const rr = (x0, z0, x1, z1, r) => { const a = sx(x0), b = sz(z1), w = (x1 - x0) * K, h = (z1 - z0) * K, rad = Math.min(r * K, w / 2, h / 2); return `M${f(a + rad)} ${f(b)}H${f(a + w - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a + w)} ${f(b + rad)}V${f(b + h - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a + w - rad)} ${f(b + h)}H${f(a + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a)} ${f(b + h - rad)}V${f(b + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(a + rad)} ${f(b)}Z`; };
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const part = (id, html) => `<g class="part" data-part="${id}">${html}</g>`;

// capsule: straight body to |x| = xs, then a rounded end reaching |x| = xe at half-height r
function capsule(xs, xe, r, zc = ZA) {
  const k = 0.56;
  return `M${P(-xs, zc + r)}L${P(xs, zc + r)}C${P(xs + (xe - xs) * k, zc + r)} ${P(xe, zc + r * k)} ${P(xe, zc)}C${P(xe, zc - r * k)} ${P(xs + (xe - xs) * k, zc - r)} ${P(xs, zc - r)}L${P(-xs, zc - r)}C${P(-xs - (xe - xs) * k, zc - r)} ${P(-xe, zc - r * k)} ${P(-xe, zc)}C${P(-xe, zc + r * k)} ${P(-xs - (xe - xs) * k, zc + r)} ${P(-xs, zc + r)}Z`;
}
const profile = (pts, zc = ZA) => "M" + [...pts.map(([s, r]) => P(s, zc + r)), ...pts.slice().reverse().map(([s, r]) => P(s, zc - r))].join("L") + "Z";

const GLASS_OUT = [[-104, 8], [-104, 12.5], [-66, 12.5], [-56, 24], [-44, 33], [-30, 37.5], [-12, 38.5], [36, 38.5], [46, 34], [54, 22], [60, 17.5], [100, 17.5], [104, 13], [106, 8]];
const GLASS_IN = [[-102.5, 8], [-102.5, 11], [-64.6, 11], [-54.6, 23], [-43, 31.8], [-29.6, 36], [-12, 37], [35.6, 37], [44.6, 32.8], [52.6, 21], [61.2, 16], [98.8, 16], [102.6, 12], [104.5, 8]];
const coneS = (r) => ANODE_S + (r - 8) * Math.tan(ANGLE);

const DEFS = `<defs>
<linearGradient id="fl-shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f86e0"/><stop offset=".45" stop-color="#3f62bd"/><stop offset="1" stop-color="#2a438c"/></linearGradient>
<linearGradient id="fl-oil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f6e"/><stop offset="1" stop-color="#3a2a5e"/></linearGradient>
<linearGradient id="fl-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7ff"/><stop offset=".5" stop-color="#c3cde6"/><stop offset="1" stop-color="#8592b8"/></linearGradient>
<linearGradient id="fl-copper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc27a"/><stop offset=".5" stop-color="#f28a3c"/><stop offset="1" stop-color="#b9561f"/></linearGradient>
<linearGradient id="fl-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#e8a531"/></linearGradient>
<linearGradient id="fl-teal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fe3bd"/><stop offset="1" stop-color="#1c9c86"/></linearGradient>
<linearGradient id="fl-column" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a63b8"/><stop offset="1" stop-color="#363d8a"/></linearGradient>
<linearGradient id="fl-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c58bff" stop-opacity=".75"/><stop offset="1" stop-color="#ff6fb5" stop-opacity=".25"/></linearGradient>
<radialGradient id="fl-hot"><stop offset="0" stop-color="#fff6d8"/><stop offset=".3" stop-color="#ffcf5a"/><stop offset=".65" stop-color="#ff8a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
<radialGradient id="fl-blue"><stop offset="0" stop-color="#e8fdff"/><stop offset=".35" stop-color="#5ef2ff" stop-opacity=".8"/><stop offset="1" stop-color="#5ef2ff" stop-opacity="0"/></radialGradient>
<radialGradient id="fl-disc" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#cfd8ee"/><stop offset="1" stop-color="#8592b8"/></radialGradient>
<radialGradient id="fl-glow-bg" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3a3f9a" stop-opacity=".55"/><stop offset="1" stop-color="#3a3f9a" stop-opacity="0"/></radialGradient>
</defs>`;

function backdrop() {
  let stars = "";
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H * 0.8)}" r="${f(0.5 + rnd() * 1.1)}" fill="#ffffff" opacity="${f(0.08 + rnd() * 0.3)}"/>`;
  return `<g class="backdrop">${stars}<circle cx="${f(W * 0.82)}" cy="${f(H * 0.18)}" r="70" fill="#4a4fb0" opacity=".12"/><circle cx="${f(W * 0.12)}" cy="${f(H * 0.3)}" r="44" fill="#ff6fb5" opacity=".06"/></g>`;
}

function base() {
  const out = [];
  out.push(`<ellipse cx="${f(sx(0))}" cy="${f(sz(-14))}" rx="${f(180 * K)}" ry="10" fill="#090b26" opacity=".5"/>`);
  out.push(path(rr(PLATE.x, -12, PLATE.x + PLATE.w, 0, 5), "#2b3278"));
  out.push(path(rr(PLATE.x, -2.2, PLATE.x + PLATE.w, 0, 1.5), "#4450ad"));
  for (const x of [PLATE.x + 22, PLATE.x + PLATE.w - 22]) out.push(path(rr(x - 8, -18, x + 8, -12, 2.5), "#1d2260"));
  return out.join("");
}

function stand() {
  const out = [];
  out.push(path(rr(COLUMN.x - 8, 0, COLUMN.x + COLUMN.w + 8, 6, 2), "#2a3076"));
  out.push(path(rr(COLUMN.x, 6, COLUMN.x + COLUMN.w, COLUMN_TOP, 2.5), "url(#fl-column)"));
  out.push(path(rr(COLUMN.x + 3, 10, COLUMN.x + 6, COLUMN_TOP - 6, 1.5), "#7480d6", ` opacity=".5"`));
  out.push(path(rr(COLUMN.x - 1.5, COLUMN_TOP, COLUMN.x + COLUMN.w + 1.5, COLUMN_TOP + 4, 1.5), "#4a54b0"));
  out.push(path(rr(-15, ZA - 22, 15, ZA + 22, 4), "#4752ad"));
  out.push(`<circle cx="${f(sx(19))}" cy="${f(sz(ZA + 12))}" r="${f(3.2 * K)}" fill="#ff8f6b"/>`);
  return out.join("");
}

function cables() {
  const route = (s) => `M${P(s * 96, 216)}L${P(s * 96, 221)}Q${P(s * 96, 228)} ${P(s * 88, 228)}L${P(s * 12, 228)}`;
  return [1, -1].map((s) => part(s < 0 ? "cathode-cable" : "anode-cable", `<path d="${route(s)}" fill="none" stroke="#1c2058" stroke-width="${f(6.4 * K)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${route(s)}" fill="none" stroke="#3b4296" stroke-width="${f(2 * K)}" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -2)"/>`)).join("") + part("cathode-cable", path(rr(-14, 220, 14, 232, 3), "#4a54b0"));
}

function receptacle(x, id) {
  return part(id, [
    path(rr(x - 7.5, ZA + 4, x + 7.5, 204, 3), "url(#fl-metal)"),
    path(rr(x - 11, 204, x + 11, 208, 2), "#9aa6c9"),
    path(rr(x - 6.5, 208, x + 6.5, 214, 2), "#ffb84d"),
    path(rr(x - 4.4, 214, x + 4.4, 216, 1), "#c3cde6"),
    path(rr(x - 2, ZA - 2, x + 2, ZA + 6, 1), "#8592b8"),
  ].join(""));
}

function housingBack() {
  return [
    path(capsule(118, 129, 46), "url(#fl-shell)"),
    path(capsule(117, 126.6, 44), "#6b7398"),
    path(capsule(116, 125, 42.4), "url(#fl-oil)"),
    `<ellipse cx="${f(sx(0))}" cy="${f(sz(ZA + 8))}" rx="${f(100 * K)}" ry="${f(26 * K)}" fill="#3b3f8e" opacity=".35"/>`,
  ].join("");
}
function housingFront() {
  const out = [];
  out.push(`<path d="M${P(-112, ZA + 45)}L${P(112, ZA + 45)}" stroke="#9db8ff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`);
  out.push(path(rr(-10, ZA + 45, 10, ZA + 50, 2), "#5f86e0"));
  out.push(path(rr(FX - 12, ZA - 46.2, FX + 12, ZA - 41.8, 0.5), "url(#fl-oil)"));
  out.push(path(rr(FX - 20, ZA - 51, FX - 12, ZA - 44, 1.5), "#4a6cc9") + path(rr(FX + 12, ZA - 51, FX + 20, ZA - 44, 1.5), "#4a6cc9"));
  return out.join("");
}
function windowPart() {
  return path(rr(FX - 12, ZA - 46.5, FX + 12, ZA - 45.3, 0.4), "#bfe9ff");
}
function filterPart() {
  return path(rr(FX - 16, ZA - 52.6, FX + 16, ZA - 51, 0.5), "#e6ecf7");
}

function stator() {
  const out = [];
  for (const s of [1, -1]) {
    const z0 = s > 0 ? ZA + 19.5 : ZA - 31, z1 = s > 0 ? ZA + 31 : ZA - 19.5;
    out.push(path(rr(52, z0, 92, z1, 2.5), "#7a4a2e"));
    for (let x = 54.5; x < 90; x += 3.4) out.push(`<rect class="coil" x="${f(sx(x))}" y="${f(sz(z1 - 1.2))}" width="${f(2.4 * K)}" height="${f((z1 - z0 - 2.4) * K)}" rx="2" fill="url(#fl-copper)"/>`);
  }
  return out.join("");
}

function glass() {
  return path(profile(GLASS_OUT), "#a8e4ff", ` opacity=".28"`) + path(profile(GLASS_IN), "#0d1240", ` opacity=".55"`) +
    `<path d="M${P(-40, ZA + 31)}Q${P(-20, ZA + 36)} ${P(20, ZA + 36.2)}" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>` +
    `<path d="M${P(66, ZA + 15.2)}L${P(92, ZA + 15.2)}" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity=".4"/>`;
}

function rotor() {
  return path(rr(96, ZA - 4.5, 108, ZA + 4.5, 1.5), "url(#fl-metal)") + path(rr(102, ZA - 7, 106, ZA + 7, 1.5), "#c3cde6") +
    path(rr(44, ZA - 12.5, 96, ZA + 12.5, 5), "url(#fl-copper)") + `<g class="rotor-stripes"></g>` +
    path(rr(46, ZA + 9.5, 94, ZA + 11, 0.8), "#ffe0b0", ` opacity=".6"`);
}
function stem() {
  return path(rr(30, ZA - 3.6, 44, ZA + 3.6, 1), "url(#fl-metal)") + path(rr(40, ZA - 6, 44.5, ZA + 6, 1.5), "#c3cde6");
}
function anode() {
  const front = [[ANODE_S - 4, 4], [ANODE_S - 4, 7], [ANODE_S, 8], [coneS(ANODE_R), ANODE_R], [22, ANODE_R], [22, 4]];
  const out = [];
  out.push(path(profile([[22, 22], [24, 24.5], [29, 24.5], [31, 22]]), "#3a3e5c"));
  out.push(path(profile(front), "url(#fl-metal)"));
  out.push(`<path d="M${P(coneS(TRACK_R - 1.6), ZA - TRACK_R + 1.6)}L${P(coneS(TRACK_R + 1.6), ZA - TRACK_R - 1.6)}" stroke="#7d86a8" stroke-width="3" stroke-linecap="round"/>`);
  out.push(`<path class="track-hot" d="M${P(coneS(TRACK_R - 1.6), ZA - TRACK_R + 1.6)}L${P(coneS(TRACK_R + 1.6), ZA - TRACK_R - 1.6)}M${P(coneS(TRACK_R - 1.6), ZA + TRACK_R - 1.6)}L${P(coneS(TRACK_R + 1.6), ZA + TRACK_R + 1.6)}" stroke="#ff8a2a" stroke-width="3.4" stroke-linecap="round"/>`);
  out.push(path(rr(ANODE_S - 7, ZA - 5, ANODE_S - 3.8, ZA + 5, 1.2), "#9aa6c9") + path(rr(ANODE_S - 8.5, ZA - 2.6, ANODE_S - 7, ZA + 2.6, 0.6), "#c3cde6"));
  out.push(`<path d="M${P(22.4, ZA + 24)}L${P(22.4, ZA - 24)}" stroke="#ffffff" stroke-width="1.4" opacity=".35"/>`);
  return out.join("");
}
function cathode() {
  const out = [];
  out.push(path(rr(-104, ZA - 9, -100, ZA + 9, 1.5), "#9aa6c9"));
  out.push(path(rr(-100, ZA - 4, -60, ZA + 4, 2), "url(#fl-metal)"));
  out.push(path(rr(-62, ZA - 6, -56, ZA + 6, 2), "#c3cde6"));
  const ax = -58, az = ZA, bx = CUP.s0 - 4, bz = FZ;
  const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI;
  out.push(`<rect x="${f(sx(ax))}" y="${f(sz(az) - 2.8 * K)}" width="${f(len * K)}" height="${f(5.6 * K)}" rx="${f(2.8 * K)}" fill="url(#fl-metal)" transform="rotate(${f(ang)} ${f(sx(ax))} ${f(sz(az))})"/>`);
  out.push(path(rr(-14, FZ - 5, CUP.s0, FZ + 5, 1.5), "#9aa6c9"));
  out.push(path(`M${P(CUP.s0, FZ + CUP.r)}L${P(CUP.s1, FZ + CUP.r)}L${P(CUP.s1, FZ + 5.6)}L${P(CUP.s1 - 3.2, FZ + 5.6)}L${P(CUP.s1 - 3.2, FZ - 5.6)}L${P(CUP.s1, FZ - 5.6)}L${P(CUP.s1, FZ - CUP.r)}L${P(CUP.s0, FZ - CUP.r)}Z`, "url(#fl-gold)"));
  return out.join("");
}
function filaments() {
  const zig = (z0, len) => { let d = ""; for (let i = 0; i <= 16; i++) { const z = z0 - len / 2 + (len * i) / 16; d += (i ? "L" : "M") + P(CUP.s1 - 1.6 + (i % 2 ? 0.9 : -0.9), z); } return d; };
  return `<path class="fil" data-fil="large" d="${zig(FZ, 6)}" fill="none" stroke="#ffe6a8" stroke-width="1.3" stroke-linejoin="round"/>`;
}

function collimator() {
  const { x0, x1, z0, z1 } = COLL;
  const out = [];
  out.push(path(rr(x0, z0, x1, z1, 4), "url(#fl-gold)"));
  out.push(path(rr(x0 + 3, z0 + 3, x1 - 3, z1 - 3, 2.5), "#2a2a5c"));
  const up = 88, lo = 58;
  const upGap = 12 * (FZ - up) / (FZ - z0), loGap = APERTURE * (FZ - lo) / (FZ - z0);
  for (const [z, g, h] of [[up, upGap, 4], [lo, loGap, 5]]) {
    out.push(path(rr(x0 + 3, z, FX - g, z + h, 1), "#5a6085") + path(rr(FX + g, z, x1 - 3, z + h, 1), "#5a6085"));
  }
  out.push(`<path d="M${P(FX - 13, 66)}L${P(FX + 13, 92)}" stroke="#bff4ff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`);
  out.push(`<circle class="lamp" cx="${f(sx(x1 - 10))}" cy="${f(sz(79))}" r="${f(3.6 * K)}" fill="#fff2b3"/>`);
  for (const z of [64, 88]) out.push(`<circle cx="${f(sx(x0 - 3))}" cy="${f(sz(z))}" r="${f(5.5 * K)}" fill="#e8a531"/><circle cx="${f(sx(x0 - 3))}" cy="${f(sz(z))}" r="${f(2.4 * K)}" fill="#ffe08a"/>`);
  out.push(path(rr(x0, z0, x1, z0 + 3, 1.5), "#d08e22"));
  return out.join("");
}

function detector() {
  const x0 = FX - 58, x1 = FX + 58;
  return `<ellipse cx="${f(sx(FX))}" cy="${f(sz(0))}" rx="${f(64 * K)}" ry="5" fill="#090b26" opacity=".45"/>` +
    path(rr(x0, 0, x1, DET_Z, 2.5), "url(#fl-teal)") + path(rr(x0 + 2, DET_Z - 1.6, x1 - 2, DET_Z, 0.8), "#8af5d8", ` opacity=".7"`) +
    `<rect class="det-glow" x="${f(sx(FX - FIELD))}" y="${f(sz(DET_Z) - 3)}" width="${f(2 * FIELD * K)}" height="5" rx="2.5" fill="#ff6fb5"/>`;
}
function wedge() {
  return STEPS.map((h, i) => path(rr(WEDGE.x0 + i * WEDGE.w, DET_Z, WEDGE.x0 + (i + 1) * WEDGE.w - 0.4, DET_Z + h, 0.8), i % 2 ? "#cfd7ea" : "#e3e9f6") + path(rr(WEDGE.x0 + i * WEDGE.w, DET_Z + h - 1, WEDGE.x0 + (i + 1) * WEDGE.w - 0.4, DET_Z + h, 0.5), "#ffffff", ` opacity=".7"`)).join("");
}
function consolePart() {
  const x0 = -150, x1 = -80;
  const out = [`<ellipse cx="${f(sx(-115))}" cy="${f(sz(0))}" rx="${f(40 * K)}" ry="4" fill="#090b26" opacity=".45"/>`];
  out.push(path(rr(x0, 0, x1, 22, 4), "#e9ecff") + path(rr(x0, 0, x1, 5, 2), "#c3c9ee"));
  [["kV", x0 + 6], ["mA", x0 + 28], ["ms", x0 + 50]].forEach(([n, x]) => {
    out.push(path(rr(x, 12, x + 15, 19, 1.5), "#1b1f4b"));
    out.push(`<text data-disp="${n}" x="${f(sx(x + 7.5))}" y="${f(sz(13.6))}" text-anchor="middle" font-size="7.5" font-family="var(--font-mono)" fill="#5ef2a0">080</text>`);
  });
  out.push(`<circle cx="${f(sx(x0 + 14))}" cy="${f(sz(7.5))}" r="${f(3 * K)}" fill="#5a63b8"/><circle cx="${f(sx(x0 + 32))}" cy="${f(sz(7.5))}" r="${f(3 * K)}" fill="#5a63b8"/>`);
  out.push(`<circle class="expose" cx="${f(sx(x1 - 10))}" cy="${f(sz(8))}" r="${f(4 * K)}" fill="#ff5c7a"/>`);
  return out.join("");
}

export function build() {
  const body = [
    backdrop(),
    base(),
    part("stand", stand()),
    part("detector", detector()),
    part("phantom", wedge()),
    `<g class="fx beam-out"><path d="M${P(FX - APERTURE, COLL.z0)}L${P(FX + APERTURE, COLL.z0)}L${P(FX + FIELD, DET_Z)}L${P(FX - FIELD, DET_Z)}Z" fill="url(#fl-beam)"/></g>`,
    part("console", consolePart()),
    cables(),
    part("collimator", collimator()),
    part("housing", housingBack()),
    `<g class="fx beam-in"><path d="M${P(FX, FZ)}L${P(FX + APERTURE * (FZ - COLL.z1) / (FZ - COLL.z0), COLL.z1)}L${P(FX + APERTURE, COLL.z0)}L${P(FX - APERTURE, COLL.z0)}L${P(FX - APERTURE * (FZ - COLL.z1) / (FZ - COLL.z0), COLL.z1)}Z" fill="url(#fl-beam)"/></g>`,
    receptacle(-96, "cathode-cable"),
    receptacle(96, "anode-cable"),
    part("stator", stator()),
    part("envelope", glass()),
    part("rotor", rotor()),
    part("stem", stem()),
    part("anode", anode()),
    part("cathode", cathode()),
    part("filament", filaments()),
    `<g class="fx glows"><circle class="fil-glow" cx="${f(sx(CUP.s1 - 1.6))}" cy="${f(sz(FZ))}" r="16" fill="url(#fl-hot)"/><circle class="spot-glow" cx="${f(sx(coneS(TRACK_R)))}" cy="${f(sz(ZA - TRACK_R))}" r="18" fill="url(#fl-hot)"/></g>`,
    `<g class="fx cloud"></g><g class="fx electrons"></g><g class="fx photons"></g>`,
    part("housing", housingFront()),
    part("window", windowPart()),
    part("filter", filterPart()),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Flat cutaway illustration of a rotating-anode X-ray tube in its oil-filled lead-lined housing, on a stand above a collimator, a detector with an aluminium step wedge, and a control console. An inset shows the anode face-on as it spins.">${DEFS}<g class="cam">${body.join("")}</g>${inset()}</svg>`;
}

export const INSET = { x: W - 88, y: 104, r: 66 };
function inset() {
  const { x, y, r } = INSET;
  return `<g class="inset" aria-hidden="true">
<line class="inset-link" x1="${x}" y1="${y}" x2="${x}" y2="${y}" stroke="#ffb13b" stroke-width="1.4" stroke-dasharray="3 4" stroke-linecap="round"/>
<circle cx="${x}" cy="${y}" r="${r + 6}" fill="#0c0f30"/>
<circle cx="${x}" cy="${y}" r="${r + 6}" fill="none" stroke="#ffb13b" stroke-width="2.4"/>
<circle cx="${x}" cy="${y}" r="${r - 4}" fill="#3a3e5c"/>
<circle cx="${x}" cy="${y}" r="${r - 8}" fill="url(#fl-disc)"/>
<circle cx="${x}" cy="${y}" r="${r - 20}" fill="none" stroke="#8d96ba" stroke-width="9"/>
<g class="inset-trail"></g>
<g class="inset-slots"></g>
<circle cx="${x}" cy="${y}" r="12" fill="#c3cde6"/><circle cx="${x}" cy="${y}" r="5" fill="#8592b8"/>
<circle class="inset-spot" cx="${x}" cy="${y + r - 20}" r="13" fill="url(#fl-hot)"/>
<g class="inset-sparks"></g>
<rect x="${x - 74}" y="${y - r - 30}" width="148" height="22" rx="11" fill="#0c0f30"/><text x="${x}" y="${y - r - 14}" text-anchor="middle" class="inset-label">Anode, seen face-on</text>
<rect x="${x - 56}" y="${y + r + 8}" width="112" height="20" rx="10" fill="#0c0f30"/><text x="${x}" y="${y + r + 22}" text-anchor="middle" class="inset-sub">spin slowed down</text>
</g>`;
}
export const ANODE_C = [(ANODE_S + 22) / 2, ZA];
export const SPOT = [coneS(TRACK_R), ZA - TRACK_R];
export const FIL = [CUP.s1 - 1.6, FZ];
