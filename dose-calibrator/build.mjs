import { writeFileSync } from "node:fs";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { build, extras, models, P, WIDTH, HEIGHT } from "./geometry.mjs";
import { PARTS, STEPS_TEXT } from "./content.mjs";
import { pageHtml, standalone } from "../skills/equipment-simulator/assets/engine/page.mjs";

const X = extras();
const ACTS = { well: 2, chamber: 4, collector: 5, shield: 0, liner: 2, dipper: 2, vial: 2, cable: 5, readout: 6, display: 6, keys: 1, pot: 2 };
const defs = `<defs><radialGradient id="g-flash"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#c9b8ff"/><stop offset="1" stop-color="#8a6bff" stop-opacity="0"/></radialGradient></defs>`;
const svg = build().replace(/(<svg[^>]*>)/, `$1${defs}`);

const CSS = `
:root{--lcd:#a9bea2;--lcd-ink:#1b261b;--gas:#6b9bff;--ion:#e8742c}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--lcd:#93b48c;--lcd-ink:#101a10;--gas:#7da6ff;--ion:#ff9a5a}}
:root[data-theme="dark"]{--lcd:#93b48c;--lcd-ink:#101a10;--gas:#7da6ff;--ion:#ff9a5a}
.lcd{fill:var(--lcd);stroke:none}
.lcd-ink text{fill:var(--lcd-ink)!important;font-weight:600}
.gas{fill:var(--gas);opacity:calc(.06 + var(--glow,0)*.1)}
.glassy .iso-fill,.glassy .iso-shade,.glassy .iso-top{fill-opacity:.32}
.liquid .iso-top,.liquid .iso-shade,.liquid .iso-fill{fill:var(--accent);fill-opacity:.55}
.cs.cut-liner{fill:var(--anatomy-mid);fill-opacity:.25}
.cs.cut-cu{fill:var(--anatomy-shade-1)}
.cf.ins{fill:var(--anatomy-shade-0);stroke:var(--anatomy-shade-0)}
[data-key].on .iso-top,[data-key].on .iso-shade{fill:var(--accent);fill-opacity:.55}
[data-key].on .iso-edge{stroke:var(--accent)}
.cam > .part[data-part="vial"]{opacity:var(--vial,1);transition:opacity .2s}
.stage[data-novial] .cam > .part[data-part="vial"]{pointer-events:none}
.fx-photons line{stroke:var(--accent);stroke-width:1.2;stroke-linecap:round;vector-effect:non-scaling-stroke}
.fx-photons .flash{fill:url(#g-flash)}
.fx-photons .trk{fill:none;stroke:var(--e);stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.fx-ions .el{fill:var(--e)}
.fx-ions .ion{fill:var(--ion)}
.fx-ions .etrail{stroke:var(--e);stroke-width:1.2;stroke-linecap:round;vector-effect:non-scaling-stroke}
.fx-cable circle{fill:var(--e);stroke:var(--surface);stroke-width:.5;vector-effect:non-scaling-stroke}
.tracefig{width:100%;height:auto;display:block;max-height:120px;background:var(--bg);border-radius:4px}
.tracefig .base{stroke:var(--rule);stroke-width:1}
.tracefig .tr{fill:var(--e);fill-opacity:.18;stroke:var(--e);stroke-width:1.6;stroke-linejoin:round}
.tracefig text{font:10px var(--font-mono);fill:var(--muted)}
.resp{display:grid;gap:5px;margin-top:10px}
.resp .row{display:grid;grid-template-columns:58px 1fr 44px;gap:8px;align-items:center;font:500 11.5px/1 var(--font-mono);color:var(--ink-2)}
.resp .bar{height:10px;border-radius:3px;background:var(--rule);position:relative;overflow:hidden}
.resp .bar i{position:absolute;inset:0 auto 0 0;background:var(--muted);border-radius:3px}
.resp .row[data-src] .bar i{background:var(--accent)}
.resp .row[data-set] span:first-child{color:var(--ink);font-weight:600}
.resp .row[data-set] span:first-child::after{content:" ◂";color:var(--accent)}
.resp output{text-align:right;color:var(--ink)}
`;

