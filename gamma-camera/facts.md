# Facts: dual-head gamma camera (SPECT) and one Anger detector head

Configuration drawn: a generic modern dual-head SPECT system (two rectangular NaI(Tl) Anger heads on a
ring gantry, opposed at 180°, low-energy high-resolution (LEHR) parallel-hole collimators on both
heads), as made by several manufacturers. Not a copy of any one product.

Primary source: **Farr's Physics for Medical Imaging, 2nd ed. (2008), ch. 8 "Gamma imaging"** (Farr
below, page numbers). Supporting: Cherry, Sorenson & Phelps *Physics in Nuclear Medicine* (4th ed.);
SNM procedure guideline for thyroid scintigraphy (J Nucl Med 1996;37:1264); EANM/SNMMI thyroid
scintigraphy guideline (2019); Radiopaedia "Thyroid scintigraphy (Tc-99m)"; Siemens Symbia Evo data
page (53.3 × 38.7 cm FOV, 3/8" crystal); ICRP 128 (dose coefficient); ARSAC Notes for Guidance.

## How a gamma camera works (mechanism, in order)
1. A radiopharmaceutical is given; its distribution in the body follows physiology. Tc-99m emits
   140 keV gamma rays, pure isomeric transition, t½ ≈ 6 h (Farr p122–126).
2. Gamma rays leave the body in every direction. They cannot be focused, so a lead **multihole
   collimator** acts as the "lens": each hole only accepts rays travelling along its axis; rays at
   an angle are absorbed by the septa (Farr p128). Typically only about 1 in 10 000 emitted photons
   is accepted (collimator efficiency of order 10⁻⁴; Cherry ch. 14). Farr: "typically only a
   fraction of 1 %".
3. Accepted photons are absorbed in a single large **NaI(Tl) crystal**, 9–12 mm thick (9.5 mm
   = 3/8" common). It absorbs about 90 % of 140 keV photons, mostly by the photoelectric effect
   (Farr p128).
4. Each absorbed photon makes a flash of about 5000 light photons, lasting less than a microsecond;
   about 4000 leave through the transparent face (Farr p128–129). (≈ 38 photons/keV × 140 keV.)
5. The light spreads through a glass **light guide / optical window** to an array of
   **photomultiplier tubes** (up to ~ 91 on old circular heads; about 50–90 on modern rectangular
   heads). The tube nearest the flash gets the most light (Farr p129).
6. Each PMT: photocathode releases about one electron per 5–10 light photons; ~10 dynodes each
   multiply by 3–4, total gain ≈ 10⁶; supply ≈ 1 kV, must be highly stable (Farr p129).
7. **Position (Anger) logic** combines all PMT signals: X and Y from the signal-weighted centroid,
   Z (energy) from the sum (Farr p129).
8. **Pulse height analyser (PHA)** keeps only Z pulses inside a window around the photopeak, e.g.
   126–154 keV (20 %) for Tc-99m; 15 % is also common. Rejects Compton-scattered photons (lower
   energy) and pile-up (higher) (Farr p129–130). A 140 keV photon loses only about 10 keV when
   scattered through 45°, so some scatter still gets in (Farr p130).
9. Each accepted event adds one count to the pixel at (X, Y) in a matrix, e.g. 128 × 128 or
   256 × 256; image brightness ∝ counts. A planar frame typically 0.5–1 million counts for
   large-organ studies (Farr p130); small-organ (thyroid) images ~100–200 k counts.

## SPECT (Farr p132–133)
- Camera rotates around the patient, stopping at steps (e.g. every 3° or 6°), 20–30 s per view,
  60–128 views in total. Dual-head halves the time (each head covers 180° for a 360° orbit).
- Orbit must clear the shoulders: for the neck this forces a larger radius, which worsens
  resolution (Farr p133, collimator resolution worsens with distance p138).
- Projections are reconstructed by filtered back-projection or iterative (OSEM) methods into a
  stack of transverse slices; coronal and sagittal slices are re-sliced from the stack.
- SPECT images are photon-limited and noisy; resolution worse than planar (Farr: may be ≈ 18 mm
  with high-sensitivity collimators). Attenuation: fewer counts from the centre than the edge.

## Thyroid scan with Tc-99m pertechnetate
- Pertechnetate (TcO₄⁻) is trapped by the thyroid (sodium-iodide symporter) like iodide but not
  organified (Farr p126). Also taken up by salivary glands, gastric mucosa (Farr p126), and seen in
  blood pool / nasal mucosa.
- Adult activity: ~ 80 MBq in UK practice (ARSAC; Farr's table lists I-123 for thyroid). Effective
  dose ≈ 0.013 mSv/MBq (ICRP 128) → about 1 mSv. Phrase as "about 80 MBq", "about 1 mSv".
- IV injection; imaging about 15–30 min later, commonly ~20 min (SNM 1996; Radiopaedia).
- Uptake in a normal thyroid at 20 min: about 0.4–4 % of the injected activity (phrase "a few
  percent at most").
- Planar views: anterior (± LAO/RAO obliques), patient supine, neck extended, collimator as close
  to the neck as possible. Markers may be placed at the sternal notch. Pinhole is often used; the
  user asked for LEHR throughout, which is also used (EANM/SNMMI 2019).
- Patient prep: thyroid medicines (thyroxine, antithyroid drugs) and recent iodinated contrast reduce uptake and are checked beforehand (EANM/SNMMI 2019).
- Planar count rate assumed for timing captions: about 250 cps from the neck (≈ 2 % of 80 MBq in the thyroid × LEHR sensitivity ≈ 90 cps/MBq, plus background) → 150 k counts ≈ 10 min. Shown with "about".
- Simulated images: 64 × 64, 2.5 mm pixels; system FWHM(d) = 3.8 mm ⊕ (1.6 + 0.058·d) mm (≈ 8 mm at 10 cm); μ = 0.15 /cm soft tissue at 140 keV; SPECT orbit radius 30 cm (clears shoulders and arms); FBP with Hann-windowed ramp.
- Thyroid anatomy: two lobes ≈ 4–6 cm long, ≈ 2 cm wide, joined by an isthmus, a little below the
  larynx, about 1–2 cm under the skin anteriorly.

## Process steps — Clinical mode
| # | Step | What physically happens | What the learner sees |
|---|---|---|---|
| 1 | Injection | ≈ 80 MBq Tc-99m pertechnetate IV in the arm | tracer dots flow up the arm vein and spread |
| 2 | Uptake | over ≈ 20 min the thyroid traps pertechnetate; blood level falls | thyroid glows, body glow fades, salivary glands faint |
| 3 | Positioning | supine, neck extended; heads lowered as close as the shoulders allow | couch slides in; upper head comes down over the neck |
| 4 | Photons leave the neck | 140 keV rays in every direction; most miss or hit septa | lines in all directions, few reach the crystal |
| 5 | Planar image | anterior view, counts build up to ≈ 150 k | image of two lobes forms in the console |
| 6 | SPECT orbit | heads rotate 180° each, step-and-shoot | heads turn round the neck; sinogram fills |
| 7 | Reconstruction | OSEM/FBP → transverse slices → coronal | slice stack forms, lobes either side of trachea |

## Process steps — Detector mode
| # | Step | What physically happens | What the learner sees |
|---|---|---|---|
| 1 | Photons arrive | 140 keV gamma rays from a source below, all directions | lines from source |
| 2 | Collimator selects | only rays along hole axes pass; oblique rays absorbed in septa | zoom into holes, stopped rays end at septa |
| 3 | Crystal flash | photoelectric absorption in NaI(Tl), ≈ 5000 light photons | flash in crystal |
| 4 | Light shared | light spreads through light guide, nearest PMTs get most | light dots to several PMTs |
| 5 | PMT multiplication | photocathode → 10 dynodes → ≈ 10⁶ gain | electron cascade inside one PMT |
| 6 | Anger logic | X, Y = centroid; Z = sum | PMT brightness map, crosshair |
| 7 | Energy window | Z in 126–154 keV? accept : reject | spectrum with window; scatter rejected |
| 8 | Image builds | count added to pixel (X, Y) | matrix fills |

## Parts (Clinical)
| Part | Construction / job | Values | Source |
|---|---|---|---|
| Gantry ring | carries both heads, rotates them for SPECT | heads 180° (H-mode) or 90° (cardiac) | Farr p133 |
| Detector heads (×2) | lead-shielded Anger cameras | FOV ≈ 53 × 39 cm; heads weigh hundreds of kg incl. collimator | Siemens data |
| LEHR collimators | lead, hexagonal holes | holes ≈ 1–1.5 mm, septa ≈ 0.15–0.2 mm, 24–35 mm long; system resolution ≈ 7–8 mm at 10 cm | Cherry; manufacturers |
| Patient couch / pallet | carbon-fibre pallet, low attenuation | | |
| Couch base | lifts and drives the pallet | | |
| Patient | | | |
| Thyroid | pertechnetate trap | lobes 4–6 cm | anatomy |
| Salivary glands | also trap pertechnetate | | Farr p126 |
| Syringe and shield | tungsten syringe shield cuts finger dose by ~75 % | | Farr p143 |
| Acquisition console | sets window, matrix, views | | |

## Parts (Detector head)
| Part | Material | Job | Values | Source |
|---|---|---|---|---|
| Collimator | lead with hex holes | select direction | as above | Farr p128, 131 |
| Crystal | NaI(Tl) | gamma → light | 9.5 mm; ≈ 59 × 45 cm; Z = 53; hygroscopic | Farr p128 |
| Crystal can / entrance window | aluminium, hermetic | keep out moisture and light | ≈ 1 mm Al | Farr p128 |
| Reflector | white (TiO₂) coating | send light toward PMTs | | Farr p129 |
| Light guide | glass/acrylic | spread light, couple to PMTs | ≈ 1 cm (varies) | Farr p129 |
| PMT array | glass tubes, hex packed | light → charge | ≈ 50–90 tubes, 50–76 mm | Farr p129 |
| Photocathode | bialkali | photon → electron | ≈ 1 e⁻ per 5–10 light photons | Farr p129 |
| Dynodes | | multiply | ~10 stages, ×3–4 each, ≈ 10⁶ | Farr p129 |
| Mu-metal shields | | stop magnetic fields bending electron paths (matters when head rotates) | | Farr p133 |
| Lead shielding / housing | lead + steel | stops room background | several mm–cm Pb | Farr p128 |
| Preamps / ADCs | | digitise each PMT signal | | |
| Position logic | | X, Y centroid; Z sum | | Farr p129 |
| PHA | | energy window | 126–154 keV (20 %) | Farr p130 |
| Image matrix | computer memory | 128² / 256² | | Farr p130 |

## Numbers used on screen
| Quantity | Value shown | Range | Source | Where |
|---|---|---|---|---|
| Tc-99m energy | 140 keV | — | Farr p122 | captions, cards |
| Half-life | about 6 h | 6.0 h | Farr p123 | card |
| Activity | about 80 MBq | 40–200 MBq used | ARSAC | step 1 |
| Effective dose | about 1 mSv | | ICRP 128 | step 1 |
| Wait | about 20 min | 15–30 | SNM 1996 | step 2 |
| Light photons | about 5000 | | Farr p128 | step 3/crystal |
| Crystal absorption | about 90 % | | Farr p128 | crystal |
| Crystal | 9.5 mm | 9–12 | Farr p128 | crystal |
| PMT gain | about a million, 10 stages | | Farr p129 | PMT |
| Window | 126–154 keV (20 %) or 15 % | | Farr p130 | control, step 7 |
| Energy resolution | about 10 % | 9–12 % | Farr p140 | card |
| Collimator acceptance | about 1 in 10 000 | | Cherry | step 4/2 |
| SPECT views | e.g. 120 views of 3°, ≈ 20 s each | 60–128 | Farr p132 | step 6 |
| System resolution | worsens with distance (≈ 7–8 mm at 10 cm for LEHR) | | Farr p138 | distance control |

## Simplifications (named on the page)
- Near halves cut away; covers drawn see-through.
- Photons, light and electrons slowed by many orders of magnitude; only a sample of events drawn.
- Collimator holes drawn far larger and fewer than real (real: tens of thousands of ~1–1.5 mm holes).
- Tracer shown glowing through the skin; uptake time (≈ 20 min) and SPECT (≈ 15–25 min) compressed.
- Images are simulated from a simple model of a normal thyroid, not patient data.
- Clinical heads, end-on view and SPECT counts use a 30 cm orbit radius; real systems often use non-circular (body-contour) orbits.
- Detector mode PMTs drawn ≈ 36 mm (about half a typical 3-inch tube), so more tubes than a real head; light spread length 19 mm (≈ crystal + light-guide thickness).
- Detector mode drawn events only light the cut row of tubes; the PMT map and the fast acquisition use the whole array.
