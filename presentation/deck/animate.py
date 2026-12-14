"""Adds slide transitions and entrance animations to the deck built by build.js.

Objects named aNN_<kind> (kind: fade, up, left, right, zoom) animate in NN order, each starting after the previous
one, automatically when the slide opens. Unnamed objects that follow an animated object in z-order (its label,
icon, number) come in with it, so a card and its text appear together.
Usage: python3 animate.py deck.pptx
"""
import re
import sys
import zipfile
import shutil

src = sys.argv[1]
tmp = src + '.tmp'

SECTION_SLIDES = set()  # filled from layout use below


def effect(ctn, spid, kind, node, grp):
    """One entrance effect (visibility + fade, plus motion/scale by kind). Returns (xml, next ctn id)."""
    i = ctn
    xml = []
    preset = {'fade': 10, 'up': 42, 'left': 42, 'right': 42, 'zoom': 53}.get(kind, 10)
    sub = {'up': 0, 'left': 0, 'right': 0, 'zoom': 16}.get(kind, 0)
    dur = 600 if kind != 'fade' else 500
    xml.append(f'<p:par><p:cTn id="{i}" presetID="{preset}" presetClass="entr" presetSubtype="{sub}" fill="hold" grpId="0" nodeType="{node}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>')
    i += 1
    tgt = f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'
    xml.append(f'<p:set><p:cBhvr><p:cTn id="{i}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>')
    i += 1
    xml.append(f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{i}" dur="{dur}"/>{tgt}</p:cBhvr></p:animEffect>')
    i += 1

    def anim(attr, frm, to):
        nonlocal i
        s = (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{i}" dur="{dur}" decel="100000" fill="hold"/>{tgt}'
             f'<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>'
             f'<p:tav tm="0"><p:val><p:strVal val="{frm}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="{to}"/></p:val></p:tav></p:tavLst></p:anim>')
        i += 1
        return s

    if kind == 'up':
        xml.append(anim('ppt_x', '#ppt_x', '#ppt_x'))
        xml.append(anim('ppt_y', '#ppt_y+0.06', '#ppt_y'))
    elif kind in ('left', 'right'):
        xml.append(anim('ppt_x', '#ppt_x-0.05' if kind == 'right' else '#ppt_x+0.05', '#ppt_x'))
        xml.append(anim('ppt_y', '#ppt_y', '#ppt_y'))
    elif kind == 'zoom':
        xml.append(anim('ppt_w', '#ppt_w*0.6', '#ppt_w'))
        xml.append(anim('ppt_h', '#ppt_h*0.6', '#ppt_h'))
    xml.append('</p:childTnLst></p:cTn></p:par>')
    return ''.join(xml), i


def timing_for(slide_xml):
    # shapes in z-order: (element kind, id, name, is placeholder/slide number)
    items = []
    for m in re.finditer(r'<p:(sp|pic|graphicFrame|cxnSp)>(.*?)</p:\1>', slide_xml, re.S):
        body = m.group(2)
        nv = re.search(r'<p:cNvPr id="(\d+)" name="([^"]*)"', body)
        if not nv:
            continue
        fixed = '<p:ph' in body or 'type="slidenum"' in body
        items.append((m.group(1), int(nv.group(1)), nv.group(2), fixed))
    steps = []  # list of [(spid, kind, elem)]
    for elem, spid, name, fixed in items:
        if fixed:
            continue
        mm = re.match(r'a(\d\d)_(\w+)', name)
        if mm:
            steps.append([(spid, mm.group(2), elem)])
        elif steps:
            steps[-1].append((spid, steps[-1][0][1] if steps[-1][0][1] != 'zoom' else 'fade', elem))
    if not steps:
        return '', []
    ctn = 4
    pars = []
    delay = 300
    for step in steps:
        inner = []
        for k, (spid, kind, elem) in enumerate(step):
            x, ctn2 = effect(ctn + 1, spid, kind, 'afterEffect' if k == 0 else 'withEffect', 0)
            inner.append(x)
            ctn = ctn2 - 1
        pars.append(f'<p:par><p:cTn id="{ctn - (ctn - ctn)}" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>{"".join(inner)}</p:childTnLst></p:cTn></p:par>')
        delay += 280
    return pars, [s for step in steps for s in step]


def renumber(xml):
    # give every cTn a unique, increasing id
    n = [0]

    def sub(m):
        n[0] += 1
        return f'<p:cTn id="{n[0]}"'
    return re.sub(r'<p:cTn id="\d+"', sub, xml)


def build_timing(slide_xml):
    pars, targets = timing_for(slide_xml)
    if not pars:
        return ''
    body = ''.join(pars)
    xml = ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
           '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
           '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
           + body +
           '</p:childTnLst></p:cTn></p:par>'
           '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
           '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
           '</p:childTnLst></p:cTn></p:par></p:tnLst>')
    bld = ''.join(f'<p:bldP spid="{spid}" grpId="0" animBg="1"/>' for spid, _, elem in targets if elem == 'sp')
    if bld:
        xml += f'<p:bldLst>{bld}</p:bldLst>'
    xml += '</p:timing>'
    return renumber(xml)


zin = zipfile.ZipFile(src)
# which slides use the section layout (for a different transition)
layout_names = {}
for n in zin.namelist():
    if re.match(r'ppt/slideLayouts/slideLayout\d+\.xml$', n):
        m = re.search(r'<p:cSld name="([^"]*)"', zin.read(n).decode())
        layout_names[n.split('/')[-1]] = m.group(1) if m else ''
zout = zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED)
count = 0
for item in zin.infolist():
    data = zin.read(item.filename)
    if re.match(r'ppt/slides/slide\d+\.xml$', item.filename):
        xml = data.decode('utf-8')
        rels = zin.read(item.filename.replace('slides/', 'slides/_rels/') + '.rels').decode()
        lay = re.search(r'slideLayouts/(slideLayout\d+\.xml)', rels).group(1)
        name = layout_names.get(lay, '')
        if 'Section' in name:
            trans = '<p:transition spd="slow"><p:push dir="u"/></p:transition>'
        elif 'Cover' in name:
            trans = '<p:transition spd="slow"><p:fade thruBlk="1"/></p:transition>'
        else:
            trans = '<p:transition spd="med"><p:fade/></p:transition>'
        xml = re.sub(r'<p:transition.*?</p:transition>|<p:timing>.*?</p:timing>', '', xml, flags=re.S)
        timing = build_timing(xml)
        xml = xml.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + trans + timing, 1)
        data = xml.encode('utf-8')
        count += 1
    zout.writestr(item, data)
zout.close()
zin.close()
shutil.move(tmp, src)
print('animated', count, 'slides')