const controls = `
<div class="ctl"><span class="lab">In vial</span><div class="seg" role="group" aria-label="Nuclide in the vial"><button type="button" data-src="Tc99m" aria-pressed="true">Tc-99m</button><button type="button" data-src="I131" aria-pressed="false">I-131</button><button type="button" data-src="F18" aria-pressed="false">F-18</button></div></div>
<div class="ctl"><span class="lab">Set to</span><div class="seg" role="group" aria-label="Calibrator nuclide setting"><button type="button" data-set="Tc99m" aria-pressed="true">Tc-99m</button><button type="button" data-set="I131" aria-pressed="false">I-131</button><button type="button" data-set="F18" aria-pressed="false">F-18</button></div></div>
<p class="note" data-note></p>`;

const result = `
<svg class="tracefig" viewBox="0 0 320 110" role="img" aria-label="Chamber current over time"><line class="base" x1="6" x2="314" y1="96" y2="96"/><path class="tr" d=""/><text x="6" y="12">chamber current</text><text x="314" y="108" text-anchor="end">time →</text></svg>
<div class="resp" aria-label="Current per MBq for each nuclide">${[["Tc99m", "Tc-99m", 1], ["I131", "I-131", 3.3], ["F18", "F-18", 8.4]].map(([id, n, r]) => `<div class="row" data-r="${id}"><span>${n}</span><span class="bar"><i style="width:${(r / 8.4 * 100).toFixed(0)}%"></i></span><output>×${r}</output></div>`).join("")}</div>
<p class="caption-quiet">Current per MBq differs by nuclide. The calibrator divides the current by the factor for the nuclide it is set to (◂).</p>`;

