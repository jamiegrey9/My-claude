# Route maps

Each clue screen gets a map of the walk from the previous clue (or the start), drawn on real
OpenStreetMap streets. There's also a whole-route overview and the walk back. The maps are a rough
guide. Routes follow the streets the directions name, but clue pins are estimated from wording like
"by a bus stop along here", so every map carries a "Rough guide only" badge.

All commands are `python3 scripts/osm_tools.py <cmd> ...`; the docstring at the top of that file has
the full argument list.

## 1. Fetch the area

Work out a bounding box (south, west, north, east in decimal degrees) that covers the start and every
street named in the directions, plus a margin of about 150 m. You know the town well enough to
estimate it. If a later `find` can't see a street, widen the box and fetch again.

```bash
python3 scripts/osm_tools.py fetch --bbox 51.5040,-0.1565,51.5145,-0.1380 --out WORK/map
```

It downloads in small tiles from api.openstreetmap.org (12 tiles for central Mayfair, about 1 km
square) and saves `WORK/map/osm.json`. Keep the box to the trail: each extra tile costs time and
bandwidth on a shared, volunteer-run service.

## 2. Read the reference map

```bash
python3 scripts/osm_tools.py ref --osm WORK/map/osm.json
```

This draws the area 3000 px wide, with street names in blue, footpaths in orange, parks green and a
magenta grid every 100 px. Every 500 px it's labelled with the full-map coordinates. The map is saved
as tiles named `ref-<x offset>-<y offset>.png`, so a point at (300, 200) on `ref-1500-1400.png` is
px (1800, 1600). View the tiles and trace the route with your finger, so to speak, before writing
anything.

`find` saves squinting:
```bash
python3 scripts/osm_tools.py find --osm WORK/map/osm.json "Lansdowne Row"                # where a street, building or POI is
python3 scripts/osm_tools.py find --osm WORK/map/osm.json "Stratton Street" "Berkeley Street"   # where two streets meet
```
POIs (pubs, churches, libraries, shops with names) help place clue pins: "outside the Connaught"
means a pin at the Connaught.

## 3. Write legs_spec.json

One leg per clue, keyed by clue number, plus `"return"` for the walk back. The first leg starts at
its first waypoint, and every later leg starts where the previous one ended, so list only what comes
after. The last waypoint of a leg is that clue's pin.

```json
{"legs": {
  "1": [ {"px": [2232, 2008]}, {"px": [2195, 2040]} ],
  "2": [ {"px": [1988, 1751], "street": "Stratton Street"}, {"pt_px": [2050, 1702]} ],
  "3": [ {"junction": ["Stratton Street", "Berkeley Street"]}, {"px": [2009, 1478], "street": "Lansdowne Row"} ],
  "5": [ {"pt_px": [1730, 1268]} ],
  "return": [ {"junction": ["Half Moon Street", "Curzon Street"]}, {"junction": ["Half Moon Street", "Piccadilly"], "near_px": [1935, 2220]}, {"px": [2232, 1994]} ]
}}
```

Waypoint kinds:
- `{"px": [x, y]}`: the nearest walkable point.
- `{"px": [x, y], "street": "Name"}`: the nearest point on that named street. Use this when two streets are close together.
- `{"junction": ["A", "B"], "near_px": [x, y]}`: where A meets B; `near_px` chooses when they meet more than once.
- `{"pt_px": [x, y]}`: an exact spot joined by a straight line. Use it for pins midway along a street, and for walking across a park or square where the paths aren't mapped.

Between two snapped waypoints the router takes the shortest walk, so **put a waypoint at every turn
the directions describe** ("turn left into X", "at the end, right"). If you skip one, the router may
take a shortcut the booklet doesn't. Read the directions against the reference map literally: in
Mayfair, "follow the road as it turns right" was the bend at the top of Stratton Street, and "the
entrance to a Row" was a diagonal alley that only made sense on the map.

Placing pins: use what the clue says (a building, a corner, "before reaching X Place"); if it gives
nothing, put the pin where the directions stop. Keep a list of pins you were unsure of and tell the user.

## 4. Route, check, fix

```bash
python3 scripts/osm_tools.py route --osm WORK/map/osm.json --spec WORK/legs_spec.json --out WORK/map/legs.json
python3 scripts/osm_tools.py check --osm WORK/map/osm.json --legs WORK/map/legs.json --out WORK/map/check
```

`route` prints each leg's length: a leg several times longer than its neighbours usually means a
detour round a block or park, so look at it. `check.png` shows every leg in colour, numbered at its
pin. Compare each leg with its directions and fix the spec. The usual fixes are a missing turn
waypoint, a snap to the wrong street (add `"street"`), or a park crossing that went round the
outside (use `pt_px`). One or two passes is normal.

## 5. Render

```bash
python3 scripts/osm_tools.py render --osm WORK/map/osm.json --legs WORK/map/legs.json --out WORK/map/maps.json \
    --start-label "Station" --end-label "End" --overview-label "Start / finish"
```

`--start-label` is the first map's start dot (match `start.short` in trail.json); `--end-label`
is the pin text on the return map (2 to 3 characters fit). Output is about 30-70 KB per map and
under 1 MB in total, which embeds comfortably. The page styles the maps for light and dark mode and
adds the caution badge, the "tap to enlarge" view and the OpenStreetMap credit (the data licence
requires the credit, so keep it).
