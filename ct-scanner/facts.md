# Facts: multislice helical CT scanner (third generation)

Created by Jamie Farshadi (jamie.farshadi@nhs.net)

Main source: Farr's Physics for Medical Imaging, 2nd ed. (2008), Chapter 7 "Computed tomography" (cited
as **Farr §x**). Supporting sources: Bushberg et al., *The Essential Physics of Medical Imaging*, 3rd ed.,
ch. 10–11 (**Bushberg**); IEC 60601-2-44 / AAPM Report 96 for CTDI definitions (**AAPM 96**); ImPACT /
manufacturer data sheets for typical geometry (**datasheets**: GE, Siemens, Philips, Canon 64-slice
systems). Values that vary between models are given as ranges or with "about".

## How it works

1. The patient lies on a couch whose tabletop slides through the bore of a ring-shaped gantry.
2. Inside the gantry a heavy drum carries the X-ray tube, its high-voltage generator, a bow-tie filter,
   a collimator and, opposite the tube, a curved array of detectors (third-generation "rotate–rotate"
   geometry; Farr §7.2, Box 7.1).
3. A slip ring passes power in and data out, so the drum can spin continuously (Farr §7.4.1).
4. A scout (scanned projection radiograph) is taken first with the tube parked and the couch moving;
   it is used to plan the scan range (Farr §7.3) and, on most scanners, to set the tube-current
   modulation (Farr §7.7.2).
5. In a helical scan the drum rotates while the couch moves at constant speed, so the beam traces a
   helix around the patient. Pitch = table movement per rotation ÷ total collimated beam width
   (Farr §7.4.1–7.4.2).
6. Each detector measures transmitted intensity; the scanner takes −ln(I/I0), the line integral of the
   attenuation coefficient along that ray. About 1000 projections are taken per rotation (Farr §7.3).
7. All projections for one slice position, stacked by angle, form a sinogram. Helical data are first
   interpolated to the slice position (Farr §7.4.1).
8. Filtered back-projection (FBP) reconstructs each slice; plain back-projection alone gives a blurred
   star pattern, the filter (ramp kernel) removes it (Farr §7.3, Figs 7.6–7.7).
9. Voxel values are expressed as CT numbers (HU): CTn = 1000 (μt − μw)/μw (Farr §7.1.1).
10. Contiguous thin slices from multislice data form a 3D volume that can be reformatted in any plane
    (MPR) or shown as maximum-intensity projections (MIP) (Farr Box 7.3).

## Process steps

| # | Step | What physically happens | What the learner sees | Source |
|---|---|---|---|---|
| 1 | Patient on the couch | Patient supine, head first, arms raised; couch raised; positioning lights mark the scan plane and centre the patient at isocentre | Couch lifts and slides; red laser lines on the patient; end-on inset shows centring | Farr §7.2; Bushberg |
| 2 | Scout view | Tube parked at the top, no rotation; low-dose fan beam on while the couch moves the patient through | Patient slides through a stationary beam; scout image builds line by line | Farr §7.3 (Scanned projection radiographs) |
| 3 | Plan the scan and set smart mA | Operator sets start/end on the scout; scanner estimates patient attenuation from the scout to plan mA along z and around each rotation | Range box on the scout, mA curve follows thickness; couch returns to start; drum spins up | Farr §7.3, §7.7.2 |
| 4 | Fan beam, collimator and detector rows | X-rays on; collimator sets beam width along z; the beam is wider than the active rows by a penumbra margin (over-beaming) | Zoomed scan plane: fan beam, bow-tie, lit detector rows, penumbra wings; dose-efficiency view | Farr §7.2.2–7.2.3, §7.7.2 |
| 5 | Helical scan | Continuous rotation + continuous couch movement; mA changes with patient thickness and angle | Helix traced on the patient; beam brightness follows mA; ribbon diagram shows gaps/overlap for the pitch | Farr §7.4, Fig 7.8 |
| 6 | Projections become a sinogram | Each rotation angle gives one attenuation profile; stacked by angle they make the sinogram | Profile sweeps as the tube turns; sinogram fills row by row | Farr §7.3, Fig 7.5 |
| 7 | Filtered back-projection | Profiles are filtered and smeared back across the image at their angle; sum of all angles = slice | Blurred star from plain back-projection, then sharp slice from filtered back-projection | Farr §7.3, Figs 7.6–7.7 |
| 8 | Slices stack into a 3D volume | Slices reconstructed every few mm along the scan; stacked they form a volume | Slices lift out of the patient as a stack; coronal/sagittal MPR and MIP | Farr §7.4.2, Box 7.3 |
| 9 | Check the images: artefacts | Metal, motion, faulty detector, beam hardening corrupt the projections and FBP spreads the error | Streaks, double edges, rings, dark bands and cupping appear in the slice | Farr §7.6, Fig 7.11 |

## Parts