const SCRIPT = `
const { X, STEPS } = DATA;
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const cam = $(".cam");
const proj = (p) => [X.O[0] + p[0] * X.ex[0] + p[1] * X.ey[0] + p[2] * X.ez[0], X.O[1] + p[0] * X.ex[1] + p[1] * X.ey[1] + p[2] * X.ez[1]];
const mk = (tag, parent, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v); parent.appendChild(el); return el; };
const F = X.CF, R = X.R, Z = X.Z, DIP = X.DIP;
const NUC = { Tc99m: { name: "Tc-99m", E: 140, R: 1, A: 800, pass: .5 }, I131: { name: "I-131", E: 364, R: 3.3, A: 400, pass: .7 }, F18: { name: "F-18", E: 511, R: 8.4, A: 370, pass: .75 } };
const tech = { src: "Tc99m", set: "Tc99m" };
const inPlane = (u, s, dz = 0) => [0, 1, 2].map((i) => F.o[i] + F.a[i] * s + F.u[i] * u + (i === 2 ? dz : 0));
const rnd = (a, b) => a + Math.random() * (b - a);
let lowNow = 0;
const vialDz = () => DIP.raise * (1 - lowNow);
const geom = () => .45 + .55 * lowNow;
const truth = () => NUC[tech.src].A;
const currentUnits = (cur) => cur.vial > .5 ? NUC[tech.src].A * NUC[tech.src].R * geom() : 0;
const readingFor = (cur) => currentUnits(cur) / NUC[tech.set].R;

/* vial position */
const vialG = $('.cam > .part[data-part="vial"]');
function placeVial(){ const d = vialDz(); const t = "translate(" + (X.ez[0] * d).toFixed(2) + " " + (X.ez[1] * d).toFixed(2) + ")"; $$('.part[data-part="vial"]').forEach((g) => g.setAttribute("transform", t)); }

/* pools */
const gP = $(".fx-photons"), gI = $(".fx-ions"), gC = $(".fx-cable");
const pool = (n, make) => { const items = Array.from({ length: n }, make); let i = 0; return { take(){ for (let j = 0; j < items.length; j++){ const it = items[(i + j) % items.length]; if (!it.busy){ i = (i + j + 1) % items.length; it.busy = true; return it; } } return null; } }; };
const lines = pool(30, () => ({ el: mk("line", gP, { opacity: 0 }) }));
const flashes = pool(8, () => ({ el: mk("circle", gP, { class: "flash", opacity: 0 }) }));
const tracks = pool(10, () => ({ el: mk("path", gP, { class: "trk", opacity: 0 }) }));
const dots = pool(260, () => ({ el: mk("circle", gI, { opacity: 0 }) }));
const trails = pool(120, () => ({ el: mk("line", gI, { class: "etrail", opacity: 0 }) }));
const cdots = pool(40, () => ({ el: mk("circle", gC, { r: 1.5, opacity: 0 }) }));
const release = (items) => { items.forEach((it) => { it.busy = false; it.el.setAttribute("opacity", 0); }); items.length = 0; };
const grab = (p, list) => { const it = p.take(); if (it) list.push(it); return it; };
const setLine = (el, a, b, op) => { const p = proj(a), q = proj(b); el.setAttribute("x1", p[0].toFixed(2)); el.setAttribute("y1", p[1].toFixed(2)); el.setAttribute("x2", q[0].toFixed(2)); el.setAttribute("y2", q[1].toFixed(2)); el.setAttribute("opacity", op); };
const setDot = (el, p, r, cls, op) => { const q = proj(p); el.setAttribute("cx", q[0].toFixed(2)); el.setAttribute("cy", q[1].toFixed(2)); el.setAttribute("r", r); el.setAttribute("class", cls); el.setAttribute("opacity", op); };

/* events: photon -> fast electron -> ion pairs -> drift */
const events = [];
let focusSide = 0;
function spawn(fromSource){
  const side = focusSide || (Math.random() < .5 ? -1 : 1);
  const nuc = NUC[tech.src];
  const sMid = fromSource ? DIP.vial0 + 8 : rnd(70, 280);
  const origin = fromSource ? [side * rnd(0, 6), sMid + rnd(-4, 4)] : [side * 90, sMid + rnd(-40, 40)];
  const passes = fromSource ? Math.random() < nuc.pass : Math.random() < .3;
  const rHit = rnd(35, 58), sHit = (fromSource ? sMid : origin[1]) + rnd(focusSide ? -12 : -26, focusSide ? 12 : 26);
  const hit = [side * rHit, Math.max(Z.gas0 + 4, Math.min(Z.gas1 - 4, sHit))];
  const end = [side * 66, hit[1] + (hit[1] - origin[1]) * .25];
  const ang = rnd(0, 6.283), len = rnd(6, 11);
  const trk = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [hit[0] + Math.cos(ang) * len * t + (i % 2 ? 1 : -1) * .9, hit[1] + Math.sin(ang) * len * t + ((i * 37) % 5 - 2) * .25]; });
  const pairs = Array.from({ length: 9 }, (_, i) => { const t = (i + .5) / 9; const a = trk[Math.min(6, Math.floor(t * 6))]; return { u: a[0] + rnd(-.6, .6), s: a[1] + rnd(-.6, .6) }; });
  events.push({ t: 0, fromSource, side, origin, hit, end, passes, trk, pairs, items: [], dz: fromSource ? vialDz() : 0 });
}
const V_PH = 140, V_E = 40, V_ION = 1.6;
let R_E = .55, R_I = .6;
function draw(e){
  release(e.items);
  const o = inPlane(e.origin[0], e.origin[1], e.fromSource ? e.dz : 0);
  const target = e.passes ? inPlane(e.end[0], e.end[1]) : inPlane(e.hit[0], e.hit[1]);
  const d1 = Math.hypot(...target.map((v, i) => v - o[i]));
  const t1 = d1 / V_PH;
  let t = e.t;
  if (t < t1 + .05){
    const s = Math.min(1, t / t1), head = o.map((v, i) => v + (target[i] - v) * s), tail = o.map((v, i) => v + (target[i] - v) * Math.max(0, s - 8 / d1));
    const l = grab(lines, e.items); if (l) setLine(l.el, tail, head, (e.passes && s > .85 ? (1 - s) * 6 : .95).toFixed(2));
    return true;
  }
  if (e.passes) return false;
  t -= t1;
  if (t < .3){ const f = grab(flashes, e.items); if (f) setDot(f.el, target, (1.5 + t * 14).toFixed(2), "flash", (1 - t / .3).toFixed(2)); }
  if (t < .5){ const tr = grab(tracks, e.items); if (tr){ const n = Math.max(2, Math.ceil(Math.min(1, t / .25) * 7)); tr.el.setAttribute("d", "M" + e.trk.slice(0, n).map(([u, s]) => proj(inPlane(u, s)).map((v) => v.toFixed(2)).join(" ")).join("L")); tr.el.setAttribute("opacity", (t < .3 ? .9 : (.5 - t) * 4.5).toFixed(2)); } }
  const tp = t - .35;
  if (tp < 0){
    e.pairs.slice(0, Math.ceil(Math.min(1, t / .25) * e.pairs.length)).forEach((p) => { const a = inPlane(p.u, p.s); const de = grab(dots, e.items); if (de) setDot(de.el, a, R_E, "el", .95); const di = grab(dots, e.items); if (di) setDot(di.el, inPlane(p.u + .5, p.s + .3), R_I, "ion", .95); });
    return true;
  }
  let alive = false;
  const col = e.side * (R.col0 + .4);
  for (const p of e.pairs){
    const r = Math.abs(p.u);
    const eu = p.u + Math.sign(col - p.u) * Math.min(Math.abs(col - p.u), V_E * tp);
    const eDone = Math.abs(col - p.u) <= V_E * tp;
    if (!eDone){ alive = true; const de = grab(dots, e.items); if (de) setDot(de.el, inPlane(eu, p.s), R_E, "el", .95); const tl = grab(trails, e.items); if (tl) setLine(tl.el, inPlane(eu - Math.sign(col - p.u) * Math.min(3, V_E * tp), p.s), inPlane(eu, p.s), .7); }
    else if (!p.counted){ p.counted = true; e.counted = (e.counted || 0) + 1; }
    const wall = e.side * (r < R.col0 ? R.well1 + .3 : R.out0 - .3);
    const iu = p.u + Math.sign(wall - p.u) * Math.min(Math.abs(wall - p.u), V_ION * tp);
    if (Math.abs(wall - p.u) > V_ION * tp){ alive = true; const di = grab(dots, e.items); if (di) setDot(di.el, inPlane(iu + .5, p.s + .3), R_I, "ion", .95); }
  }
  return alive;
}

/* current along the cable */
let cableClock = 0; const cflow = [];
function drawCable(dt, cur){
  const path = X.cablePath;
  const rate = currentUnits(cur) > 0 ? 3 + Math.min(12, currentUnits(cur) / 260) : (cur.bg > .5 ? .6 : 0);
  cableClock += dt * rate;
  while (cableClock >= 1){ cableClock -= 1; const c = cdots.take(); if (c){ c.u = 0; cflow.push(c); } }
  for (let i = cflow.length - 1; i >= 0; i--){
    const c = cflow[i]; c.u += dt * .7;
    if (c.u >= 1){ c.busy = false; c.el.setAttribute("opacity", 0); cflow.splice(i, 1); continue; }
    const p = path[Math.min(path.length - 1, Math.floor(c.u * path.length))];
    c.el.setAttribute("cx", p[0]); c.el.setAttribute("cy", p[1]); c.el.setAttribute("opacity", .9);
  }
}

/* readout */
const lcdRate = $('[data-lcd="rate"]'), lcdNuc = $('[data-lcd="nuc"]');
let shown = 0;
function readout(dt, cur){
  const target = readingFor(cur);
  const noisy = target * (1 + (Math.random() - .5) * .006) + (target ? 0 : (Math.random() - .5) * .2);
  shown += (noisy - shown) * (1 - Math.exp(-dt / .9));
  const txt = shown >= 1000 ? Math.round(shown).toLocaleString("en-GB") : Math.abs(shown) < .05 ? "0.0" : shown.toFixed(1);
  if (lcdRate.textContent !== txt) lcdRate.textContent = txt;
  const n = NUC[tech.set].name; if (lcdNuc.textContent !== n) lcdNuc.textContent = n;
}

/* trace */
const trPath = $(".tracefig .tr"); const hist = [];
let histClock = 0;
function drawTrace(dt, cur){
  histClock += dt;
  if (histClock > .08){ histClock = 0; hist.push(currentUnits(cur) * (1 + (Math.random() - .5) * .03) + 20 + Math.random() * 10); if (hist.length > 120) hist.shift(); }
  const top = 3300;
  const pts = hist.map((v, i) => (314 - (hist.length - 1 - i) * 2.6).toFixed(1) + " " + (96 - Math.min(1, v / top) * 80).toFixed(1));
  if (pts.length > 1) trPath.setAttribute("d", "M" + pts[0].split(" ")[0] + " 96L" + pts.join("L") + "L314 96Z");
}
function markBars(){
  $$(".resp .row").forEach((r) => { r.toggleAttribute("data-src", r.dataset.r === tech.src); r.toggleAttribute("data-set", r.dataset.r === tech.set); });
  $$("[data-key]").forEach((g) => g.classList.toggle("on", g.dataset.key === tech.set));
}

/* zoom */
const ZOOM = [{ k: 1, u: 0, s: 160 }, { k: 1, u: 0, s: 160 }, { k: 1.45, u: 0, s: 170 }, { k: 3.2, u: 30, s: 124 }, { k: 5, u: 46, s: 126 }, { k: 4.2, u: 46, s: 126 }, { k: 1, u: 0, s: 160 }];
function camera(cur){
  const zk = cur.zk, t = Math.min(1, Math.max(0, (zk - 1) / 1.0));
  if (zk < 1.002){ cam.removeAttribute("transform"); return; }
  const f = proj(inPlane(cur.fu, cur.fs));
  const W = DATA.W, H = DATA.H, cx = W / 2 + (f[0] - W / 2) * t, cy = H / 2 + (f[1] - H / 2) * t;
  cam.setAttribute("transform", "translate(" + (W / 2) + " " + (H / 2) + ") scale(" + zk.toFixed(4) + ") translate(" + (-cx).toFixed(2) + " " + (-cy).toFixed(2) + ")");
}

/* captions */
const fmt = (n) => n >= 1000 ? Math.round(n).toLocaleString("en-GB") : Math.round(n).toString();
function caption(i){
  const src = NUC[tech.src], set = NUC[tech.set];
  if (i === 1) return "Press the key for the nuclide that is in the vial: here " + src.name + ". The key tells the readout which calibration factor to divide the current by." + (tech.src === tech.set ? "" : " It is set to " + set.name + " instead, so watch what happens at the end.");
  if (i === 3) return "Gamma photons (" + src.E + " keV for " + src.name + ") cross the thin well wall into the argon. Most pass straight through the gas; the few that interact, in the gas or the walls, set a fast electron moving." + (src.E > 300 ? " Higher-energy photons like these pass through more often." : "");
  if (i === 6){
    const r = NUC[tech.src].A * NUC[tech.src].R / NUC[tech.set].R, tr = truth();
    if (tech.src === tech.set) return "The electrometer measures a current of about a nanoamp, subtracts background and divides by the " + set.name + " factor. The display reads about " + fmt(r) + " MBq: the activity in the vial.";
    const ratio = r / tr;
    return "The vial holds " + src.name + " but the calibrator is set to " + set.name + ". It divides by the wrong factor and reads about " + fmt(r) + " MBq instead of " + fmt(tr) + " MBq: " + (ratio > 1 ? "about " + ratio.toFixed(1) + " times too high." : "only about " + Math.round(ratio * 100) + " % of the truth.") + " Always check the nuclide on the display.";
  }
  return STEPS[i].body;
}

/* controls */
const note = $("[data-note]");
function readTech(){
  note.textContent = tech.src === tech.set ? "Setting matches the vial. Try a different setting to see a wrong reading." : "Mismatch: the reading will be wrong by the ratio of the two factors.";
  markBars();
  if (window.sim) sim.refresh();
}
$$("[data-src]").forEach((b) => b.addEventListener("click", () => { tech.src = b.dataset.src; $$("[data-src]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); readTech(); }));
$$("[data-set]").forEach((b) => b.addEventListener("click", () => { tech.set = b.dataset.set; $$("[data-set]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); readTech(); }));
readTech();

/* frame */
let srcClock = 0, bgClock = 0;
function onFrame(dt, calm, api){
  const cur = api.cur;
  lowNow = cur.low;
  placeVial();
  api.stage.toggleAttribute("data-novial", cur.vial < .5);
  camera(cur);
  readout(dt, cur);
  drawTrace(calm ? 0 : dt, cur);
  if (!calm){
    const zoomed = cur.zk > 1.6;
    focusSide = zoomed ? 1 : 0;
    R_E = zoomed ? .32 : .7; R_I = zoomed ? .36 : .8;
    const live = events.length;
    srcClock += dt * (cur.vial > .5 && cur.low > .2 ? (zoomed ? 3.2 : 3) * Math.min(2.2, Math.sqrt(currentUnits(cur) / 800)) : 0);
    bgClock += dt * (cur.bg > .5 ? .35 : 0);
    while (srcClock >= 1){ srcClock -= 1; if (live < (zoomed ? 14 : 12)) spawn(true); }
    while (bgClock >= 1){ bgClock -= 1; spawn(false); }
    drawCable(dt, cur);
  }
  for (let i = events.length - 1; i >= 0; i--){ const e = events[i]; e.t += dt; if (!draw(e)){ release(e.items); events.splice(i, 1); } }
}

const sim = window.sim = SimEngine({
  data: DATA,
  channels: { vial: 0, low: 0, bg: 1, glow: 0, zk: 1, fu: 0, fs: 160 },
  targets: [
    { vial: 0, low: 0, bg: 1, glow: 0 },
    { vial: 0, low: 0, bg: 1, glow: 0 },
    { vial: 1, low: 1, bg: 1, glow: .3 },
    { vial: 1, low: 1, bg: 1, glow: .6 },
    { vial: 1, low: 1, bg: 1, glow: 1 },
    { vial: 1, low: 1, bg: 1, glow: 1 },
    { vial: 1, low: 1, bg: 1, glow: .6 },
  ].map((t, i) => ({ ...t, zk: ZOOM[i].k, fu: ZOOM[i].u, fs: ZOOM[i].s })),
  taus: { vial: .15, low: 1.1, zk: .8, fu: .8, fs: .8, glow: .6 },
  stepSeconds: 6.5,
  holdLast: 3,
  caption,
  offset: (id) => (id === "vial" ? [0, 0, vialDz()] : null),
  onFrame,
  readout: (api) => STEPS[api.step].title.toLowerCase() + " · " + NUC[tech.src].name,
  busy: () => true,
});
`;

const html = pageHtml({
  title: "Radionuclide Calibrator",
  eyebrow: "Nuclear medicine · measuring activity",
  lede: "A well-type ionisation chamber and its readout, cut in half. Press Play to follow a vial from background check to reading, or click any part to pull it out and turn it in 3D. Motion slowed; events shown are a sample.",
  figLabel: "Well chamber · half section",
  svg,
  parts: PARTS,
  steps: STEPS_TEXT,
  controls,
  controlsTitle: "Measurement",
  controlsNote: "source and setting",
  result,
  resultTitle: "Current",
  resultNote: "what the electrometer sees",
  css: CSS,
  kitCss: k.ISO_CSS,
  data: { X, PARTS, STEPS: STEPS_TEXT, ACTS, W: WIDTH, H: HEIGHT, MODELS: models(), K: G.scaleOf(P), VIEW: G.viewOf(P), processName: "Measurement" },
  script: SCRIPT,
});
writeFileSync("dose-calibrator.html", html);
writeFileSync("dose-calibrator-standalone.html", standalone(html));
console.log("wrote dose-calibrator.html", (html.length / 1024).toFixed(0) + " KB");
