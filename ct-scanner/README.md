# CT scanner simulator

Created by Jamie Farshadi (jamie.farshadi@nhs.net)

An interactive teaching simulator of a helical multislice CT scanner, built in the Anatomy style:
the gantry is cut in half with the near half see-through, the patient rides the couch through the
bore, and a nine-step scan plays from patient set-up to 3D images and artefacts.

- `ct-scanner.html`: the page (Artifact body). `ct-scanner-standalone.html` opens on its own in a browser.
- `node build.mjs` rebuilds both from the sources.

| File | What it holds |
|---|---|
| `facts.md` | How CT works, the numbers used and their sources (Farr ch. 7 and others), simplifications |
| `content.mjs` | Part cards and step captions |
| `geometry.mjs`, `mesh.mjs`, `patient.mjs` | The drawing (gantry, couch, mannequin), the rotor parts and the 3D models |
| `src/model.js` | Technique, dose model, mathematical phantom, scout, smart mA, projections, noise, artefacts, filtered back-projection |
| `src/worker.js` | Runs the reconstruction in a Web Worker |
| `src/figure.js`, `src/console.js`, `src/inset.js`, `src/main.js` | Animation, the console screen, the end-on inset, the step timeline and controls |
| `engine/`, `kit/` | Simulator engine and the Anatomy drawing kit (MIT) |

The images are real reconstructions computed in the browser from the phantom (96 × 96, 5 mm pixels,
120 parallel projections), so noise, dose and artefacts respond to kV, mA, smart mA, pitch, beam
width and rotation time. Values are illustrative, not those of any specific scanner.