| Part | Material / construction | Job | Typical values | Source |
|---|---|---|---|---|
| Gantry cover | Moulded plastic covers over a cast/steel frame | Houses and shields the rotating system; carries controls and lights | Bore ≈ 70 cm (some 75–80 cm); tilt up to about ±30° on many models | Farr §7.2; datasheets |
| Rotating drum (disk) | Large cast aluminium/steel ring on a big bearing | Carries tube, generator, filter, collimator, detectors, DAS | Rotation about 0.25–1 s; rotating mass several hundred kg (≈500 kg in Farr) | Farr §7.2 |
| X-ray tube | Rotating-anode tube, high heat capacity, oil cooled; anode–cathode axis parallel to z | Produces the beam continuously for long helical scans | 80–140 kV (120 kV usual); ≥ 4 MJ heat capacity; small focus ≈ 0.6 mm; continuous ≈ 90 s at 120 kV, 200 mA | Farr §7.2.1 |
| High-voltage generator | High-frequency generator mounted on the drum | Supplies kV and mA through the drum, no cables to twist | — | Farr §7.2 |
| Heat exchanger | Oil-to-air radiator and fans on the drum | Removes the tube's heat | — | Farr §7.2.1 |
| Bow-tie filter | Shaped aluminium/plastic filter, thin centre, thick edges | Evens out intensity reaching the detectors across the oval body; cuts skin dose; reduces beam-hardening differences | Different sizes for head/body | Farr §7.2.2 |
| Collimator | Tungsten/lead jaws after the tube | Sets the beam width along z (total collimation) and the fan width | Fan ≈ 50 cm at isocentre; beam width e.g. 10–40 mm on 64-row systems | Farr §7.2.2, §7.4.2 |
| Detector array | Solid-state scintillator (rare-earth ceramic or GOS) on silicon photodiodes, in a curved arc centred on the focus, with anti-scatter plates | Converts X-rays to light to electrical signal; rows along z give multiple slices per rotation | ≈ 700–900 channels per row; 16–320 rows; ≈ 0.5–0.625 mm per row at isocentre; efficiency up to ≈ 98 % (≈ 80 % with gaps) | Farr §7.2.3, §7.4.2 |
| Data acquisition system (DAS) | Electronics behind the detectors | Amplifies, digitises and sends the readings | ≈ 1000 projections per rotation | Farr §7.3 |
| Slip ring | Conductive rings on the drum + stationary brushes; data often by optical/RF link | Power in, data out while rotating continuously | Enables helical scanning (since early 1990s) | Farr §7.4.1 |
| Positioning lights | Low-power laser line projectors | Mark the scan plane and midlines to centre the patient | — | Bushberg |
| Couch tabletop | Carbon-fibre tabletop, low attenuation | Moves the patient through the bore at a precise speed | Moves continuously during helical scans | Farr §7.2 |
| Couch base and lift | Pedestal with lift mechanism and drive | Lowers for transfer, raises the patient to isocentre height | — | datasheets |
| Patient | — | The object being imaged; size and shape drive smart mA | — | — |

## Numbers used on screen

| Quantity | Value shown | Range in real devices | Source | Where shown |
|---|---|---|---|---|
| kV | 80 / 100 / 120 / 140 kV | Same | Farr §7.2.1 | control |
| Rotation time | 0.33 / 0.5 / 1.0 s | 0.25–1 s | Farr §7.2 | control |
| Beam collimation | 16, 32, 64 rows × 0.625 mm = 10, 20, 40 mm | similar on 64-slice systems | Farr §7.4.2; datasheets | control |
| Pitch | 0.5–1.5 | rarely > 1.5 | Farr §7.4.1 | control |
| mA | 50–400 mA | 10–800 mA | Farr §7.2.1 | control |
| Over-beaming | ≈ 2.5 mm extra beam length (penumbra) | ≈ 2–3 mm | Farr §7.7.2 ("about 2 mm greater … >10 %") | caption, dose bar |
| Over-ranging | ≈ (0.5 + 0.5 × pitch) × beam width extra scan length | grows with pitch and collimation | AAPM 96; Tzedakis et al. 2005 (Med Phys) | caption, dose bar (simplified) |
| CTDIvol | model: 7 mGy per 100 mAs at 120 kV, 40 mm, ÷ pitch, × (kV/120)^2.2, × over-beaming factor | adult body ≈ 10–20 mGy | Farr §7.7 (Table 7.3: chest 14, abdomen/pelvis 16 mGy); output +40 % for +20 kV (Farr §7.7.2) | dose card |
| DLP | CTDIvol × (scan length + over-range) | CAP ≈ 500–1000 mGy·cm | Farr §7.7.1 | dose card |
| Effective dose | DLP × 0.017 mSv/(mGy·cm) | abdomen–pelvis 0.017, chest 0.018 | Farr Table 7.2 | caption |
| Smart mA dose reduction | computed, typically 10–40 % | 10–40 % | Farr §7.7.2 | caption |
| HU | water 0, air −1000, lung −300 to −800, fat −60 to −150, muscle 40–60, bone 500–1500 | | Farr Table 7.1 | phantom values / cards |
| Projections per rotation | about 1000 | | Farr §7.3 | caption |
| Bore | about 70 cm | 70–80 cm | datasheets | card |
| Focus–isocentre / focus–detector | ≈ 57 cm / ≈ 104 cm (drawn) | ≈ 54–60 / 95–110 cm | datasheets | drawing, card |

## Simplifications (shown on the page)

- Near half of the gantry is shown translucent; covers, cables and the stationary frame are simplified.
- Rotation and couch motion are slowed so they can be followed; the helix spacing on the patient is
  to scale for the chosen beam width and pitch.
- Reconstruction is computed live on a small (96 × 96, 5 mm) grid with 120 parallel projections over
  180°; real scanners use fan-beam data rebinned/interpolated, ≈ 1000 projections and 512 × 512 images.
- The mock patient is a mathematical phantom of ellipses and bands with Farr Table 7.1 HU values, with
  IV contrast in vessels and organs (portal-venous phase).
- Detector rows are drawn fewer and bigger than real.
- kV effects (output, penetration, contrast) use simple scaling laws, not a full spectrum model.
- CTDIvol and DLP come from an illustrative model calibrated to typical adult body values; they are
  not any specific scanner's values.
