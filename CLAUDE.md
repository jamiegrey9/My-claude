# Project instructions

## Credit on simulators and teaching pages

Every interactive simulator, explainer or teaching page made in this repo (including anything
built with the equipment-simulator or interactive-sim skills) carries an author credit at the top
of the page:

    Created by Jamie Farshadi · jamie.farshadi@nhs.net

- Put it in the page header (top right of the eyebrow line), small and quiet, with the email as
  selectable text rather than a mailto link (mailto links are unreliable inside artifacts).
- With the bundled equipment-simulator engine, pass
  `credit: { name: "Jamie Farshadi", email: "jamie.farshadi@nhs.net" }` to the page builder
  (see `gamma-camera/engine/page.mjs`, `pagesHtml`), or add the same markup to the header.
- Re-run the one-screen check afterwards so the extra line does not break the no-scroll layout.
