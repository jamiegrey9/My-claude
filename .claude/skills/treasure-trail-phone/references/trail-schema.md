# trail.json

One JSON file holds everything the page shows. All text is plain text (the page escapes it); write
the booklet's own words. Fields marked optional can be left out.

```jsonc
{
  "id": "harbour-trail",                 // stable slug; names the saved-answers record. Never change after publishing.
  "title": "Mayfair Secret Box Trail",   // browser/gallery title: 2-4 words, a name not a sentence
  "short": "Mayfair · Secret Box",       // small header text on non-clue screens

  "hero": { "eyebrow": "Spy mission · Mayfair, London", "title": "The Agent's", "titleEm": "Secret Box", "sub": "Embassies & Squares" },
  "story": ["paragraph", "paragraph"],                         // optional: the booklet's intro story
  "stats": [ {"v": "2.5", "l": "miles"}, {"v": "~2", "l": "hours"}, {"v": "Step-free", "l": "wheelchair & pushchair"} ],
  "start": { "name": "Green Park station", "detail": "Stratton Street exit (W1 8LR) ...", "short": "Station" },
                                                               // "short" labels the first map's start dot and map title
  "briefing": [ {"k": "fact",  "h": "Mission briefing", "p": ["..."]},
                {"k": "intel", "h": "Safe zones",       "p": ["..."]} ],   // optional notes on the briefing screen
  "helpUrl": "https://www.treasuretrails.co.uk/pages/clue-help",          // optional
  "term": { "grid": "Mission Answer Grid", "box": "Combination Box", "code": "code" },  // the booklet's names for things

  "lines": {                              // the answer grid, keyed by line number as a string
    "1": { "len": 2, "hl": [2] },         // len = boxes; hl = 1-based positions of shaded boxes
    "6": { "len": 2, "hl": [2], "numeric": true }   // numeric: phone shows the number keypad
  },

  "clues": [
    {
      "n": 1,                             // clue number as printed
      "lines": [1],                       // optional; grid lines this clue fills (default [n])
      "route": ["direction paragraph", "..."],   // optional: the Direction box(es) leading here
      "text": ["clue paragraph", "..."],
      "img": "combo", "cap": "Back cover: the Combination Box", "imgSmall": true,   // optional image (name from "images")
      "helper": "roman",                  // optional: "roman" | "cipher" | {"h": "...", "p": ["..."], "img": "name"}
      "aside": {"k": "fact", "h": "Fact File", "p": ["..."], "img": "eagle", "cap": "..."},  // optional; or a list of them
      "note": {"h": "Field note", "p": "The plaque is missing ... the answer is OWL.", "fill": "OWL"}  // optional, user-supplied
    }
  ],

  "finish": {
    "screenTitle": "Mission complete", "eyebrow": "All 18 clues gathered", "title": "Mission", "titleEm": "success!",
    "text": ["the booklet's success paragraph"],
    "returnTitle": "Back to Green Park", "route": ["return directions"],   // optional
    "button": "Crack the code"
  },

  "final": { ... },                       // how shaded letters become the answer, see below
  "debrief": {
    "title": "Mission debrief",
    "instructions": "The four characters left in the box, in order: 1st column, 2nd, 3rd, 4th.",
    "submitUrl": "https://www.treasuretrails.co.uk/pages/submit-an-answer",   // from the QR code
    "urn": "0123456789", "version": "1"
  },

  "status": "not-done | code-only | complete",
  "code": "7KQ2",                         // only when the user has confirmed it
  "key": { "1": "AB", "2": "LIGHTHOUSE" }, // only answers the user gave or saved; partial is fine
  "successText": "opens the secret box. Mission complete, Agents.",  // shown after "Correct! CODE "

  "images": { "combo": "images/combo.jpg", "horses": "images/horses.jpg" }   // paths relative to trail.json
}
```

## final types

**columns**: a box of characters in columns. Each shaded letter crosses off its match, and one
survivor per column, read left to right, is the code. List each column top to bottom:

```json
"final": {"type": "columns", "name": "Combination Box",
          "columns": [["7","2","X","9"], ["K","A","M","E"], ["Q","4","R","T"], ["2","S","B","N"]]}
```
Check: characters in the box minus shaded boxes in the grid = number of columns. The builder enforces this.

**pool**: one list of characters. The shaded letters cross off matches, and the survivors in list order
are the answer. Give `"length"` = how many survive.
```json
"final": {"type": "pool", "name": "Letter Wheel", "pool": ["A","B","..."], "length": 5}
```

**highlighted**: the shaded letters themselves, read in grid order (line 1 first, left to right), are the answer.
```json
"final": {"type": "highlighted", "name": "Shaded letters"}
```

**manual**: anything the page can't compute (an anagram, a location, a sum). The answers page gets
a text box for the final answer, and `code` (if known) is checked against what's typed.
```json
"final": {"type": "manual", "label": "Where is the treasure hidden?"}
```

If the booklet's mechanism is a near miss for one of these (for example, letters crossed off a
grid rather than columns), use the closest automatic type only if it computes the same answer;
otherwise use `manual` and put the booklet's instructions in `debrief.instructions`.

## Elimination booklets (`"mode": "eliminate"`)

For "whodunnit" trails with a suspect gallery and an evidence gallery and no answer grid. Leave out
`lines` and `final`. Add `galleries`, and give every clue an `elim` naming the gallery it crosses off from:

```jsonc
"mode": "eliminate",
"galleries": [
  {"id": "suspects", "name": "Suspect Gallery", "single": "suspect", "answerLabel": "Culprit",
   "items": [{"id": "ann-example", "label": "Ann Example", "img": "s1"}]},
  {"id": "evidence", "name": "Evidence Gallery", "single": "piece of evidence", "answerLabel": "Evidence",
   "items": [{"id": "e1234", "label": "1234", "sub": "Spanner", "img": "e1"}]}
],
"clues": [ {"n": 1, "elim": "suspects", "route": ["..."], "text": ["..."]} ],
"key":  {"1": "ann-example"},                        // which item each clue rules out (only when known)
"code": {"suspects": "bob-sample", "evidence": "e5678"}   // the survivors (only when confirmed)
```

Each clue screen shows that clue's gallery as tap-to-cross-off cards and a free "What you found" box.
The answers page shows both galleries, a clue-by-clue list, and the culprit and evidence once only one
of each is left. The builder checks that the clues cross off exactly (items - 1) from each gallery, and
that a full key leaves the coded survivors.

**Treasure-map booklets** ("cross places off the map until one is left") are elimination booklets with
a single gallery of text-only items (no `img` on the items). Give the gallery `img` (a crop of the
booklet's map), `imgLabel` and `cap`, and the page shows a "Show the treasure map" toggle above the
cards. `code` is then `{"places": "<id of the place>"}`.

When a clue doesn't say which gallery it crosses off from, work it out from the counts: each gallery
loses (items - 1), so once the other clues are assigned, the leftover tells you. The builder checks
that the total number of clues matches.
