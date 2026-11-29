#!/usr/bin/env python3
"""Pull trail.json and maps.json back out of a page built by build_page.py.

usage: extract_trail.py page.html OUTDIR

Use it to update a published page later (add the answer key, fix a clue) without
re-reading the PDF: read the artifact (Artifact action "read" saves the page to a file),
extract, edit OUTDIR/trail.json, rebuild with build_page.py --maps OUTDIR/maps.json.
Images stay embedded as data: URIs inside trail.json, which build_page.py accepts as-is.
"""
import json, os, sys

def grab(src, start, end):
    i = src.index(start) + len(start); j = src.index(end, i)
    return json.loads(src[i:j].strip().rstrip(';'))

src = open(sys.argv[1]).read(); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
trail = grab(src, 'const TRAIL = ', '\nconst MAPS = ')
maps = grab(src, 'const MAPS = ', '\nconst IMG = ')
json.dump(trail, open(f'{out}/trail.json', 'w'), ensure_ascii=False, indent=1)
json.dump(maps, open(f'{out}/maps.json', 'w'))
print(f'{out}/trail.json ({len(trail["clues"])} clues, status {trail.get("status")}), {out}/maps.json ({len(maps)} maps)')
