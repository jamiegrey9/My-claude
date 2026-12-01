// Shared CSS for both modes (drawing materials, effects, overlays, result views).
export const CSS = `
:root{--pb:#9ea3ad;--steel:#c9ccd2;--glass:#8fa9d4;--xtal:#e8f0ff;--pcb:#5e8f68;--gam:#7a4fe0;--gam-soft:#7a4fe033;--trace:#d4561a;--ok:#2f9e6a;--bad:#d64545;--hot:#ffb02e}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--pb:#4b4f58;--steel:#5a5d63;--glass:#7d97c2;--xtal:#1f2a3d;--pcb:#3f6b49;--gam:#b19bff;--gam-soft:#b19bff33;--ok:#4cc38a;--bad:#ff6b6b}}
:root[data-theme="dark"]{--pb:#4b4f58;--steel:#5a5d63;--glass:#7d97c2;--xtal:#1f2a3d;--pcb:#3f6b49;--gam:#b19bff;--gam-soft:#b19bff33;--ok:#4cc38a;--bad:#ff6b6b}
.cs.cut-pb{fill:var(--pb)}
.cs.cut-steel{fill:var(--steel)}
.cs.cut-al{fill:var(--anatomy-shade-2)}
.cs.cut-mu{fill:var(--anatomy-shade-1)}
.cs.cut-acr{fill:var(--glass);fill-opacity:.12}
.cs.hole{fill:var(--anatomy-shade-0);opacity:.55}
.cs.sept{stroke:none}
.cs.xtal-cut{fill:var(--xtal)}
.glassy .iso-fill,.glassy .iso-shade,.glassy .iso-top{fill-opacity:.28}
.glassy.see .iso-fill,.glassy.see .iso-shade,.glassy.see .iso-top{fill-opacity:.06}
.glassy.see .iso-line{opacity:.5}
.glassy.lg .iso-fill,.glassy.lg .iso-shade,.glassy.lg .iso-top{fill:var(--glass);fill-opacity:.16}
.glassy.acrylic .iso-fill,.glassy.acrylic .iso-shade,.glassy.acrylic .iso-top{fill:var(--glass);fill-opacity:.1}
.cf.glass{fill:var(--glass)!important;fill-opacity:.14;stroke-opacity:.14}
.dyn{fill:var(--anatomy-face);stroke:none}
.pc{fill:#b98d5f;fill-opacity:.7}
.pcbg .iso-fill,.pcbg .iso-shade,.pcbg .iso-top{fill:var(--pcb)!important}
.lobe-g .iso-fill,.lobe-g .iso-shade,.lobe-g .iso-top{fill:var(--hot)!important;fill-opacity:calc(.3 + var(--src,1)*.6)}
.ic .iso-fill,.ic .iso-shade,.ic .iso-top{fill:#2b2d31!important}
/* effects */
.fx line{stroke-linecap:round;vector-effect:non-scaling-stroke}
.fx .gam{stroke:var(--gam);stroke-width:1.3}
.fx .gam.sc{stroke:var(--trace);stroke-dasharray:3 2}
.fx .gam.miss{stroke:var(--gam);opacity:.5}
.fx .stop{fill:var(--gam)}
.fx .flash{fill:url(#g-flash)}
.fx .lt{fill:var(--light)}
.fx .el{fill:var(--e)}
.fx .pulse{fill:var(--accent);stroke:var(--surface);stroke-width:.5;vector-effect:non-scaling-stroke}
.fx .bad{fill:var(--bad)}
.fx .glint{fill:none;stroke:var(--gam);stroke-width:1;vector-effect:non-scaling-stroke}
.fx .absorb{fill:none;stroke:var(--bad);stroke-width:1.6;stroke-linecap:round;vector-effect:non-scaling-stroke}
.fx .absorb-dot{fill:var(--bad);stroke:var(--surface);stroke-width:.6;vector-effect:non-scaling-stroke}
.hp-lead{fill:var(--pb)}.hp-hole{fill:var(--anatomy-shade-0);stroke:#5d626c;stroke-width:.25;vector-effect:non-scaling-stroke}
.fx .faceglow{fill:url(#g-pc)}
/* result views */
.rv{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
.rv figure{margin:0;display:flex;flex-direction:column;gap:4px;min-width:0}
.rv figcaption{font:500 10px/1.2 var(--font-mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.rv canvas,.rv svg{width:100%;height:auto;display:block;border-radius:4px;background:var(--bg)}
.rv canvas.img{image-rendering:pixelated;background:#000;aspect-ratio:1}
.legend-row{display:flex;gap:10px;font:11px/1.3 var(--font-mono);color:var(--ink-2);margin-top:6px;flex-wrap:wrap}
.legend-row i{display:inline-block;width:10px;height:10px;border-radius:2px;vertical-align:-1px;margin-right:4px}
.tabs{display:flex;gap:4px;margin-bottom:8px}
.tabs button{flex:1;height:26px;border:1px solid var(--rule);background:transparent;border-radius:4px;color:var(--ink-2);font:500 11.5px/1 var(--font-body);cursor:pointer}
.tabs button[aria-pressed="true"]{background:var(--ink);color:var(--surface);border-color:var(--ink)}
/* figure insets */
.inset{position:absolute;z-index:2;pointer-events:none;font:500 10px/1.3 var(--font-mono);color:var(--muted);text-align:center}
.inset svg{display:block;overflow:visible}
.inset .lab{letter-spacing:.06em}
.hexmap circle.t{fill:var(--surface);stroke:var(--ink-2);stroke-width:.8}
.hexmap circle.t[data-row0]{stroke:var(--accent)}
.hexmap .glow{fill:#ffb02e}
.hexmap .cut{stroke:var(--accent);stroke-dasharray:4 3;stroke-width:1}
.hexmap .cross{stroke:var(--ink);stroke-width:1.4}
.hexmap .truth{fill:none;stroke:var(--gam);stroke-width:1.2}
.hexmap .frame{fill:none;stroke:var(--rule)}
`;
export const CLIN_CSS = `
.floor{fill:var(--anatomy-shade-3);opacity:.5}
.skin .cf[data-shade="0"]{fill:#e9d6c8;stroke:#e9d6c8}.skin .cf[data-shade="1"]{fill:#efdfd2;stroke:#efdfd2}.skin .cf[data-shade="2"]{fill:#f4e7dc;stroke:#f4e7dc}.skin .cf[data-shade="3"]{fill:#f8eee6;stroke:#f8eee6}.skin .cf[data-shade="4"]{fill:#fcf5ef;stroke:#fcf5ef}
.cs.cut-cover{fill:var(--anatomy-shade-2)}
.cs.cut-cu{fill:#c9a27a}
.thy-solid .iso-fill,.thy-solid .iso-shade,.thy-solid .iso-top{fill:var(--hot)!important;fill-opacity:calc(.12 + var(--thy,0)*.85)}
.thy-solid .iso-line{stroke:#c97a10!important;opacity:.7}
.sal-solid .iso-fill,.sal-solid .iso-shade,.sal-solid .iso-top{fill:var(--hot)!important;fill-opacity:calc(.08 + var(--sal,0)*.5)}
.sal-solid .iso-line{opacity:.35}
[data-show="syr"]{opacity:var(--syr,0)}
.hd{stroke-width:.5;stroke-linejoin:round}
.hd[data-shade="0"]{fill:var(--anatomy-shade-0);stroke:var(--anatomy-shade-0)}.hd[data-shade="1"]{fill:var(--anatomy-shade-1);stroke:var(--anatomy-shade-1)}.hd[data-shade="2"]{fill:var(--anatomy-shade-2);stroke:var(--anatomy-shade-2)}.hd[data-shade="3"]{fill:var(--anatomy-shade-3);stroke:var(--anatomy-shade-3)}.hd[data-shade="4"]{fill:var(--anatomy-top);stroke:var(--anatomy-top)}
.hd.col[data-shade="0"]{fill:#9aa0aa;stroke:#9aa0aa}.hd.col[data-shade="1"]{fill:#a8adb6;stroke:#a8adb6}.hd.col[data-shade="2"]{fill:#b5bac2;stroke:#b5bac2}.hd.col[data-shade="3"]{fill:#c3c7ce;stroke:#c3c7ce}.hd.col[data-shade="4"]{fill:#d0d3d9;stroke:#d0d3d9}
.hd-hex{stroke:#6d727c;stroke-width:.4;fill:none;opacity:.7}
`;
export const SHORT_CSS = `
@media (max-height:800px){.card .note,.result .legend-row{display:none}.now p{min-height:5.2em}.rv{gap:8px}.top p{font-size:12.5px;line-height:1.35}}
@media (max-width:900px){.top{flex-wrap:wrap}.modesw{width:100%}.modesw button{flex:1;justify-content:center}.console{width:40%;padding:6px;top:26px;left:8px}.console .c-note,.console .c-head span{display:none}.console .c-tabs button{font-size:10px}.det-map{display:none}}
`;
