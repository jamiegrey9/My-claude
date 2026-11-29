#!/usr/bin/env python3
"""Real street maps for a trail, from OpenStreetMap data.

Subcommands (run in order):
  fetch  --bbox S,W,N,E --out DIR         download streets/parks/buildings -> DIR/osm.json
  ref    --osm DIR/osm.json                labelled reference map in tiles -> DIR/ref-*.png (pixel coords)
  find   --osm DIR/osm.json NAME [NAME2]   where a street/landmark is; with NAME2, where the two streets meet
  route  --osm DIR/osm.json --spec legs_spec.json --out DIR/legs.json
  check  --osm DIR/osm.json --legs DIR/legs.json --out DIR/check   overlay of every leg on the ref map
  render --osm DIR/osm.json --legs DIR/legs.json --out DIR/maps.json [--start-label Station]

All "px" coordinates are pixels on the FULL reference map (ref width 3000 by default, height printed
by `ref`). The ref tiles are cut from it and named ref-<x0>-<y0>.png, so add the tile's offset to a
pixel you read off a tile.

legs_spec.json:
{
  "legs": {
    "1": [ {"px":[2232,2008]}, {"px":[2195,2040]} ],                       first leg: start ... clue 1
    "2": [ {"px":[1988,1751], "street":"Stratton Street"}, {"pt_px":[2050,1702]} ],
    "3": [ {"junction":["Stratton Street","Berkeley Street"]}, ... ],
    "return": [ ..., {"px":[2232,2008]} ]
  }
}
Every leg after the first starts where the previous leg ended, so list only the waypoints after the
start. Waypoint kinds:
  {"px":[x,y]}                        snap to the nearest walkable point
  {"px":[x,y], "street":"Name"}       snap to the nearest point ON that street
  {"junction":["A","B"], "near_px":[x,y]}   where streets A and B meet (near_px picks among several)
  {"pt_px":[x,y]}                     exact spot, joined by a straight line (inside parks, mid-street pins)
Between two snapped waypoints the shortest walking route is used, so put a waypoint at every turn the
directions describe; otherwise the router may take a different shortcut.
"""
import argparse, glob, heapq, json, math, os, subprocess, sys, time, xml.etree.ElementTree as ET

REF_W = 3000

# ---------------------------------------------------------------- fetch
def cmd_fetch(a):
    S, W, N, E = map(float, a.bbox.split(','))
    os.makedirs(a.out, exist_ok=True)
    tiles = []
    lat = S
    while lat < N:
        lon = W
        while lon < E:
            tiles.append((lon, lat, min(lon + 0.005, E), min(lat + 0.0035, N))); lon += 0.005
        lat += 0.0035
    print(f'{len(tiles)} tiles')
    nodes, ways = {}, {}
    for i, (w, s, e, n) in enumerate(tiles):
        f = f'{a.out}/tile{i}.xml'
        if not os.path.exists(f) or os.path.getsize(f) < 200:
            for attempt in range(4):
                r = subprocess.run(['curl', '-s', '-m', '120', '-A', 'trail-map-builder/1.0', '-w', '%{http_code}', '-o', f,
                                    f'https://api.openstreetmap.org/api/0.6/map?bbox={w},{s},{e},{n}'], capture_output=True, text=True)
                if r.stdout.strip() == '200': break
                time.sleep(5 * (attempt + 1))
            else:
                sys.exit(f'tile {i} failed (HTTP {r.stdout.strip()}). If the proxy refused api.openstreetmap.org, network access is needed.')
        root = ET.parse(f).getroot()
        for nd in root.iter('node'):
            nodes[nd.get('id')] = (float(nd.get('lat')), float(nd.get('lon')), {t.get('k'): t.get('v') for t in nd.findall('tag')})
        for wy in root.iter('way'):
            ways[wy.get('id')] = ([x.get('ref') for x in wy.findall('nd')], {t.get('k'): t.get('v') for t in wy.findall('tag')})
        print(f'  tile {i+1}/{len(tiles)}', end='\r')
    keep = {}
    KT = ('highway', 'name', 'leisure', 'building', 'foot', 'access', 'area', 'landuse', 'amenity')
    for wid, (nd, t) in ways.items():
        if 'highway' in t or t.get('leisure') in ('park', 'garden') or 'building' in t or t.get('landuse') == 'grass':
            pts = [nodes[i][:2] for i in nd if i in nodes]
            if len(pts) >= 2: keep[wid] = {'nd': nd, 'pts': pts, 'tags': {k: v for k, v in t.items() if k in KT}}
    used = {n for w in keep.values() for n in w['nd']}
    json.dump({'bbox': [S, W, N, E], 'ways': keep,
               'nodes': {k: [v[0], v[1]] for k, v in nodes.items() if k in used},
               'pois': [{'name': v[2]['name'], 'lat': v[0], 'lon': v[1], 'kind': v[2].get('amenity') or v[2].get('shop') or v[2].get('tourism') or ''}
                        for v in nodes.values() if v[2].get('name')]},
              open(f'{a.out}/osm.json', 'w'))
    for f in glob.glob(f'{a.out}/tile*.xml'): os.remove(f)
    print(f'\nsaved {a.out}/osm.json: {len(keep)} ways')

