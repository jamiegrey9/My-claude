// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
/* ===== End-on inset: the gantry seen from the patient's feet ===== */
const INSET = (() => {
  const host = $(".inset"), svg = $("svg", host);
  const C = 100, s = 88 / 900;                          // 100 px = isocentre; 880 mm drum → 86 px
  const P = (yw, zw) => [C - yw * s, C - (zw - ZI) * s]; // viewer at the feet: patient's right (+y) on the left
  const g = (cls) => mk("g", svg, { class: cls });
  const ring = g("i-ring");
  mk("circle", ring, { cx: C, cy: C, r: 96, class: "i-cover" });
  mk("circle", ring, { cx: C, cy: C, r: Wd.DRUM.r1 * s, class: "i-drum" });
  mk("circle", ring, { cx: C, cy: C, r: Wd.DRUM.r0 * s, class: "i-drum" });
  mk("circle", ring, { cx: C, cy: C, r: Wd.RB * s, class: "i-bore" });
  const pat = mk("image", svg, { width: NG * DX * s, height: NG * DX * s, class: "i-pat", preserveAspectRatio: "none" });
  const table = mk("rect", svg, { class: "i-table" });
  const fan = mk("path", svg, { class: "i-fan" });
  const det = mk("path", svg, { class: "i-det" });
  const tube = mk("path", svg, { class: "i-tube" });
  const spotI = mk("circle", svg, { class: "i-spot", r: 3 });
  const las = g("i-las");
  const l1 = mk("line", las, {}), l2 = mk("line", las, {});
  const cap = $(".inset-cap", host);
  let lastSrc = "", lastKey = "";
  const rw = (p, q, th) => { const sn = Math.sin(th), cs = Math.cos(th); return [p * sn + q * cs, ZI + p * cs - q * sn]; };
  function draw(th, beam, ma, laser, u, zt, label){
    // patient slice at the scan plane (true anatomy, from the phantom)
    const half = NG * DX / 2, zc = zt + HC;
    const [x0, y0] = P(half, zc + half);
    pat.setAttribute("x", x0.toFixed(1)); pat.setAttribute("y", y0.toFixed(1));
    const src = TRUTH.src(u);
    if (src !== lastSrc){ if (src) pat.setAttribute("href", src); pat.style.opacity = src ? 1 : 0; lastSrc = src; }
    const [tx, ty] = P(Wd.TABLE.hw, zt - 8);
    table.setAttribute("x", tx.toFixed(1)); table.setAttribute("y", ty.toFixed(1)); table.setAttribute("width", (2 * Wd.TABLE.hw * s).toFixed(1)); table.setAttribute("height", (38 * s).toFixed(1));
    // tube, fan, detector arc
    const F = rw(Wd.FOCUS_R, 0, th), arc = [];
    for (let i = 0; i <= 16; i++){ const gg = -Wd.FAN + 2 * Wd.FAN * i / 16; arc.push(rw(Wd.FOCUS_R - Wd.SDD * Math.cos(gg), Wd.SDD * Math.sin(gg), th)); }
    const pF = P(...F), pA = arc.map((p) => P(...p));
    fan.setAttribute("d", "M" + pF.map((v) => v.toFixed(1)).join(" ") + "L" + pA.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z");
    fan.style.opacity = (beam * (0.12 + 0.5 * clamp(ma / 400, 0.05, 1.2))).toFixed(3);
    det.setAttribute("d", "M" + pA.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L"));
    const tb = [[Wd.FOCUS_R + 20, -95], [Wd.FOCUS_R + 20, 95], [Wd.FOCUS_R + 230, 95], [Wd.FOCUS_R + 230, -95]].map(([p, q]) => P(...rw(p, q, th)));
    tube.setAttribute("d", "M" + tb.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z");
    spotI.setAttribute("cx", pF[0].toFixed(1)); spotI.setAttribute("cy", pF[1].toFixed(1)); spotI.style.opacity = beam.toFixed(2);
    las.style.opacity = laser.toFixed(2);
    l1.setAttribute("x1", C - Wd.RB * s); l1.setAttribute("x2", C + Wd.RB * s); l1.setAttribute("y1", C); l1.setAttribute("y2", C);
    l2.setAttribute("x1", C); l2.setAttribute("x2", C); l2.setAttribute("y1", C - Wd.RB * s); l2.setAttribute("y2", C + Wd.RB * s);
    if (label !== lastKey){ cap.textContent = label; lastKey = label; }
  }
  return { draw, host };
})();
