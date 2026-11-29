---
name: treasure-trail-phone
description: Turn a printed walking trail / treasure-hunt / clue-trail booklet (Treasure Trails or similar PDF with clues, directions, an answer grid and a final code) into a private phone-friendly web page - one swipeable screen per clue with a real route map, answer boxes that save as you type, and an answers page that works out and checks the final code. Use this whenever the user shares a trail, treasure-hunt or clue booklet and wants to use it on their phone, wants clue-by-clue screens, a fillable answer sheet or route maps for a walking trail, or wants to add the final code or their answers to a trail page made earlier, even if they don't say "skill", "artifact" or "web page".
---

# Trail booklet → phone page

The finished product is one private Artifact page per booklet:

- a briefing screen (story, start point, stats, whole-route map, team name)
- one screen per clue: a "Getting there" route map + the booklet's directions, the clue text and any photo, the answer boxes for that grid line (shaded boxes shown green), and the clue's fact file / intel notes
- a finish screen with the walk back to the start
- an answers page: the full grid, the final-code mechanism worked out live (e.g. a combination box that crosses itself off), a check-the-code button when the code is known, notes, and a clear-all button
- answers save on the phone and to the user's Claude account as they type

Everything here was first built by hand for a Mayfair booklet; the scripts in `scripts/` are that work made reusable. Paths like `scripts/...` are relative to this skill's folder. Keep each booklet's working files in its own folder in the scratchpad (WORK below). Read `references/trail-schema.md` before writing trail.json and `references/maps.md` before routing maps.

## 1. Find out where the user is with this booklet

Three situations, and they change what the page can do. If the user hasn't said, ask once (it's their decision and you can't infer it):

| status | what the user has | page behaviour |
|---|---|---|
| `not-done` | nothing yet | answers page computes the code but can't verify it; it links to the booklet's submit site with the trail number (URN) |
| `code-only` | the confirmed final code | page checks the code; no per-line check/reveal |
| `complete` | every line's answer (from them, or from a page they filled in) | per-line Check / Reveal buttons, Check all, and the code check |

In elimination mode "answers" means which item each clue crosses off (`key: {"1": "todd-morden"}`) and the code is the survivor of each gallery (`code: {"suspects": "...", "evidence": "..."}`). The saved record holds the same thing in its `elim` field.

Do not solve clues or guess answers yourself, even when one looks easy. The answers come from plaques and signs on location; a confident wrong entry in the key would mislead the user on the day and spoil the fun of the ones they haven't done. Only put answers into `key` that the user gave you or that were saved on a page they filled in. A partial key is fine.

## 2. Read the booklet

```bash
python3 scripts/prepare_pdf.py booklet.pdf WORK        # 200 dpi pages, gridded previews, QR codes
```

Then read every page (Read tool on the PDF with `pages`, at most 20 per call; large PDFs need it). Transcribe faithfully in the booklet's own words; fix only obvious typos. Booklets number their boxes in reading order: a "Direction" box leads to the clue after it, so each clue screen gets the directions that precede it. Fact files, secret intel and similar asides go on the nearest clue screen. Clues whose movement is inside the clue text ("Slip left onto X Street…") have no separate directions; that's fine.

Things that are easy to get wrong, so check them deliberately:

- **The answer grid.** Count the boxes on each line and which ones are shaded/highlighted. Crop the grid at full resolution and look at it before writing `lines`. The shaded boxes decide the final code, so one slip breaks the whole answers page. `build_page.py` validates the count for column-style boxes and stops with a message if it doesn't add up.
- **Grid or elimination?** Some booklets have no answer grid. Each clue crosses one item off a suspect gallery or an evidence gallery, and the last one of each left standing is the answer. That's `"mode": "eliminate"` (see the schema). Note for each clue which gallery it crosses off from. The builder checks that each gallery loses exactly one fewer item than it has. Crop every portrait and evidence icon: the page shows them as tap-to-cross-off cards.
- **The final mechanism.** Work out how shaded letters become the answer and pick the `final.type` (see the schema): `columns` (cross letters off a box of columns, one survivor per column), `pool` (cross off a list, survivors in order), `highlighted` (the shaded letters themselves, in grid order, spell it), or `manual` (anything else; the user types the final answer).
- **The debrief page**: URN / trail reference, version, submit URL and help URL. `qr.json` has the decoded QR links.
- **References to the "back cover"** or an aid inside it (Roman numerals, a cipher): crop it and show it on that clue (`imgSmall: true`), or use the built-in `helper: "roman"` / `"cipher"`.

