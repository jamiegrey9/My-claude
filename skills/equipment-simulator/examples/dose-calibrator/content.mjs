export const PARTS = {
  well: {
    name: "Well", group: "Chamber",
    role: "Holds the source almost surrounded by the gas.",
    body: "A thin aluminium tube about 6 cm across and 25 cm deep that dips into the middle of the chamber. With the source near the bottom, the gas wraps around it on almost every side, so nearly every direction a photon can take leads into the gas. The wall is thin so that even low-energy photons get through.",
    facts: [["Size", "Ø 6.1 cm × 25.3 cm"], ["Geometry", "Nearly 4π"]],
  },
  chamber: {
    name: "Pressure vessel and argon", group: "Chamber",
    role: "A sealed can of pressurised argon where the measurement happens.",
    body: "The space between the well and the outer wall is filled with ultra-pure argon and sealed for life. In high-pressure models it is about 12 atmospheres. More pressure means more argon atoms in the photons' path, so more ionisation and a bigger current from the same source. In argon it takes about 26 eV of energy to make each electron–ion pair.",
    facts: [["Gas", "Argon, ≈ 12 atm (some models 1–5 atm)"], ["Per ion pair", "≈ 26 eV"]],
  },
  collector: {
    name: "Collecting electrode", group: "Chamber",
    role: "Gathers the charge the radiation frees in the gas.",
    body: "A thin metal cylinder in the middle of the gas space, held on insulators. A bias of a few hundred volts between it and the walls pulls the freed electrons one way and the positive ions the other before they can recombine. The voltage is high enough to collect every pair but too low to make new ones (no gas multiplication), so the current is exactly proportional to the ionisation.",
    facts: [["Bias", "≈ +500 V (one model)"], ["Region", "Ionisation chamber, no multiplication"]],
  },
  shield: {
    name: "Lead shield", group: "Chamber",
    role: "Cuts background and protects the operator.",
    body: "A lead sleeve around the chamber. It keeps radiation from other sources in the room out of the gas, so the background stays small and steady, and it reduces the dose to whoever is standing at the calibrator while a high-activity source is in the well.",
    facts: [["Material", "Lead"]],
  },
  liner: {
    name: "Well liner", group: "Chamber",
    role: "Keeps contamination out of the well.",
    body: "A removable plastic insert. If a vial leaks or the outside of a syringe is contaminated, the activity ends up on the liner, which can be lifted out and cleaned or replaced. Activity left inside the well would add to every later reading.",
    facts: [["Material", "Plastic, removable"]],
  },
  dipper: {
    name: "Dipper", group: "Source holder",
    role: "Holds the source at the same height every time.",
    body: "An acrylic holder that hangs from the top of the well. The reading depends on where the source sits, because the chamber is most sensitive a few centimetres above the bottom and less so near the top. Using the dipper puts every vial and syringe in the same place, so readings are reproducible.",
    facts: [["Material", "Acrylic"], ["Why", "Reading depends on source height"]],
  },
  vial: {
    name: "Vial", group: "Source holder",
    role: "The radiopharmaceutical being measured.",
    body: "A glass vial with a crimped cap holding the liquid. The calibrator measures it before a dose is drawn up, and the syringe is measured again before injection. Volume and container type change the reading a little, because the liquid and glass absorb some photons.",
    facts: [["Example", "Tc-99m ≈ 800 MBq"], ["Effect", "Container and volume matter"]],
  },
  cable: {
    fixed: true,
    name: "Chamber cable", group: "Readout",
    role: "Bias voltage in, signal current out.",
    body: "A shielded cable that carries the bias voltage to the chamber and brings the ionisation current back to the electrometer. The current is tiny, about a picoamp for each MBq of Tc-99m, so the cable must be well insulated and screened from interference.",
    facts: [["Signal", "pA to µA"]],
  },
  readout: {
    fixed: true,
    name: "Electrometer and readout", group: "Readout",
    role: "Measures the current and works out the activity.",
    body: "Inside is an electrometer, an amplifier sensitive enough to measure currents of a few picoamps, plus the bias supply. It subtracts the background measured with the well empty, then divides the current by the calibration factor for the chosen nuclide to give the activity.",
    facts: [["Accuracy", "Better than ±2 %"], ["Linearity", "Within ±2 %"]],
  },
  display: {
    fixed: true,
    name: "Display", group: "Readout",
    role: "Shows the activity and the nuclide setting.",
    body: "Shows the activity in MBq (or mCi) and the nuclide the calibrator is set for. Always check the nuclide shown: the calibrator will display a confident number for any setting, right or wrong.",
    facts: [["Units", "MBq or mCi"]],
  },
  keys: {
    fixed: true,
    name: "Nuclide keys", group: "Readout",
    role: "Select the calibration factor.",
    body: "Each nuclide gives a different current per MBq, because each emits photons of different energies and numbers. The key tells the readout which calibration factor to divide by. Per MBq, I-131 gives roughly three times and F-18 roughly eight times the current of Tc-99m. The Zero key measures the background with the well empty.",
    facts: [["Current per MBq", "Tc-99m 1 : I-131 ≈ 3.3 : F-18 ≈ 8.4"]],
  },
  pot: {
    fixed: true,
    name: "Lead pot", group: "Bench",
    role: "Shielded carrier for the vial.",
    body: "A lead container the vial travels and waits in. It is opened only to transfer the vial to the dipper and back, keeping the time the source is unshielded as short as possible.",
    facts: [["Material", "Lead, with lid"]],
  },
};

export const STEPS_TEXT = [
  { title: "Background and zero", body: "With the well empty, a few photons from natural radiation still reach the gas and make a tiny current. Pressing Zero measures this background so the calibrator can subtract it from every reading." },
  { title: "Choose the nuclide", body: "" },
  { title: "Lower the source", body: "The vial goes into the well on the dipper, which always holds it at the same height. Down in the well the source is almost surrounded by gas, so very few photons miss it." },
  { title: "Photons enter the gas", body: "" },
  { title: "Ionisation", body: "Each fast electron tears electrons off argon atoms along its path, leaving a trail of free electrons (blue) and positive ions (orange). It takes about 26 eV for each pair, so one photon can make thousands. The pressurised argon packs more atoms into the path." },
  { title: "Collecting the charge", body: "The bias voltage sweeps the electrons (blue) to the collecting electrode almost instantly, while the heavy positive ions (orange) crawl to the walls, in reality about a thousand times slower. Nothing is multiplied: every pair counts once, so the current is exactly proportional to the activity." },
  { title: "Reading the activity", body: "" },
];
