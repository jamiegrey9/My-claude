// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
// Small polygon-mesh renderer in the Anatomy kit's style: back-face culling, painter's sort,
// four-band tone from the kit's light, and feature lines (boundaries, silhouettes, creases).
// Used at build time for the static drawing; the same algorithm runs in the page for the rotor.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";

export function makeMesh(P) {
  const V = G.viewOf(P);
  const at = (p) => k.iso(p, P);
  const depth = (p) => G.dot3(p, V);
  const key = (p) => p.map((c) => Math.round(c * 4)).join(",");

  function normalOf(pts) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return G.unit3([nx, ny, nz]);
  }

  // A mesh: { faces: [{ pts, cls }], tone, crease }
  function mesh(faces, { tone = "mid", crease = 0.6, cls = "", flip = false } = {}) {
    const list = faces.map((f) => {
      const pts = flip ? [...f.pts].reverse() : f.pts;
      const n = normalOf(pts);
      const c = pts.reduce((m, p) => G.add3(m, G.mul3(p, 1 / pts.length)), [0, 0, 0]);
      return { pts, n, c, cls: f.cls || cls, seen: G.dot3(n, V) > 1e-6, sect: f.sect, line: f.line };
    });
    const edges = new Map();
    list.forEach((f, i) => f.pts.forEach((p, j) => {
      const q = f.pts[(j + 1) % f.pts.length];
      const a = key(p), b = key(q);
      const e = a < b ? a + "|" + b : b + "|" + a;
      if (!edges.has(e)) edges.set(e, []);
      edges.get(e).push(i);
    }));
    for (const f of list) {
      f.lines = [];
      f.pts.forEach((p, j) => {
        const q = f.pts[(j + 1) % f.pts.length];
        const a = key(p), b = key(q);
        const nb = edges.get(a < b ? a + "|" + b : b + "|" + a).map((i) => list[i]).filter((g) => g !== f);
        let draw = !nb.length || nb.some((g) => !g.seen);
        if (!draw) draw = nb.some((g) => G.dot3(g.n, f.n) < Math.cos(crease) || g.sect !== f.sect);
        if (draw) f.lines.push([p, q]);
      });
    }
    return { list, tone };
  }

  // Render one or more meshes into a single depth-sorted SVG string.
  function render(meshes, { bias = 0 } = {}) {
    const all = [];
    for (const m of [].concat(meshes)) for (const f of m.list) if (f.seen) all.push({ f, tone: m.tone, d: depth(f.c) + bias });
    all.sort((a, b) => a.d - b.d);
    return all.map(({ f, tone }) => {
      const d = k.pathOf(f.pts.map(at), true);
      const shade = f.sect ? "" : ` data-shade="${G.toneOf(f.n, P)}"`;
      const fill = f.sect ? `<path class="cs ${f.cls}" d="${d}"/>` : `<path class="cf ${f.cls}"${shade} d="${d}"/>`;
      const ln = f.lines.length ? `<path class="iso-line" data-tone="${f.line || tone}" d="${f.lines.map(([a, b]) => k.pathOf([at(a), at(b)])).join("")}"/>` : "";
      return fill + ln;
    }).join("");
  }

  // Prism of a 2D polygon in a frame (e1, e2 span the polygon plane, ax is the extrusion axis).
  function prism(poly, o, e1, e2, ax, s0, s1, { capCls = "", sideCls = "", sectEdges = null } = {}) {
    const pt = (s, [u, v]) => [0, 1, 2].map((i) => o[i] + ax[i] * s + e1[i] * u + e2[i] * v);
    let area = 0;
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const ring = area > 0 ? poly : [...poly].reverse();
    const handed = G.dot3(G.cross3(e1, e2), ax) > 0 ? 1 : -1;
    const lo = ring.map((p) => pt(s0, p)), hi = ring.map((p) => pt(s1, p));
    const faces = [];
    // caps: ring is CCW in (e1,e2); with right-handed (e1,e2,ax) the CCW ring faces +ax
    faces.push({ pts: handed > 0 ? [...hi] : [...hi].reverse(), cls: capCls });
    faces.push({ pts: handed > 0 ? [...lo].reverse() : [...lo], cls: capCls });
    const n = ring.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const quad = handed > 0 ? [lo[i], lo[j], hi[j], hi[i]] : [lo[i], hi[i], hi[j], lo[j]];
      const isSect = sectEdges && sectEdges(ring[i], ring[j]);
      faces.push({ pts: quad, cls: isSect ? isSect : sideCls, sect: Boolean(isSect) });
    }
    return faces;
  }

  // Loft through closed rings of 3D points (same count). Outward = away from the ring centroid.
  function loft(rings, { caps = [true, true], cls = "" } = {}) {
    const faces = [];
    const m = rings[0].length;
    for (let r = 0; r < rings.length - 1; r++) {
      const A = rings[r], B = rings[r + 1];
      const cA = A.reduce((s, p) => G.add3(s, G.mul3(p, 1 / m)), [0, 0, 0]);
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m;
        let quad = [A[i], A[j], B[j], B[i]];
        const n = normalOf(quad);
        const mid = quad.reduce((s, p) => G.add3(s, G.mul3(p, 0.25)), [0, 0, 0]);
        if (G.dot3(n, G.sub3(mid, cA)) < 0) quad = quad.reverse();
        faces.push({ pts: quad, cls });
      }
    }
    const capOf = (ring, other) => {
      const c = ring.reduce((s, p) => G.add3(s, G.mul3(p, 1 / m)), [0, 0, 0]);
      const co = other.reduce((s, p) => G.add3(s, G.mul3(p, 1 / m)), [0, 0, 0]);
      let pts = [...ring];
      if (G.dot3(normalOf(pts), G.sub3(c, co)) < 0) pts = pts.reverse();
      return { pts, cls };
    };
    if (caps[0]) faces.push(capOf(rings[0], rings[1]));
    if (caps[1]) faces.push(capOf(rings[rings.length - 1], rings[rings.length - 2]));
    return faces;
  }

  function box(a, b, cls = "") {
    const [x0, y0, z0] = a, [x1, y1, z1] = b;
    const p = (x, y, z) => [x, y, z];
    return [
      { pts: [p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], cls },
      { pts: [p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0), p(x0, y0, z0)], cls },
      { pts: [p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], cls },
      { pts: [p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1)], cls },
      { pts: [p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)], cls },
      { pts: [p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)], cls },
    ];
  }

  return { at, depth, V, normalOf, mesh, render, prism, loft, box };
}
