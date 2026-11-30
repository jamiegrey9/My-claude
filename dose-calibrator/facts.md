# Facts: radionuclide calibrator ("dose calibrator")

Configuration shown: a well-type (re-entrant) pressurised argon ionisation chamber with a
removable plastic liner and an acrylic dipper, connected to a readout (electrometer + display)
with nuclide keys. Typical of the Capintec CRC-55t class and similar instruments.

## How it works
The source (a vial or syringe) is lowered into the well on a dipper so it always sits at the
same height. Its gamma photons pass through the thin well wall into a sealed annular chamber of
argon under pressure. Photons that interact in the walls or gas set fast electrons moving; each
fast electron strips electrons from argon atoms along its track, leaving ion pairs. A bias of a
few hundred volts between the electrodes sweeps the electrons and positive ions apart before
they can recombine, giving a tiny steady current (picoamps to microamps) proportional to the
activity. There is no gas multiplication: this is the ionisation-chamber region. The electrometer
measures the current, subtracts background and divides by a calibration factor for the chosen
nuclide to display activity in MBq (or mCi).

## Process steps
| # | Step | What physically happens | Learner sees | Source |
|---|---|---|---|---|
| 1 | Background and zero | empty well: small current from natural radiation, subtracted | slow trickle of events, reading near 0 | AAPM Report 181 (QA practice) |
| 2 | Choose the nuclide | key selects the nuclide's calibration factor | key lights, display names nuclide | AAPM 181 |
| 3 | Lower the source | dipper puts the vial at a fixed height in the well; nearly 4π geometry | dipper descends | AAPM 181; manufacturer |
| 4 | Photons enter the gas | 140 keV (Tc-99m) photons cross the well wall; some interact in wall or gas, setting electrons moving | photons, interaction flashes | Knoll |
| 5 | Ionisation | each fast electron leaves ion pairs; ≈ 26 eV per ion pair in argon; high pressure means more argon atoms in the way | + and − pairs along tracks | W(Ar) ≈ 26.4 eV (ICRU 31) |
| 6 | Charge collection | bias (≈ +500 V on one model) separates the charges: electrons drift fast, ions slowly; no multiplication | drift to electrodes, current builds | CRC-55tPET datasheet; Knoll |
| 7 | Reading | electrometer measures pA–nA; divides by nuclide factor → MBq | display reading; wrong setting gives wrong reading | AAPM 181 |

## Parts
| Part | Construction | Job | Values | Source / status |
|---|---|---|---|---|
| Well | thin aluminium tube | holds source, lets photons through | Ø 6.1 cm × 25.3 cm deep | CRC-77tHR / 55tR datasheets |
| Gas | ultra-pure argon, sealed | photons → ion pairs | 12 atm (high-pressure models); 1–5 atm on others | Capintec datasheets |
| Electrodes | coaxial cylinders | collect the charge | bias ≈ +500 V (55tPET) | datasheet |
| Pressure vessel | outer metal wall | holds the gas | — | — |
| Lead shield | around the chamber | cuts background, protects staff | thickness model-specific | not stated (no number shown) |
| Liner | removable plastic insert | keeps contamination out of the well | — | AAPM 181 |
| Dipper | acrylic holder | fixed, reproducible source height | — | AAPM 181 |
| Electrometer / readout | sensitive current meter, display, nuclide keys | current → activity | accuracy ≈ ±2 %, linearity ±2 % (55tPET) | datasheet |

## Numbers used on screen
| Quantity | Value | Source | Where |
|---|---|---|---|
| Relative response per MBq | Tc-99m 1, I-131 ≈ 3.3, F-18 ≈ 8.4 | NPL secondary standard coefficients in AAPM 181 (1.240, 4.073, 10.39 pA/MBq); AAPM 181 says ≈ 3× and ≈ 8× | model, caption |
| Chamber current | ≈ 1 pA per MBq Tc-99m (secondary standard) → ≈ 1 nA for 800 MBq | AAPM 181 table (NPL) | caption, "about" |
| Example activities | Tc-99m 800 MBq, F-18 370 MBq, I-131 400 MBq | illustrative typical doses | stated as example |
| W value argon | ≈ 26 eV per ion pair | ICRU 31 | card |
| Photon energies | Tc-99m 140 keV; F-18 511 keV annihilation; I-131 364 keV (main) | nuclear data | captions |
| Well | 6.1 cm × 25.3 cm | datasheets | card |

## Simplifications (on the page)
- near half of chamber, shield and liner cut away; events shown are a slowed sample;
- outer chamber and shield dimensions and electrode layout illustrative of the class.

## Sources
- AAPM Report No. 181, The Selection, Use, Calibration, and Quality Assurance of Radionuclide Calibrators.
- Capintec CRC-55tPET, CRC-55tR, CRC-77tHR datasheets (via distributors).
- Knoll, Radiation Detection and Measurement; ICRU Report 31.
