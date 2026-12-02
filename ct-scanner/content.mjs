// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
// Words for the CT simulator: part cards and step captions. Checked against facts.md.
export const PARTS = {
  gantry: {
    name: "Gantry cover", group: "Gantry",
    role: "Houses the rotating system and the positioning lights",
    body: "The ring-shaped housing hides a heavy drum spinning two to four times a second, so the covers are also a safety barrier. The bore is the tunnel the couch passes through. Low-power lasers in the cover project red lines onto the patient to mark the scan plane and the centre of the bore. On many models the gantry can tilt, for example to angle head scans.",
    facts: [["Bore", "≈ 70 cm (some 75–80 cm)"], ["Tilt", "up to about ±30° on many models"], ["Here", "near half drawn see-through"]],
  },
  frame: {
    name: "Stationary frame and drive", group: "Gantry",
    role: "Holds the drum's bearing and turns it",
    body: "The drum runs in a large bearing on a stationary frame bolted to the floor. A drive motor spins it up before the scan and holds the speed exactly, because the reconstruction has to know the angle of every projection. At short rotation times the forces are large: everything on the drum must be balanced and secured.",
    facts: [["Rotation", "≈ 0.25–1 s per turn"], ["Tube at 0.33 s", "over 20 g outward"]],
  },
  "slip-ring": {
    name: "Slip ring", group: "Gantry",
    role: "Power in and data out, with no cables to twist",
    body: "Conducting rings on the rotating drum touch brushes on the stationary frame, so power for the generator flows in while the drum spins endlessly in one direction. Detector data leave the drum the same way or by an optical or radio link. Before slip rings, cables limited the gantry to about one turn before it had to stop and unwind. Continuous rotation is what made helical scanning possible.",
    facts: [["Introduced", "1980s; helical CT early 1990s"], ["Allows", "continuous rotation"]],
  },
  drum: {
    name: "Rotating drum", group: "Rotating drum",
    role: "Carries everything that turns",
    body: "A large, balanced ring that carries the X-ray tube, generator, filters, collimator, detectors and their electronics. Because the tube and the detector arc are fixed to the same drum, they always stay exactly opposite each other. This is third-generation, or rotate–rotate, geometry, used by almost all scanners today.",
    facts: [["Rotating mass", "several hundred kg (≈ 500 kg)"], ["Geometry", "third generation"]],
  },
  tube: {
    name: "X-ray tube", group: "Rotating drum",
    role: "Makes the beam, continuously, for the whole scan",
    body: "A rotating-anode tube built for long exposures: a helical scan can keep the beam on for tens of seconds. Its anode–cathode axis lies along the patient, so the heel effect does not make one side of the fan stronger than the other. kV sets how penetrating the beam is; mA sets how many photons it delivers each second.",
    facts: [["kV", "80–140 (120 usual)"], ["Heat capacity", "≥ 4 MJ, oil cooled"], ["Small focus", "≈ 0.6 mm"]],
  },
  generator: {
    name: "High-voltage generator", group: "Rotating drum",
    role: "Supplies kV and mA, riding on the drum",
    body: "A compact high-frequency generator sits on the drum next to the tube, so only lower-voltage power has to cross the slip ring. With smart mA (tube current modulation) it changes the tube current many times in every rotation, following the plan made from the scout.",
    facts: [["mA range", "≈ 10–800 mA"], ["Smart mA", "updates within each turn"]],
  },
  cooler: {
    name: "Heat exchanger", group: "Rotating drum",
    role: "Carries the tube's heat away",
    body: "Almost all of the electrons' energy in the tube becomes heat. Oil pumped through the tube housing passes through this radiator, where fans blow air across it, and the air inside the gantry is itself cooled. Without it, long helical scans would overheat the anode.",
    facts: [["Continuous", "≈ 90 s at 120 kV, 200 mA"]],
  },
  collimator: {
    name: "Collimator", group: "Rotating drum",
    role: "Sets the beam width along the patient",
    body: "Tungsten jaws just after the tube trim the beam into a thin fan. The gap along the patient's length (the z-axis) sets the total beam width, matched to the detector rows in use. A wider beam covers more of the patient each turn. The penumbra at the beam edges is a fixed couple of millimetres, so it is a bigger fraction of a narrow beam.",
    facts: [["Fan", "≈ 50 cm across at isocentre"], ["Beam width here", "10, 20 or 40 mm"], ["Penumbra", "≈ 2–3 mm extra"]],
  },
  bowtie: {
    name: "Bow-tie filter", group: "Rotating drum",
    role: "Evens out the beam across the body",
    body: "The body is oval, so rays through the middle cross far more tissue than rays near the edges. This shaped filter is thin in the centre and thick at the sides, so less radiation reaches the thin edges and the skin. That lowers dose, keeps the detector signal in range and reduces beam-hardening differences. Scanners carry different sizes for head and body.",
    facts: [["Shape", "thin centre, thick edges"], ["Sizes", "head and body"]],
  },
  detector: {
    name: "Detector array", group: "Rotating drum",
    role: "Measures the X-rays that get through",
    body: "A curved arc of solid-state detectors centred on the focal spot. Each element is a scintillator that turns X-rays into light, read by a silicon photodiode. Thin plates between elements block scattered X-rays. The arc has many rows along the patient's length, so one turn records many slices at once. They are drawn fewer and bigger than real.",
    facts: [["Per row", "≈ 700–900 elements"], ["Rows", "16–320 (64 × 0.625 mm here)"], ["Efficiency", "≈ 80 % overall"]],
  },
  das: {
    name: "Data acquisition system", group: "Rotating drum",
    role: "Turns detector signals into numbers",
    body: "Electronics right behind the detectors amplify and digitise every element's signal about a thousand times per turn, then send the readings off the drum. Each reading is compared with the unattenuated beam (I ÷ I₀) and the computer takes its logarithm, which gives the total attenuation along that ray.",
    facts: [["Projections", "≈ 1000 per turn"], ["Per ray", "attenuation = −ln(I ÷ I₀)"]],
  },
  patient: {
    name: "Patient", group: "Patient and couch",
    role: "The object being imaged",
    body: "Lying on their back, head first, arms raised out of the beam. How much tissue each ray crosses decides how many photons reach the detectors, which is why the scanner plans the mA from the scout. This patient has had IV contrast, so vessels and organs show brighter. The patient is a mathematical model, not a real person.",
    facts: [["Exam", "chest, abdomen and pelvis"], ["Range", "lung apices → pubic symphysis"]],
  },
  "couch-top": {
    name: "Couch tabletop", group: "Patient and couch",
    role: "Carries the patient through the beam",
    body: "A long, thin carbon-fibre top that slides through the bore. It must be stiff but let X-rays through, which is why it shows only as a faint line under the patient in the images. During a helical scan its speed must be exact: together with the rotation time it sets the pitch.",
    facts: [["Material", "carbon fibre"], ["Speed", "pitch × beam width ÷ rotation time"]],
  },
  "couch-lift": {
    name: "Couch lift", group: "Patient and couch",
    role: "Raises the patient to scan height",
    body: "The column lowers the couch for transfer and raises it so the middle of the body sits at the isocentre, the centre of rotation. Centring matters: an off-centre patient gets the wrong part of the bow-tie filter, which increases noise and skin dose.",
    facts: [["Goal", "body centre at isocentre"]],
  },
  "couch-base": {
    name: "Couch base", group: "Patient and couch",
    role: "Anchors the couch and drives it",
    body: "The pedestal holds the lift column and the drive that moves the tabletop. Foot pedals let the radiographer raise or lower the couch while keeping both hands on the patient.",
    facts: [["Moves", "up and down, in and out"], ["Controls", "foot pedals and gantry panel"]],
  },
};

