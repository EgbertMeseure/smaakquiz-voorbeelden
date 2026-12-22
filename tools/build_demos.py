"""Bouwt de drie demo's (wijn, whisky, gin) uit de bestaande quizzen.
Bron: /workspace/wine-quiz (stijl 3, klassiek) en /workspace/drank-quiz (stijl 1 bar, stijl 2 licht).
Bronmappen worden alleen gelezen. Opnieuw draaien overschrijft wijn/, whisky/ en gin/."""
import json, os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WINE, DRANK = '/workspace/wine-quiz', '/workspace/drank-quiz'
V = '20261222c'
LANGS = ['nl', 'fr', 'en', 'es', 'de']

def L(*v): return dict(zip(LANGS, v))

COMMON = {
  'demo.back': L('← 3 voorbeelden', '← 3 exemples', '← 3 examples', '← 3 ejemplos', '← 3 Beispiele'),
  'resp.short': L('Geniet met mate. 18+', 'À consommer avec modération. 18+', 'Enjoy responsibly. 18+', 'Disfruta con moderación. +18', 'Genieße mit Maß. 18+'),
}

def strip_page(h, back_cls=''):
    # stijlkiezer en prijslink weg, alleen een kleine link terug
    h = re.sub(r'<nav class="styles".*?</nav>', f'<nav class="styles"><a href="../" data-i18n="demo.back">← 3 voorbeelden</a></nav>', h, flags=re.S)
    h = h.replace('class="brand" href="index.html"', 'class="brand" href="../"')
    h = re.sub(r'\s*<p class="lead" data-i18n="intro.lead">.*?</p>', '', h, flags=re.S)
    h = re.sub(r'\s*<p class="hint" id="rhint" data-i18n="q.result.hint">.*?</p>', '', h, flags=re.S)
    h = re.sub(r'\s*<p class="adapt-note" data-i18n="note.adapt">.*?</p>', '', h, flags=re.S)
    h = re.sub(r'(src="[a-z0-9]+\.js)(\?v=[a-z0-9]+)?"', r'\1?v=' + V + '"', h)
    h = h.replace('<script src="quiz.js?v=' + V + '"></script>', '<script src="demo-i18n.js?v=' + V + '"></script>\n<script src="quiz.js?v=' + V + '"></script>')
    return h

def write_i18n(d, extra):
    keys = {**COMMON, **extra}
    out = ['/* Copyright (c) 2026 Egbert Meseure. All rights reserved. */', '/* Teksten die alleen in deze demo anders zijn. */']
    for lg in LANGS:
        out.append(f'Object.assign(I18N.{lg}, ' + json.dumps({k: v[lg] for k, v in keys.items()}, ensure_ascii=False, indent=1) + ');')
    open(os.path.join(d, 'demo-i18n.js'), 'w').write('\n'.join(out) + '\n')

# ---------- wijn: klassieke stijl (stijl 3) ----------
d = os.path.join(ROOT, 'wijn'); os.makedirs(d, exist_ok=True)
for f in ('wines.js', 'i18n.js', 'quiz.js'): shutil.copy(os.path.join(WINE, f), d)
h = strip_page(open(os.path.join(WINE, 'stijl-3.html')).read())
h = h.replace('<title>Smaakquiz — Uw Wijnhuis · Klassiek & warm</title>', '<title>Smaakquiz wijn — voorbeeld</title>')
h = re.sub(r'\s*<p class="note-ex" data-i18n="note.example">.*?</p>', '\n        <p class="note-ex" data-i18n="demo.note">Echte voorbeeldwijnen, indicatieve prijzen.</p>', h, flags=re.S)
h = h.replace('<p class="copy" data-i18n="footer.copyright">', '<p class="resp" data-i18n="resp.short">Geniet met mate. 18+</p>\n    <p class="copy" data-i18n="footer.copyright">')
open(os.path.join(d, 'index.html'), 'w').write(h)
write_i18n(d, {'demo.note': L('Echte voorbeeldwijnen, indicatieve prijzen.', 'Vrais vins d’exemple, prix indicatifs.', 'Real example wines, indicative prices.', 'Vinos reales de ejemplo, precios orientativos.', 'Echte Beispielweine, Richtpreise.')})

# ---------- whisky en gin ----------
lines = open(os.path.join(DRANK, 'spirits.js')).read()
SP = [json.loads(m.rstrip(',')) for m in re.findall(r'^  (\{"id".*\}),?$', lines, flags=re.M)]

def whisky_sub(w):
    if w['region'] == 'Japan': return 'japans'
    if w['region'] == 'Ierland': return 'iers'
    if w['region'] == 'Amerika': return 'usa'
    return 'single' if 'single malt' in w['style'].lower() else 'blend'

def gin_sub(w):
    s = w['style'].lower()
    if 'sloe' in s or 'cask' in s or 'barrel' in w['id']: return 'gerijpt'
    if s in ('london dry', 'plymouth gin', 'dry gin'): return 'klassiek'
    return 'modern'

