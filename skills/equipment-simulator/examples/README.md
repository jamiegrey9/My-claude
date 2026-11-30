# Examples

Both build on `../assets/engine` and `../assets/kit`. Run `node build.mjs` inside a folder; it writes
the Artifact body (`<name>.html`) and a standalone file.

- `xray-tube/`: rotating-anode X-ray tube in half section; 17 parts, 7-step exposure, kVp/mA/focus,
  step-wedge image and spectrum. Continuous effects: filament glow, electron stream, anode rotation
  frames, photons, beam.
- `scint-monitor/`: NaI(Tl) thin-crystal contamination probe (44A type) with a ratemeter over a
  spill tray; 18 parts, 7-step detection with zoom, probe height control, I-125/Tc-99m, live
  count rate on the LCD, clicks, pulse trace with discriminator. `facts.md` is its fact sheet.
- `xray-flat/`: the same X-ray tube redrawn as a bold flat-vector explainer (side view, navy space,
  rounded shapes, glowing electrons, wavy photons). Reuses `xray-tube/geometry.mjs` (dimensions and
  3D models) and `content.mjs`; shows how to restyle with `fonts`, `css` and `palette3d`.
- `xray-blueprint/`: the same tube as a drafting sheet (white ink on blueprint paper, hatched
  sections by material, centre lines, dimensioned target angle, detail view of the anode face,
  title block, numbered balloons that pull parts out). Shows overlays that fade while zoomed
  (`--zk`) and extra click targets that call `sim.select(id)`.
- `dose-calibrator/`: well-type radionuclide calibrator (pressurised argon ionisation chamber, liner,
  dipper, readout with nuclide keys); 12 parts, 7 steps from background to reading. Shows ion-pair
  event chains with slow ion drift, a hidden-then-lowered source (`--vial` channel and
  `.cam > .part` selector so a pulled part stays visible), a current trace, and a "wrong setting"
  control that teaches why the calibration factor matters. `facts.md` is its fact sheet.