# ---------------------------------------------------------------- shared geometry
class Geo:
    def __init__(self, path):
        d = json.load(open(path))
        self.S, self.W, self.N, self.E = d['bbox']; self.ways = d['ways']; self.nodes = d['nodes']; self.pois = d.get('pois', [])
        self.lat0 = (self.S + self.N) / 2
        self.kx = 111320 * math.cos(math.radians(self.lat0)); self.ky = 110540
        self.ref_h = int(REF_W * (self.N - self.S) * self.ky / ((self.E - self.W) * self.kx))
        self._graph()
    def xy(self, lat, lon): return ((lon - self.W) * self.kx, (self.N - lat) * self.ky)  # metres, y down
    def px2ll(self, x, y): return (self.N - y / self.ref_h * (self.N - self.S), self.W + x / REF_W * (self.E - self.W))
    def ll2px(self, lat, lon): return ((lon - self.W) / (self.E - self.W) * REF_W, (self.N - lat) / (self.N - self.S) * self.ref_h)
    def _graph(self):
        ROADS = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk', 'trunk_link', 'road'}
        self.G = {}
        for w in self.ways.values():
            t = w['tags']; h = t.get('highway')
            if not h or t.get('area') == 'yes' or t.get('foot') == 'no' or h in ('motorway', 'motorway_link', 'construction', 'proposed', 'corridor', 'elevator', 'bus_guideway'): continue
            if t.get('access') in ('private', 'no') and t.get('foot') not in ('yes', 'permissive', 'designated'): continue
            m = 1.0 if (h in ROADS or h == 'pedestrian' or t.get('name')) else (1.25 if h == 'service' else 1.5)
            nd = [n for n in w['nd'] if n in self.nodes]
            for p, q in zip(nd, nd[1:]):
                c = self.dist(p, q) * m
                self.G.setdefault(p, []).append((q, c)); self.G.setdefault(q, []).append((p, c))
        # keep only the largest connected walking network, so waypoints never snap to an isolated scrap of path
        seen, best = set(), set()
        for s in self.G:
            if s in seen: continue
            comp, stack = {s}, [s]
            while stack:
                u = stack.pop()
                for v, _ in self.G[u]:
                    if v not in comp: comp.add(v); stack.append(v)
            seen |= comp
            if len(comp) > len(best): best = comp
        self.G = {n: [(v, c) for v, c in e if v in best] for n, e in self.G.items() if n in best}
    def dist(self, a, b):
        ax, ay = self.xy(*self.nodes[a]); bx, by = self.xy(*self.nodes[b]); return math.hypot(ax - bx, ay - by)
    def named(self, name): return [w for w in self.ways.values() if w['tags'].get('name', '').lower() == name.lower() and 'highway' in w['tags']]
    def nearest(self, lat, lon, cands=None):
        px, py = self.xy(lat, lon); best = None
        for n in (cands if cands is not None else self.G):
            x, y = self.xy(*self.nodes[n]); d = (x - px) ** 2 + (y - py) ** 2
            if best is None or d < best[0]: best = (d, n)
        if best is None: raise SystemExit('no walkable node found')
        return best[1]
    def junction(self, a, b, near=None):
        na = {n for w in self.named(a) for n in w['nd']}; nb = {n for w in self.named(b) for n in w['nd']}
        s = [n for n in na & nb if n in self.G]
        if not s:
            # streets that almost touch: closest pair of nodes
            pa = [n for n in na if n in self.G]; pb = [n for n in nb if n in self.G]
            if not pa or not pb: raise SystemExit(f'no street called "{a if not pa else b}" (use `find`)')
            best = min(((self.dist(p, q), p) for p in pa for q in pb))
            s = [best[1]]
        if near and len(s) > 1:
            hx, hy = self.xy(*self.px2ll(*near))
            s.sort(key=lambda n: (self.xy(*self.nodes[n])[0] - hx) ** 2 + (self.xy(*self.nodes[n])[1] - hy) ** 2)
        return s[0]
    def route(self, a, b):
        D = {a: 0}; prev = {}; pq = [(0, a)]
        while pq:
            c, u = heapq.heappop(pq)
            if u == b: break
            if c > D[u]: continue
            for v, w in self.G.get(u, []):
                nc = c + w
                if nc < D.get(v, 1e18): D[v] = nc; prev[v] = u; heapq.heappush(pq, (nc, v))
        if b not in D: raise SystemExit('two waypoints are not connected by any walkable path; add a pt_px waypoint')
        path = [b]
        while path[-1] != a: path.append(prev[path[-1]])
        return path[::-1]

