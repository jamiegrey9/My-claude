// Clinical mode: part cards and step captions. Every claim is in facts.md.
export const CLIN_PARTS = {
  heads: {
    fixed: true,
    name: "Detector heads", group: "Camera",
    role: "Two opposed gamma cameras that turn the gamma rays leaving the patient into images.",
    body: "Each head is a complete Anger camera: lead collimator, one large sodium-iodide crystal, an array of photomultiplier tubes and position electronics, all inside lead shielding. Having two heads opposite each other doubles the counts collected in the same time, or halves the time. For this thyroid scan the heads face each other (180° apart); for heart scans they are set at 90°. Switch to Detector mode to see inside one.",
    facts: [["Field of view", "≈ 53 × 39 cm each"], ["Crystal", "NaI(Tl), 9.5 mm"], ["Set-up here", "180° apart (H-mode)"]],
  },
  collimators: {
    fixed: true,
    name: "LEHR collimators", group: "Camera",
    role: "Lead plates full of parallel holes: the only photons counted are those travelling straight in.",
    body: "Low-energy high-resolution collimators are used for Tc-99m. Each head only sees what is directly in front of each hole, so the image is a projection of the activity in the neck. The sharpness depends strongly on distance: the further the neck is from the collimator, the wider the patch each hole sees. That is why the upper head is brought down almost onto the neck for the planar view.",
    facts: [["Holes", "≈ 1–1.5 mm, hexagonal"], ["Resolution", "≈ 7–8 mm at 10 cm"], ["Accepts", "≈ 1 in 10,000 photons"]],
  },
  rotor: {
    name: "Rotating ring", group: "Gantry",
    role: "Carries both heads round the patient for SPECT.",
    body: "The heads hang from a heavy steel ring that turns on a large bearing inside the gantry. For SPECT it turns in small steps, stopping at each angle while the heads count. The ring and arms must be stiff: if a head sagged as it turned, each projection would land in the wrong place and the reconstructed slices would blur.",
    facts: [["Motion", "Step-and-shoot or continuous"], ["Orbit", "360° in total, 180° per head"]],
  },
  gantry: {
    fixed: true,
    name: "Gantry", group: "Gantry",
    role: "The frame that holds the ring, drives and cables.",
    body: "The covers are drawn see-through and the near half cut away. The gantry also moves the heads in and out (radius) so the collimators can come as close to the patient as possible, and has touch-sensitive pads that stop motion if a head meets the patient.",
    facts: [["Covers", "Shown cut away"]],
  },
  drive: {
    fixed: true,
    name: "Drive and electronics", group: "Gantry",
    role: "Motor that turns the ring, and the computers that record each view.",
    body: "A motor and gearbox turn the ring to each angle. Electronics in the gantry receive the position and energy of every accepted event from both heads, along with the angle, and pass them to the acquisition computer.",
    facts: [["Records", "X, Y, energy and angle"]],
  },
  patient: {
    fixed: true,
    name: "Patient", group: "Patient",
    role: "Lies on their back with the neck gently extended.",
    body: "No special preparation is needed for a pertechnetate scan, although some thyroid medicines and recent iodine contrast block uptake and must be checked beforehand. The patient lies still, chin up, so the thyroid sits flat under the upper head. A marker is often placed on the sternal notch to show scale and position. The patient is a simple model, not real anatomy.",
    facts: [["Position", "Supine, neck extended"]],
  },
  thyroid: {
    name: "Thyroid gland", group: "Patient",
    role: "Traps pertechnetate as it does iodide, so it lights up on the scan.",
    body: "Two lobes, about 4–6 cm long, either side of the windpipe, joined by a thin isthmus, about 1–2 cm under the skin. Its cells pump iodide in from the blood. Pertechnetate ions are a similar size and charge, so they are trapped too, although unlike iodine they are not built into thyroid hormone. How much is trapped shows how active each part of the gland is: overactive nodules look hot, inactive ones cold.",
    facts: [["Lobes", "≈ 4–6 cm long"], ["Depth", "≈ 1–2 cm"], ["Uptake at 20 min", "a few % of the dose"]],
  },
  salivary: {
    fixed: true,
    name: "Salivary glands", group: "Patient",
    role: "Also trap pertechnetate, so they show at the top of the image.",
    body: "The salivary glands take up pertechnetate too, which is useful as a reference: in an overactive thyroid they look faint by comparison, in a blocked thyroid they look bright. The stomach lining also takes some up.",
    facts: [["Seen", "Top of the planar image"]],
  },
  pallet: {
    fixed: true,
    name: "Couch top", group: "Couch",
    role: "Thin, strong carbon-fibre top that the lower head can see through.",
    body: "It must be strong enough to carry the patient cantilevered out between the heads, but absorb as few gamma rays as possible, because during SPECT the lower head looks up through it.",
    facts: [["Material", "Carbon fibre, low attenuation"]],
  },
  couch: {
    fixed: true,
    name: "Couch base", group: "Couch",
    role: "Raises the patient and slides them in between the heads.",
    body: "It lifts the couch top so the neck sits on the rotation axis and drives it in so the thyroid is centred in the heads' field of view.",
    facts: [["Moves", "Up–down, in–out"]],
  },
  syringe: {
    name: "Syringe in shield", group: "Tracer",
    role: "Delivers the Tc-99m pertechnetate into an arm vein.",
    body: "The dose, about 80 MBq for an adult in UK practice, is measured in a dose calibrator before injection. The syringe sits in a tungsten shield with a lead-glass window, which cuts the dose to the fingers of the person injecting by about three quarters. Tc-99m gives off only 140 keV gamma rays, no beta particles, and has a 6-hour half-life, so the patient's effective dose is about 1 mSv.",
    facts: [["Activity", "≈ 80 MBq"], ["Effective dose", "≈ 1 mSv"], ["Half-life", "≈ 6 h"]],
  },
};

export const CLIN_STEPS = [
  { title: "Injection", body: "About 80 MBq of Tc-99m pertechnetate is injected into an arm vein. Within a minute the blood has carried it all round the body. Dots show the tracer, not to scale." },
  { title: "Uptake", body: "Over about 20 minutes the thyroid traps pertechnetate from the blood, the way it traps iodide. The salivary glands and stomach take some too; the rest stays in the blood or leaves in the urine. Time is sped up." },
  { title: "Positioning", body: "The patient lies on their back with the neck extended. The couch puts the neck on the rotation axis and the upper head comes down as close to the neck as possible, because the image is sharpest close to the collimator." },
  { title: "Photons leave the neck", body: "Tc-99m in the thyroid gives off 140 keV gamma rays in every direction. Most miss the head or hit the collimator at an angle and are absorbed. Only those travelling straight up a hole reach the crystal and are counted." },
  { title: "Planar image", body: "With the head still, counts build up into a single anterior image: a flat projection of the whole neck. The two lobes and the isthmus appear, with the salivary glands at the top." },
  { title: "SPECT orbit", body: "The heads move out to clear the shoulders and arms, then turn round the neck in small steps, counting at each angle. Each head covers 180°, so together they see the neck from all round." },
  { title: "Reconstruction", body: "The computer uses the views from every angle to work out where the activity is in 3D, then shows it as a stack of slices. A transverse slice shows the two lobes either side of the windpipe; a coronal slice looks like the planar view without the tissue in front and behind." },
];
