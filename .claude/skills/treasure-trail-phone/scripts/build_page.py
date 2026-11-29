#!/usr/bin/env python3
"""Build the phone page from trail.json (+ optional maps.json).

usage: build_page.py trail.json --out page.html [--maps maps.json] [--images DIR]

- trail.json "images" maps an image name to a file path (relative to trail.json
  or --images DIR); each is embedded as a data: URI so the page works offline.
- maps.json (from osm_tools.py render) is optional; without it the page has no maps.
"""
import argparse, base64, json, mimetypes, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.join(HERE, '..', 'assets', 'page_template.html')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('trail'); ap.add_argument('--out', required=True)
    ap.add_argument('--maps'); ap.add_argument('--images')
    a = ap.parse_args()
    trail = json.load(open(a.trail))
    base = a.images or os.path.dirname(os.path.abspath(a.trail))
    errs = validate(trail)
    if errs:
        print('trail.json problems:\n  - ' + '\n  - '.join(errs)); sys.exit(1)
    imgs = {}
    for name, path in (trail.get('images') or {}).items():
        if path.startswith('data:'): imgs[name] = path; continue
        p = path if os.path.isabs(path) else os.path.join(base, path)
        mt = mimetypes.guess_type(p)[0] or 'image/jpeg'
        imgs[name] = f'data:{mt};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
    trail['images'] = imgs
    maps = json.load(open(a.maps)) if a.maps else {}
    t = open(TEMPLATE).read()
    safe = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
    t = t.replace('{{TITLE}}', esc(trail.get('title', 'Treasure Trail')))
    t = t.replace('/*__TRAIL__*/null', safe(trail)).replace('/*__MAPS__*/{}', safe(maps))
    open(a.out, 'w').write(t)
    print(f'wrote {a.out} ({len(t)//1024} KB, {len(trail["clues"])} clues, {len(maps)} maps, {len(imgs)} images)')

def esc(s): return s.replace('&', '&amp;').replace('<', '&lt;')

def validate(t):
    e = []
    for k in ('id', 'title', 'lines', 'clues'):
        if k not in t: e.append(f'missing "{k}"')
    if e: return e
    lines = t['lines']; key = t.get('key') or {}
    hl_total = 0
    for l, v in lines.items():
        if any(p < 1 or p > v['len'] for p in v.get('hl', [])): e.append(f'line {l}: highlight outside 1..{v["len"]}')
        hl_total += len(v.get('hl', []))
        if l in key:
            ans = ''.join(ch for ch in key[l].upper() if ch.isalnum())
            if len(ans) != v['len']: e.append(f'key line {l} "{key[l]}" has {len(ans)} chars, grid has {v["len"]}')
    for c in t['clues']:
        for l in c.get('lines', [c['n']]):
            if str(l) not in lines: e.append(f'clue {c["n"]} points at grid line {l}, which is not in "lines"')
        for k in ('img',):
            if c.get(k) and c[k] not in (t.get('images') or {}): e.append(f'clue {c["n"]} image "{c[k]}" not in "images"')
    f = t.get('final') or {}
    if f.get('type') == 'columns':
        chars = [ch for col in f['columns'] for ch in col]
        left = len(chars) - hl_total
        if left != len(f['columns']): e.append(f'columns box has {len(chars)} chars and {hl_total} green boxes: {left} would remain, expected one per column ({len(f["columns"])}). Re-check the grid highlights.')
    if key and t.get('code') and f.get('type') in ('columns', 'pool', 'highlighted'):
        # verify the key reproduces the code
        g = []
        for l in sorted(lines, key=int):
            ans = ''.join(ch for ch in key.get(l, '').upper() if ch.isalnum())
            g += [ans[p-1] if len(ans) >= p else '' for p in lines[l].get('hl', [])]
        if f['type'] == 'highlighted': code = ''.join(g)
        else:
            crossed = set(g)
            if f['type'] == 'columns': code = ''.join(([c for c in col if c not in crossed] + [''])[0] if len([c for c in col if c not in crossed]) == 1 else '?' for col in f['columns'])
            else: code = ''.join(c for c in f['pool'] if c not in crossed)
        want = ''.join(ch for ch in t['code'].upper() if ch.isalnum())
        if code != want: e.append(f'key gives code "{code}" but "code" is "{want}"')
    return e

if __name__ == '__main__': main()