def font(size, bold=False):
    from PIL import ImageFont
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else '')]:
        if os.path.exists(p): return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def draw_base(g):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (REF_W, g.ref_h), 'white'); dr = ImageDraw.Draw(im)
    P = lambda p: g.ll2px(*p)
    for w in g.ways.values():
        t = w['tags']; pts = [P(p) for p in w['pts']]
        if t.get('leisure') in ('park', 'garden') or t.get('landuse') == 'grass': dr.polygon(pts, fill=(200, 235, 200))
        elif 'building' in t: dr.polygon(pts, fill=(232, 232, 232))
    for w in g.ways.values():
        t = w['tags']; pts = [P(p) for p in w['pts']]; h = t.get('highway')
        if h and t.get('area') != 'yes':
            if h in ('footway', 'pedestrian', 'path', 'steps', 'corridor'): dr.line(pts, fill=(220, 120, 60), width=2)
            elif h == 'service': dr.line(pts, fill=(150, 150, 150), width=3)
            else: dr.line(pts, fill=(60, 60, 60), width=5)
    f = font(16); done = set()
    for w in g.ways.values():
        t = w['tags']
        if t.get('highway') and t.get('name') and t['name'] not in done:
            x, y = P(w['pts'][len(w['pts']) // 2]); dr.text((x, y), t['name'], fill=(0, 0, 200), font=f); done.add(t['name'])
    return im

def save_tiles(im, prefix, grid=True):
    from PIL import ImageDraw
    if grid:
        dr = ImageDraw.Draw(im); f = font(14)
        for x in range(0, im.width, 100):
            dr.line([(x, 0), (x, im.height)], fill=(255, 0, 200) if x % 500 == 0 else (255, 190, 235), width=1)
        for y in range(0, im.height, 100):
            dr.line([(0, y), (im.width, y)], fill=(255, 0, 200) if y % 500 == 0 else (255, 190, 235), width=1)
        for x in range(0, im.width, 100):
            for y in range(0, im.height, 500): dr.text((x + 2, y + 2), f'{x},{y}', fill=(200, 0, 150), font=f)
    out = []
    for y0 in range(0, im.height, 1400):
        for x0 in range(0, im.width, 1500):
            p = f'{prefix}-{x0}-{y0}.png'; im.crop((x0, y0, min(x0 + 1500, im.width), min(y0 + 1400, im.height))).save(p); out.append(p)
    return out

def cmd_ref(a):
    g = Geo(a.osm); im = draw_base(g)
    out = save_tiles(im, os.path.join(os.path.dirname(a.osm), 'ref'))
    print(f'reference map {REF_W}x{g.ref_h}px; tiles (name = x offset, y offset):'); [print(' ', p) for p in out]

def cmd_find(a):
    g = Geo(a.osm)
    if a.name2:
        n = g.junction(a.name, a.name2); x, y = g.ll2px(*g.nodes[n]); print(f'{a.name} / {a.name2}: px [{x:.0f},{y:.0f}]'); return
    q = a.name.lower(); seen = 0
    for w in g.ways.values():
        nm = w['tags'].get('name', '')
        if q in nm.lower():
            p0 = g.ll2px(*w['pts'][0]); p1 = g.ll2px(*w['pts'][-1])
            kind = w['tags'].get('highway') or ('building' if 'building' in w['tags'] else w['tags'].get('leisure', ''))
            print(f'way  {nm} ({kind}): px [{p0[0]:.0f},{p0[1]:.0f}] -> [{p1[0]:.0f},{p1[1]:.0f}]'); seen += 1
    for p in g.pois:
        if q in p['name'].lower():
            x, y = g.ll2px(p['lat'], p['lon']); print(f'poi  {p["name"]} ({p["kind"]}): px [{x:.0f},{y:.0f}]'); seen += 1
    if not seen: print('nothing found')

# ---------------------------------------------------------------- route
def cmd_route(a):
    g = Geo(a.osm); spec = json.load(open(a.spec))['legs']
    def street_nodes(name):
        s = [n for w in g.named(name) for n in w['nd'] if n in g.G]
        if not s: raise SystemExit(f'no street "{name}" (use `find`)')
        return s
    def resolve(w):
        if 'pt_px' in w: return ('pt',) + g.px2ll(*w['pt_px'])
        if 'junction' in w: return g.junction(*w['junction'], near=w.get('near_px'))
        if 'px' in w: return g.nearest(*g.px2ll(*w['px']), street_nodes(w['street']) if w.get('street') else None)
        if 'latlon' in w: return g.nearest(*w['latlon'])
        raise SystemExit(f'bad waypoint {w}')
    coord = lambda w: list(w[1:]) if isinstance(w, tuple) else g.nodes[w]
    def order(k): return (1, 0) if k == 'return' else (0, int(k))
    out = {}; prev = None
    for k in sorted(spec, key=order):
        wps = [resolve(w) for w in spec[k]]
        if prev is not None: wps = [prev] + wps
        if len(wps) < 2: raise SystemExit(f'leg {k} needs a start and an end')
        path = [coord(wps[0])]
        for p, q in zip(wps, wps[1:]):
            if p == q: continue
            if isinstance(p, tuple) or isinstance(q, tuple): path.append(coord(q))
            else: path += [g.nodes[n] for n in g.route(p, q)[1:]]
        out[k] = path; prev = wps[-1]
        m = sum(math.hypot(*(lambda a, b: (a[0] - b[0], a[1] - b[1]))(g.xy(*u), g.xy(*v))) for u, v in zip(path, path[1:]))
        print(f'leg {k}: {m:.0f} m')
    json.dump({'legs': out}, open(a.out, 'w')); print(f'saved {a.out}')

def cmd_check(a):
    from PIL import ImageDraw
    g = Geo(a.osm); legs = json.load(open(a.legs))['legs']
    im = draw_base(g); dr = ImageDraw.Draw(im); f = font(26, True)
    cols = [(220, 0, 0), (0, 140, 0), (0, 0, 220), (200, 0, 200), (0, 150, 150), (230, 120, 0)]
    xs, ys = [], []
    for i, (k, pts) in enumerate(legs.items()):
        c = cols[i % len(cols)]; P = [g.ll2px(*p) for p in pts]; xs += [p[0] for p in P]; ys += [p[1] for p in P]
        dr.line(P, fill=c, width=7); x, y = P[-1]; dr.ellipse((x - 10, y - 10, x + 10, y + 10), fill=c); dr.text((x + 12, y - 14), str(k), fill=c, font=f)
    x0, y0 = max(0, min(xs) - 150), max(0, min(ys) - 150); x1, y1 = min(REF_W, max(xs) + 150), min(g.ref_h, max(ys) + 150)
    im = im.crop((int(x0), int(y0), int(x1), int(y1)))
    if im.width > 1600 or im.height > 1600: im.thumbnail((1600, 1600))
    im.save(a.out + '.png'); print(f'saved {a.out}.png (crop offset {x0:.0f},{y0:.0f}; scaled to {im.size})')

# ---------------------------------------------------------------- render
RW = {'primary': 11, 'trunk': 11, 'secondary': 10, 'tertiary': 8, 'primary_link': 8, 'secondary_link': 8, 'tertiary_link': 7, 'trunk_link': 8,
      'residential': 6.5, 'unclassified': 6.5, 'living_street': 6, 'road': 6, 'pedestrian': 5, 'service': 4}
FOOT = {'footway', 'path', 'steps', 'cycleway', 'track'}

def cmd_render(a):
    g = Geo(a.osm); legs = json.load(open(a.legs))['legs']
    PW = []
    for w in g.ways.values():
        pts = [g.xy(*p) for p in w['pts']]; xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        PW.append((w['tags'], pts, (min(xs), min(ys), max(xs), max(ys))))
    keys = sorted(legs, key=lambda k: (1, 0) if k == 'return' else (0, int(k)))
    first = keys[0]
    maps = {}
    for k in keys:
        sl = a.start_label if k == first else (f'Clue {keys[keys.index(k) - 1]}' if True else '')
        el = a.end_label if k == 'return' else str(k)
        maps[k] = render_one(g, PW, k, route=legs[k], start_label=sl, end_label=el)
    maps['all'] = render_one(g, PW, 'all', all_legs={k: legs[k] for k in keys}, buildings=False, minext=400, start_label=a.overview_label)
    json.dump(maps, open(a.out, 'w'))
    print(f'saved {a.out}: {len(maps)} maps, {sum(len(v) for v in maps.values())//1024} KB')

def render_one(g, PW, key, route=None, start_label=None, end_label=None, all_legs=None, minext=240, buildings=True):
    f = lambda v: f'{v:.0f}'
    pstr = lambda pts: ' '.join(f'{f(x)},{f(y)}' for x, y in pts)
    plen = lambda pts: sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))
    R = [g.xy(*p) for p in route] if route else [g.xy(*p) for k in all_legs for p in all_legs[k]]
    xs = [p[0] for p in R]; ys = [p[1] for p in R]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    w = x1 - x0; h = y1 - y0; pad = max(55, 0.18 * max(w, h))
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad; w = x1 - x0; h = y1 - y0
    if w < minext: d = (minext - w) / 2; x0 -= d; x1 += d; w = minext
    if h < minext * 0.75: d = (minext * 0.75 - h) / 2; y0 -= d; y1 += d; h = minext * 0.75
    if w / h > 1.45: d = (w / 1.45 - h) / 2; y0 -= d; y1 += d; h = w / 1.45
    if w / h < 0.8: d = (h * 0.8 - w) / 2; x0 -= d; x1 += d; w = h * 0.8
    U = w / 360
    inb = lambda b, m=0: not (b[2] < x0 - m or b[0] > x1 + m or b[3] < y0 - m or b[1] > y1 + m)
    parks, blds, foots, roads, cases, labels, defs = [], [], [], [], [], [], []
    named = {}
    for t, pts, b in PW:
        if not inb(b, 20): continue
        if t.get('leisure') in ('park', 'garden') or t.get('landuse') == 'grass': parks.append(f'<path d="M{pstr(pts)}Z"/>')
        elif 'building' in t:
            if buildings: blds.append(f'<path d="M{pstr(pts)}Z"/>')
        elif 'highway' in t and t.get('area') != 'yes':
            hw = t['highway']
            if hw in RW:
                rw = RW[hw] * (1 if buildings else 1.6)
                cases.append(f'<path d="M{pstr(pts)}" stroke-width="{rw + 2.2 * U:.1f}"/>'); roads.append(f'<path d="M{pstr(pts)}" stroke-width="{rw:.1f}"/>')
                if t.get('name'):
                    vis = [p for p in pts if x0 + 8 * U <= p[0] <= x1 - 8 * U and y0 + 8 * U <= p[1] <= y1 - 8 * U]
                    ln = plen(vis) if len(vis) > 1 else 0
                    if ln > named.get(t['name'], (0,))[0]: named[t['name']] = (ln, vis)
            elif hw in FOOT and buildings: foots.append(f'<path d="M{pstr(pts)}"/>')
    fs = 10.5 * U
    for i, (nm, (ln, vis)) in enumerate(sorted(named.items(), key=lambda kv: -kv[1][0])):
        if ln < len(nm) * fs * 0.56 + fs or len(labels) >= 12: continue
        if vis[-1][0] < vis[0][0]: vis = vis[::-1]
        pid = f's{key}_{i}'
        defs.append(f'<path id="{pid}" d="M{pstr(vis)}"/>')
        nm_e = nm.replace('&', '&amp;').replace('<', '&lt;').replace("'", '&#39;')
        labels.append(f'<text><textPath href="#{pid}" startOffset="50%">{nm_e}</textPath></text>')
    arrows = []
    def chevrons(P, step):
        acc = step * 0.6
        for a_, b_ in zip(P, P[1:]):
            seg = math.hypot(b_[0] - a_[0], b_[1] - a_[1])
            if seg == 0: continue
            dpos = acc
            while dpos < seg:
                x = a_[0] + (b_[0] - a_[0]) * dpos / seg; y = a_[1] + (b_[1] - a_[1]) * dpos / seg
                ang = math.degrees(math.atan2(b_[1] - a_[1], b_[0] - a_[0]))
                arrows.append(f'<use href="#chev" transform="translate({x:.0f},{y:.0f}) rotate({ang:.0f}) scale({U:.3f})"/>'); dpos += step
            acc = dpos - seg
    esc = lambda s: str(s).replace('&', '&amp;').replace('<', '&lt;')
    o = [f'<svg class="map" viewBox="{x0:.0f} {y0:.0f} {w:.0f} {h:.0f}" xmlns="http://www.w3.org/2000/svg" role="img" font-size="{fs:.1f}">',
         '<defs><path id="chev" d="M-3.2,-4.2 L4.2,0 L-3.2,4.2 L-1.2,0Z" class="m-chev"/>' + ''.join(defs) + '</defs>',
         f'<rect class="m-bg" x="{x0:.0f}" y="{y0:.0f}" width="{w:.0f}" height="{h:.0f}"/>',
         '<g class="m-park">' + ''.join(parks) + '</g>', '<g class="m-bldg">' + ''.join(blds) + '</g>',
         f'<g class="m-foot" stroke-width="{1.1 * U:.2f}">' + ''.join(foots) + '</g>',
         '<g class="m-case">' + ''.join(cases) + '</g>', '<g class="m-road">' + ''.join(roads) + '</g>',
         f'<g class="m-label" stroke-width="{3 * U:.1f}">' + ''.join(labels) + '</g>']
    if route:
        rd = pstr(R)
        o.append(f'<path class="m-rcase" d="M{rd}" stroke-width="{10 * U:.1f}"/><path class="m-route" d="M{rd}" stroke-width="{6.5 * U:.1f}"/>')
        chevrons(R, 30 * U); o.append('<g>' + ''.join(arrows) + '</g>')
        sx, sy = R[0]; ex, ey = R[-1]
        o.append(f'<circle class="m-start" cx="{sx:.0f}" cy="{sy:.0f}" r="{6 * U:.1f}" stroke-width="{2.5 * U:.1f}"/>')
        o.append(f'<g transform="translate({ex:.0f},{ey:.0f}) scale({U:.3f})"><circle class="m-pin" r="11" stroke-width="2.5"/><text class="m-pintxt" y="4.2" font-size="{11.5 if len(end_label) < 3 else 8}">{esc(end_label)}</text></g>')
        if start_label: o.append(f'<text class="m-stxt" x="{sx:.0f}" y="{sy - 10 * U:.0f}" stroke-width="{3 * U:.1f}">{esc(start_label)}</text>')
    else:
        for k in all_legs:
            P = [g.xy(*p) for p in all_legs[k]]
            o.append(f'<path class="m-rcase" d="M{pstr(P)}" stroke-width="{7 * U:.1f}"/><path class="m-route" d="M{pstr(P)}" stroke-width="{4 * U:.1f}"/>')
        for k in all_legs:
            if k == 'return': continue
            ex, ey = g.xy(*all_legs[k][-1])
            o.append(f'<g transform="translate({ex:.0f},{ey:.0f}) scale({U:.3f})"><circle class="m-pin" r="8.5" stroke-width="2"/><text class="m-pintxt" y="3.4" font-size="9">{esc(k)}</text></g>')
        sx, sy = g.xy(*all_legs[next(iter(all_legs))][0])
        o.append(f'<circle class="m-start" cx="{sx:.0f}" cy="{sy:.0f}" r="{6 * U:.1f}" stroke-width="{2.5 * U:.1f}"/><text class="m-stxt" x="{sx:.0f}" y="{sy + 16 * U:.0f}" stroke-width="{3 * U:.1f}">{esc(start_label or "Start")}</text>')
    nx, ny = x1 - 16 * U, y0 + 18 * U
    o.append(f'<g transform="translate({nx:.0f},{ny:.0f}) scale({U:.3f})" class="m-ui"><path d="M0,-11 L6,6 L0,2 L-6,6Z"/><text y="18" font-size="9">N</text></g>')
    sb = 50 if w < 500 else (100 if w < 1200 else 250)
    bx, by = x0 + 12 * U, y1 - 12 * U
    o.append(f'<g class="m-ui"><path d="M{bx:.0f},{by:.0f} h{sb}" stroke-width="{2.5 * U:.1f}" class="m-sb"/><text x="{bx + sb + 5 * U:.0f}" y="{by + 3.5 * U:.0f}" font-size="{9 * U:.1f}" class="m-sbt">{sb} m</text></g>')
    o.append('</svg>')
    return ''.join(o)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
    p = sp.add_parser('fetch'); p.add_argument('--bbox', required=True); p.add_argument('--out', required=True)
    p = sp.add_parser('ref'); p.add_argument('--osm', required=True)
    p = sp.add_parser('find'); p.add_argument('--osm', required=True); p.add_argument('name'); p.add_argument('name2', nargs='?')
    p = sp.add_parser('route'); p.add_argument('--osm', required=True); p.add_argument('--spec', required=True); p.add_argument('--out', required=True)
    p = sp.add_parser('check'); p.add_argument('--osm', required=True); p.add_argument('--legs', required=True); p.add_argument('--out', required=True)
    p = sp.add_parser('render'); p.add_argument('--osm', required=True); p.add_argument('--legs', required=True); p.add_argument('--out', required=True)
    p.add_argument('--start-label', default='Start'); p.add_argument('--end-label', default='End'); p.add_argument('--overview-label', default='Start / finish')
    a = ap.parse_args()
    {'fetch': cmd_fetch, 'ref': cmd_ref, 'find': cmd_find, 'route': cmd_route, 'check': cmd_check, 'render': cmd_render}[a.cmd](a)