def quiz_js():
    q = open(os.path.join(DRANK, 'quiz.js')).read()
    reps = [
      ("if (types && !types.includes(w.type)) return false;", "if (types && !types.includes(w.sub)) return false;"),
      ("if (types) s += types.includes(w.type) ? 40 : -30;", "if (types) s += types.includes(w.sub) ? 40 : -30;"),
      ("if (types.includes(w.type)) r.push(t('why.type', { type: t('opt.type.' + w.type) }));", "if (types.includes(w.sub)) r.push(t('why.type', { type: t('opt.type.' + w.sub) }));"),
      ("if (!types || types.includes(w.type)) n += 2;", "if (!types || types.includes(w.sub)) n += 2;"),
      ("(!types || types.includes(x.w.type))", "(types || true) /* één soort drank: alternatieven mogen elke substijl zijn */"),
    ]
    for a, b in reps:
        assert a in q, a; q = q.replace(a, b)
    return '/* Demo-versie: de vraag "type" filtert hier op substijl (veld sub). */\n' + q

def build_spirit(name, src_style, kind, subfn, opts, texts, strength_opts, taste_opts, title):
    d = os.path.join(ROOT, name); os.makedirs(d, exist_ok=True)
    shutil.copy(os.path.join(DRANK, 'i18n.js'), d)
    open(os.path.join(d, 'quiz.js'), 'w').write(quiz_js())
    sel = [dict(w, sub=subfn(w)) for w in SP if w['type'] == kind]
    js = open(os.path.join(DRANK, 'spirits.js')).read()
    a = js.index('const SPIRITS = [\n') + len('const SPIRITS = [\n'); e = js.index('\n];', a)
    body = ',\n'.join('  ' + json.dumps(w, ensure_ascii=False) for w in sel)
    js = js[:a] + body + js[e:]
    js = js.replace("ASSORTIMENT —", f"ASSORTIMENT ({kind}-demo, veld sub = substijl voor vraag 3) —", 1)
    open(os.path.join(d, 'spirits.js'), 'w').write(js)
    h = strip_page(open(os.path.join(DRANK, f'stijl-{src_style}.html')).read())
    h = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', h)
    btns = '\n'.join(f'          <button class="opt" type="button" data-v="{k}"><span data-i18n="opt.type.{k}">{v}</span></button>' for k, v in opts)
    h = re.sub(r'(<div class="opts[^"]*" data-q="type">).*?(\n        </div>)', lambda m: m.group(1) + '\n' + btns + '\n          <button class="opt" type="button" data-v="any"><span data-i18n="opt.type.any">Geen voorkeur</span></button>' + m.group(2), h, count=1, flags=re.S)
    for grp, keep in (('strength', strength_opts), ('taste', taste_opts)):
        def filt(m):
            return m.group(1) + ''.join(b for b in re.findall(r'\n\s*<button class="opt".*?</button>', m.group(2), flags=re.S) if re.search(r'data-v="(\w+)"', b).group(1) in keep) + m.group(3)
        h = re.sub(r'(<div class="opts[^"]*" data-q="' + grp + r'"[^>]*>)(.*?)(\n        </div>)', filt, h, count=1, flags=re.S)
    h = re.sub(r'\s*<p class="real-note" data-i18n="note.real">.*?</p>', '\n        <p class="real-note" data-i18n="note.real">Echte voorbeeldflessen, indicatieve prijzen.</p>', h, flags=re.S)
    open(os.path.join(d, 'index.html'), 'w').write(h)
    write_i18n(d, texts)
    return sel