export const STEPS_TEXT = [
  { title: "Patient on the couch", body: "The patient lies on their back, head first, with arms raised so they stay out of the beam. The couch rises and slides in until the red positioning lights line up. The lights mark the scan plane and the centre of the bore, so the patient ends up centred at the isocentre." },
  { title: "Scout view", body: "Before the real scan, the tube is parked at the top and does not rotate. The couch carries the patient through a thin fan beam, and line by line the detectors build a flat X-ray picture called the scout (or topogram). It takes a few seconds and a small dose." },
  { title: "Plan the range and smart mA", body: "The radiographer sets the scan range on the scout, here from the lung apices to the pubic symphysis. The scanner reads from the scout how much the patient attenuates at every level and plans the tube current: more where the body is thick, less where it is thin. Meanwhile the drum spins up and the couch returns to the start." },
  { title: "Fan beam and detector rows", body: "X-rays on. The bow-tie filter evens out the beam across the oval body and the collimator sets how wide the beam is along the patient. Opposite the tube, rows of detectors measure what gets through. The beam is slightly wider than the rows it lights: that edge, the penumbra, is dose that adds nothing to the image." },
  { title: "Helical scan", body: "The drum turns continuously while the couch moves the patient steadily through, so the beam traces a helix around the body. Pitch compares how far the couch moves in one turn with the beam width. Above 1 it leaves gaps between turns; below 1 it overlaps them." },
  { title: "Projections become a sinogram", body: "At every angle the detectors record one attenuation profile: how much each ray was weakened on its way through. The scanner takes about 1000 of these per turn. Stacked by angle they form a sinogram, in which every point in the patient traces its own sine wave." },
  { title: "Filtered back-projection", body: "To rebuild the slice, each profile is smeared back across the image along the direction it was measured. On its own that gives a blurred star. Filtering each profile first, with a ramp-shaped kernel that sharpens its edges, cancels the blur; adding up all the angles gives the slice in Hounsfield units." },
  { title: "Slices become a 3D volume", body: "The scanner reconstructs a slice every few millimetres along the scanned length. Stacked together they form a block of voxels, so the same data can be cut in any plane (multiplanar reformats) or shown as a maximum-intensity projection, which picks out bone and contrast-filled vessels." },
  { title: "Check the images: artefacts", body: "Anything that breaks the assumptions of reconstruction shows up as an artefact. Metal starves the detectors of photons and throws out streaks. Breathing moves anatomy between angles. One miscalibrated detector draws a ring. The beam hardening as it crosses bone leaves dark bands." },
];

// step (0-based) where each part does its job, for "See it in action"
export const ACTS = { gantry: 0, frame: 2, "slip-ring": 4, drum: 2, tube: 3, generator: 4, cooler: 4, collimator: 3, bowtie: 3, detector: 3, das: 5, patient: 0, "couch-top": 4, "couch-lift": 0, "couch-base": 0 };
