// node preview.mjs detector|clinical → writes /tmp-ish preview html with just the figure
import { writeFileSync } from "node:fs";
import * as k from "./kit/iso-kit.mjs";
import { BASE_CSS } from "./engine/page.mjs";
import { CSS, CLIN_CSS } from "./styles.mjs";
const which = process.argv[2] || "detector";
const out = process.argv[3] || "preview.html";
const geo = await import(which === "detector" ? "./detector-geo.mjs" : "./clinical-geo.mjs");
const svg = geo.build(...(process.argv[4] ? [JSON.parse(process.argv[4])] : []));
const theme = process.argv[5] || "light";
writeFileSync(out, `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"><style>${k.ISO_CSS}${BASE_CSS}${CSS}${CLIN_CSS} body{overflow:auto} .wrap{width:${geo.WIDTH * 2}px;height:${geo.HEIGHT * 2}px;position:relative;background:var(--anatomy-card)} .wrap svg{width:100%;height:100%}</style></head><body><div class="iso" data-theme="${theme}"><div class="wrap">${svg}</div></div></body></html>`);
console.log("wrote", out, (svg.length / 1024).toFixed(0) + " KB");