NOTE = L('Echte voorbeeldflessen, indicatieve prijzen.', 'Vraies bouteilles d’exemple, prix indicatifs.', 'Real example bottles, indicative prices.', 'Botellas reales de ejemplo, precios orientativos.', 'Echte Beispielflaschen, Richtpreise.')
wh = build_spirit('whisky', 1, 'whisky', whisky_sub,
  [('single', 'Schotse single malt'), ('blend', 'Schotse blend'), ('usa', 'Amerikaans (bourbon)'), ('iers', 'Iers'), ('japans', 'Japans')],
  {'intro.title': L('Vind in <em>één minuut</em> de whisky die bij je past', 'Trouvez en <em>une minute</em> le whisky qui vous correspond', 'Find the whisky that suits you in <em>one minute</em>', 'Encuentra en <em>un minuto</em> el whisky que te va', 'Finde in <em>einer Minute</em> den Whisky, der zu dir passt'),
   'step.type': L('Herkomst & stijl', 'Origine & style', 'Origin & style', 'Origen y estilo', 'Herkunft & Stil'),
   'order.summary.type': L('Herkomst & stijl', 'Origine & style', 'Origin & style', 'Origen y estilo', 'Herkunft & Stil'),
   'q.type.h': L('Welke whisky spreekt je aan?', 'Quel whisky vous attire ?', 'Which whisky appeals to you?', '¿Qué whisky te atrae?', 'Welcher Whisky spricht dich an?'),
   'q.type.hint': L('Meerdere keuzes mogelijk.', 'Plusieurs choix possibles.', 'You can pick more than one.', 'Puedes elegir varias.', 'Mehrere Antworten möglich.'),
   'q.occ.h': L('Waarvoor is de whisky?', 'Pour quelle occasion ?', 'What is the whisky for?', '¿Para qué es el whisky?', 'Wofür ist der Whisky?'),
   'opt.type.single': L('Schotse single malt', 'Single malt écossais', 'Scotch single malt', 'Single malt escocés', 'Schottischer Single Malt'),
   'opt.type.blend': L('Schotse blend', 'Blend écossais', 'Scotch blend', 'Blend escocés', 'Schottischer Blend'),
   'opt.type.usa': L('Amerikaans (bourbon)', 'Américain (bourbon)', 'American (bourbon)', 'Americano (bourbon)', 'Amerikanisch (Bourbon)'),
   'opt.type.iers': L('Iers', 'Irlandais', 'Irish', 'Irlandés', 'Irisch'),
   'opt.type.japans': L('Japans', 'Japonais', 'Japanese', 'Japonés', 'Japanisch'),
   'opt.strength.midden.hint': L('Rond 40%', 'Autour de 40 %', 'Around 40%', 'Alrededor del 40 %', 'Um 40 %'),
   'opt.strength.sterk.hint': L('Vanaf 45%, tot vatsterkte', 'Dès 45 %, jusqu’au brut de fût', 'From 45% up to cask strength', 'Desde 45 %, hasta cask strength', 'Ab 45 % bis Fassstärke'),
   'note.real': NOTE}, ['midden', 'sterk'], ['zoet', 'citrus', 'rook', 'romig'],
  'Smaakquiz whisky — voorbeeld')
gn = build_spirit('gin', 2, 'gin', gin_sub,
  [('klassiek', 'Klassiek droog'), ('modern', 'Modern & botanisch'), ('gerijpt', 'Zoet of vatgerijpt')],
  {'intro.title': L('Vind in <em>één minuut</em> de gin die bij je past', 'Trouvez en <em>une minute</em> le gin qui vous correspond', 'Find the gin that suits you in <em>one minute</em>', 'Encuentra en <em>un minuto</em> la ginebra que te va', 'Finde in <em>einer Minute</em> den Gin, der zu dir passt'),
   'step.type': L('Stijl', 'Style', 'Style', 'Estilo', 'Stil'),
   'order.summary.type': L('Stijl', 'Style', 'Style', 'Estilo', 'Stil'),
   'q.type.h': L('Welke stijl gin?', 'Quel style de gin ?', 'Which style of gin?', '¿Qué estilo de ginebra?', 'Welcher Gin-Stil?'),
   'q.type.hint': L('Meerdere keuzes mogelijk.', 'Plusieurs choix possibles.', 'You can pick more than one.', 'Puedes elegir varias.', 'Mehrere Antworten möglich.'),
   'q.occ.h': L('Waarvoor is de gin?', 'Pour quelle occasion ?', 'What is the gin for?', '¿Para qué es la ginebra?', 'Wofür ist der Gin?'),
   'opt.type.klassiek': L('Klassiek droog (London Dry)', 'Classique sec (London Dry)', 'Classic dry (London Dry)', 'Clásica seca (London Dry)', 'Klassisch trocken (London Dry)'),
   'opt.type.modern': L('Modern & botanisch', 'Moderne & botanique', 'Modern & botanical', 'Moderna y botánica', 'Modern & botanisch'),
   'opt.type.gerijpt': L('Zoet of vatgerijpt', 'Doux ou vieilli en fût', 'Sweet or cask-aged', 'Dulce o envejecida en barrica', 'Süß oder fassgereift'),
   'opt.strength.licht.hint': L('Onder 30%, zoals sloe gin', 'Moins de 30 %, comme le sloe gin', 'Under 30%, like sloe gin', 'Menos del 30 %, como el sloe gin', 'Unter 30 %, wie Sloe Gin'),
   'opt.strength.midden.hint': L('Rond 40%', 'Autour de 40 %', 'Around 40%', 'Alrededor del 40 %', 'Um 40 %'),
   'opt.strength.sterk.hint': L('Vanaf 45%', 'Dès 45 %', 'From 45%', 'Desde 45 %', 'Ab 45 %'),
   'note.real': NOTE}, ['licht', 'midden', 'sterk'], ['zoet', 'citrus', 'bitter', 'rook'],
  'Smaakquiz gin — voorbeeld')
import collections
def tier(p): return 0 if p < 25 else 1 if p < 40 else 2 if p < 70 else 3
for n, s in (('whisky', wh), ('gin', gn)):
    print(n, len(s), [sum(tier(w['price']) == i for w in s) for i in range(4)], collections.Counter(w['sub'] for w in s))