## 3. Images

Read crop boxes off `WORK/grid/g-NN.png` (the magenta lines are tenths of the page) and write `crops.json` as `{"name": [page, x0, y0, x1, y1]}` in page fractions. Then:

```bash
python3 scripts/prepare_pdf.py --crop WORK crops.json   # -> WORK/images/<name>.jpg
```

Look at the crops once (a contact sheet is quickest) and fix any that clip. Crop only what a clue needs: surveillance photos, the back cover the clue refers to, a fact-file photo. Skip the booklet's own start map when you are drawing real maps.

## 4. Write trail.json

Follow `references/trail-schema.md`. Give `id` a short stable slug (e.g. `bath-ghosts-trail`); it names the saved-answers record, so never change it once published.

## 5. Maps (on by default)

Follow `references/maps.md`: fetch OpenStreetMap data for the area, read the reference map, write a waypoint spec that follows each set of directions, check the overlay image, render. Every map gets a "Rough guide only" badge and the enlarged view repeats the caution. That is deliberate: the clue pins are estimates and the user asked for the caution to stay.

The data comes from `api.openstreetmap.org`. If a cloud session's network refuses it, call `get_environment` and propose adding that host (`update_environment`, or `create_environment` if the current one is the shared default). Don't add `overpass-api.de`: it is reachable in principle but drops connections through the proxy. If the user declines, build the page without maps and say so.

## 6. Build and check

```bash
python3 scripts/build_page.py WORK/trail.json --maps WORK/map/maps.json --out WORK/trail-page.html
node scripts/check_page.js WORK/trail-page.html WORK/shots
```

`build_page.py` embeds the images and maps, so the page works with no signal. It also refuses to build if the trail data is inconsistent: a highlight outside a line, a key the wrong length, a column box that wouldn't leave one survivor per column, or a key that doesn't reproduce `code`. Fix the data rather than the check. `check_page.js` screenshots three screens and reports script errors and sideways overflow. Look at the screenshots once, fix what's visibly wrong, and move on.

## 7. Publish

Publish with the Artifact tool. Put the file in the scratchpad, not the repo.

- `capabilities: {"db": {}, "user": {}}`. The page saves answers to `data/users/<viewer>/<trail id>` (private to the viewer) and falls back to the phone alone if that's unavailable.
- `icon: "map"`, and a one-line description.
- One artifact per booklet. To change one later, publish to the same URL; read it first if it was made in another conversation.

Tell the user the link, what status the page is in, and that it's private. If this environment has no Artifact tool, give the user the HTML file itself; it is self-contained and opens in any phone browser. Answers then save on that phone only. The page reproduces their own booklet for personal use, so keep it private and don't suggest sharing it publicly.

## 8. Later: adding answers or the code

When the user comes back with "my code was correct" or "here are my answers":

1. Get the page source: Artifact `read` with the URL saves it to a file.
2. Recover the data: `python3 scripts/extract_trail.py saved.html WORK2`. It writes trail.json (images included) and maps.json, so there's no need to re-read the PDF or redo maps.
3. If they want their own answers saved as the key, read them from the page's store: ArtifactData `get`, collection `data/users/me`, `doc_id` = the trail's `id`. Confirm the code those answers produce matches what they say was correct. The validator does this.
4. Set `key` / `code` / `status`, rebuild, and republish to the same URL. Saved answers carry over because the record id doesn't change.

## 9. Fixes from the field

If the user reports something on the ground differs (a missing plaque, a moved sign), add a `note` to that clue. Give it `fill` with the answer if they told you it, which puts a one-tap "Fill in" button on the clue. Keep the booklet text as it is.
