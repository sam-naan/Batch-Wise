"""Fills the report's contents, list of figures and list of tables with real page numbers.

Renders the .docx to PDF with LibreOffice, finds the page of every heading, figure and table caption, writes
report/pages.json and rebuilds the document with those numbers, then renders the final PDF.
Run: PPTX_SKILL-style soffice wrapper path in SOFFICE, e.g.
  SOFFICE=<docx skill>/scripts/office/soffice.py python3 report/toc.py
"""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DOCX = os.path.join(ROOT, 'BatchWise-Final-Phase-Report.docx')
PDF = DOCX[:-5] + '.pdf'
SOFFICE = os.environ['SOFFICE']


def render():
    subprocess.run([sys.executable, SOFFICE, '--headless', '--convert-to', 'pdf', '--outdir', ROOT, DOCX], check=True, capture_output=True)
    n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', PDF], capture_output=True, text=True).stdout).group(1))
    pages = []
    for i in range(1, n + 1):
        t = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), PDF, '-'], capture_output=True, text=True).stdout
        pages.append([re.sub(r'\s+', ' ', l).strip() for l in t.splitlines()])
    return pages


def roman(n):
    out = ''
    for v, s in [(10, 'x'), (9, 'ix'), (5, 'v'), (4, 'iv'), (1, 'i')]:
        while n >= v:
            out += s; n -= v
    return out


def locate(pages):
    keys = json.load(open(os.path.join(HERE, 'headings.json')))
    first = lambda pred, start=0: next(i for i in range(start, len(pages)) if any(pred(l) for l in pages[i]))
    ack = first(lambda l: l == 'ACKNOWLEDGEMENT')
    ch1 = first(lambda l: l == 'CHAPTER 1', ack)
    found = {}
    for k in keys['roman']:
        found[k] = roman(first(lambda l: l == k, ack) - ack + 1)
    for k in keys['arabic']:
        key, find = (k['key'], k['find']) if isinstance(k, dict) else (k, k)
        norm = re.sub(r'\s+', ' ', find)
        found[key] = first(lambda l: l == norm or l.startswith(norm + ' ') or (find.endswith(':') and l.startswith(norm)), ch1) - ch1 + 1
    return found, len(pages)


def build(arg=None):
    subprocess.run(['node', os.path.join(HERE, 'build.js')] + ([arg] if arg else []), check=True)


build()
found, n1 = locate(render())
json.dump(found, open(os.path.join(HERE, 'pages.json'), 'w'), indent=1)
build(os.path.join(HERE, 'pages.json'))
found2, n2 = locate(render())
changed = {k: (found[k], found2[k]) for k in found if found[k] != found2[k]}
print('pages', n2, 'changed after numbering:', changed or 'none')
if changed:
    json.dump(found2, open(os.path.join(HERE, 'pages.json'), 'w'), indent=1)
    build(os.path.join(HERE, 'pages.json'))
    render()
