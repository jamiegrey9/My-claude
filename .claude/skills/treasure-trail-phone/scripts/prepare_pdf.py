#!/usr/bin/env python3
"""Render a trail booklet PDF for reading and cropping.

usage:
  prepare_pdf.py booklet.pdf WORKDIR            # render pages + decode QR codes
  prepare_pdf.py --crop WORKDIR crops.json      # cut images out of the rendered pages

Render step writes:
  WORKDIR/pages/h-NN.png    200 dpi pages (source for crops)
  WORKDIR/grid/g-NN.png     ~900px previews with a labelled 0.0-1.0 grid, to read crop boxes off
  WORKDIR/qr.json           every QR code found: [{"page": N, "text": "https://..."}]

crops.json: {"name": [page, x0, y0, x1, y1], ...} with x/y as FRACTIONS of the page
(0..1, read off the grid previews). Crops go to WORKDIR/images/<name>.jpg, max 760px.
"""
import json, os, subprocess, sys, glob

def render(pdf, wd):
    os.makedirs(f'{wd}/pages', exist_ok=True); os.makedirs(f'{wd}/grid', exist_ok=True)
    subprocess.run(['pdftoppm', '-r', '200', '-png', pdf, f'{wd}/pages/h'], check=True)
    from PIL import Image, ImageDraw
    pages = sorted(glob.glob(f'{wd}/pages/h-*.png'))
    for p in pages:
        n = int(p.rsplit('-', 1)[1].split('.')[0])
        im = Image.open(p).convert('RGB'); im.thumbnail((900, 1300))
        d = ImageDraw.Draw(im); W, H = im.size
        for i in range(1, 10):
            x = W * i / 10; y = H * i / 10
            d.line([(x, 0), (x, H)], fill=(255, 0, 180), width=1); d.line([(0, y), (W, y)], fill=(255, 0, 180), width=1)
            d.text((x + 2, 2), f'.{i}', fill=(255, 0, 180)); d.text((2, y + 2), f'.{i}', fill=(255, 0, 180))
        im.save(f'{wd}/grid/g-{n:02d}.png')
    qrs = []
    try:
        import zxingcpp
    except ImportError:
        subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'zxing-cpp'], check=False)
        try: import zxingcpp
        except ImportError: zxingcpp = None
    if zxingcpp:
        for p in pages:
            n = int(p.rsplit('-', 1)[1].split('.')[0])
            for r in zxingcpp.read_barcodes(Image.open(p)):
                qrs.append({'page': n, 'text': r.text})
    else:
        print('QR decoding unavailable (zxing-cpp would not install); read URLs off the page instead.')
    json.dump(qrs, open(f'{wd}/qr.json', 'w'), indent=1)
    print(f'{len(pages)} pages -> {wd}/pages, grid previews -> {wd}/grid, {len(qrs)} QR codes:')
    for q in qrs: print(f'  page {q["page"]}: {q["text"]}')

def crop(wd, spec):
    from PIL import Image
    os.makedirs(f'{wd}/images', exist_ok=True)
    for name, (page, x0, y0, x1, y1) in json.load(open(spec)).items():
        im = Image.open(f'{wd}/pages/h-{int(page):02d}.png').convert('RGB')
        W, H = im.size
        c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
        c.thumbnail((760, 760))
        out = f'{wd}/images/{name}.jpg'
        c.save(out, quality=72, optimize=True, progressive=True)
        print(f'{name}: {c.size} {os.path.getsize(out)//1024} KB')

if __name__ == '__main__':
    if sys.argv[1] == '--crop': crop(sys.argv[2], sys.argv[3])
    else: render(sys.argv[1], sys.argv[2])
