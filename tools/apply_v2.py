"""Stap 2 van de demo's: één klik per vraag, nieuwe kaarten met foto's (shared/flow.js + shared/cards.css).
Werkt de gegenereerde demo-bestanden bij (eenmalig na build_demos.py)."""
import re, json
V = '20261222d'
LANGS = ['nl', 'fr', 'en', 'es', 'de']
def L(*v): return dict(zip(LANGS, v))
ONE = L('Kies er één.', 'Choisissez-en une.', 'Pick one.', 'Elige una.', 'Wähle eine Antwort.')
ANY = L('Geen voorkeur', 'Pas de préférence', 'No preference', 'Sin preferencia', 'Keine Vorliebe')
COMMON = {
  'q.type.hint': ONE, 'q.taste.hint': ONE, 'q.strength.hint': ONE, 'q.food.hint': ONE, 'q.color.hint': ONE, 'q.region.hint': ONE,
  'opt.taste.any': ANY, 'opt.strength.any': ANY, 'opt.food.any': ANY, 'opt.region.any': ANY, 'opt.type.any': ANY,
  'card.serve.puur': L('Lekker puur of met een ijsblokje.', 'À déguster pur ou sur glace.', 'Good neat or on the rocks.', 'Rico solo o con hielo.', 'Schön pur oder auf Eis.'),
  'card.serve.cocktail': L('Mooi in een cocktail.', 'Parfait en cocktail.', 'Great in a cocktail.', 'Ideal en cóctel.', 'Schön im Cocktail.'),
  'card.serve.longdrink': L('Ideaal als longdrink.', 'Idéal en long drink.', 'Ideal as a long drink.', 'Ideal como long drink.', 'Ideal als Longdrink.'),
  'card.food': L('Lekker bij {food}.', 'Délicieux avec {food}.', 'Good with {food}.', 'Ideal con {food}.', 'Passt zu {food}.'),
  'card.and': L(' en ', ' et ', ' and ', ' y ', ' und '),
}
WT = {'fris': L('Fris & licht', 'Frais & léger', 'Fresh & light', 'Fresco y ligero', 'Frisch & leicht'),
      'rond': L('Rond & soepel', 'Rond & souple', 'Round & smooth', 'Redondo y suave', 'Rund & weich'),
      'vol': L('Vol & krachtig', 'Ample & puissant', 'Full & powerful', 'Con cuerpo y potente', 'Voll & kräftig'),
      'zacht': L('Zacht & zoet', 'Doux & sucré', 'Soft & sweet', 'Suave y dulce', 'Mild & süß')}
WTH = {'fris': L('Mineraal, levendig', 'Minéral, vif', 'Mineral, lively', 'Mineral, vivo', 'Mineralisch, lebendig'),
       'rond': L('Zacht fruit, mooi in balans', 'Fruit tendre, équilibré', 'Soft fruit, well balanced', 'Fruta suave, equilibrado', 'Weiche Frucht, ausgewogen'),
       'vol': L('Veel body, kruidig', 'Beaucoup de corps, épicé', 'Lots of body, spicy', 'Mucho cuerpo, especiado', 'Viel Körper, würzig'),
       'zacht': L('Met een zoete toets', 'Avec une touche sucrée', 'With a touch of sweetness', 'Con un toque dulce', 'Mit süßer Note')}
NC = {
 'wijn': '--nc-card:#F8F0DC;--nc-photo:#F8F0DC;--nc-line:var(--line);--nc-ink:var(--ink);--nc-mute:var(--mute);--nc-accent:var(--gold2);--nc-tag:#EAD9B3;--nc-bg:var(--bg)',
 'whisky': '--nc-card:#1C1814;--nc-photo:#E8E2D8;--nc-line:rgba(224,196,138,.22);--nc-ink:#EDE6D8;--nc-mute:#B5A894;--nc-accent:#D4A056;--nc-tag:rgba(224,196,138,.14);--nc-bg:#161310',
 'gin': '--nc-card:#fff;--nc-photo:#fff;--nc-line:#E6E4E0;--nc-ink:#111;--nc-mute:#6B6B6B;--nc-accent:#111;--nc-tag:#F2F0EC;--nc-bg:#fff;--nc-radius:18px;--nc-radius-s:999px',
}
def btn(v, key, txt, hint=None):
    h = f'<small data-i18n="{key}.hint">{hint}</small>' if hint else ''
    return f'          <button class="opt" type="button" data-v="{v}"><span data-i18n="{key}">{txt}</span>{h}</button>\n'
for d in ('wijn', 'whisky', 'gin'):
    p = f'{d}/index.html'; h = open(p).read()
    if 'shared/flow.js' in h: continue
    h = h.replace('</style>', '.nres{' + NC[d] + '}\n.rc.nc .nc-name{font-family:inherit}\n</style>\n<link rel="stylesheet" href="../shared/cards.css?v=' + V + '">', 1)
    h = re.sub(r'(<script src="quiz.js\?v=[a-z0-9]+"></script>)', r'\1\n<script src="../shared/flow.js?v=' + V + '"></script>', h)
    h = re.sub(r'\?v=20261222c', '?v=' + V, h)
    if d == 'wijn':
        # smaak: schuifjes -> één keuze
        opts = ''.join(btn(k, 'opt.wtaste.' + k, WT[k]['nl'], WTH[k]['nl']) for k in WT) + btn('any', 'opt.taste.any', 'Geen voorkeur')
        h = re.sub(r'(<div class="step" data-s="taste">.*?</p>\n)(\s*<div class="sl">.*?</div>\n)+', lambda m: m.group(1) + '        <div class="opts c2" data-q="taste">\n' + opts + '        </div>\n', h, count=1, flags=re.S)
        # streek: één keuze + geen voorkeur, stijlvraag weg
        h = re.sub(r'\s*<div class="sub2" data-i18n="q.style.h">.*?</div>\s*<div class="opts c2" data-q="style" data-single>.*?</div>', '', h, count=1, flags=re.S)
        h = h.replace('<div class="chips" id="region-chips" data-q="region"></div>', '<div class="chips" id="region-chips" data-q="region"></div>\n        <div class="chips" data-q="region"><button type="button" class="chip" data-v="any"><span data-i18n="opt.region.any">Geen voorkeur</span></button></div>')
        # gerecht: geen voorkeur
        h = re.sub(r'(<div class="opts[^"]*" data-q="food">.*?)(\n        </div>)', lambda m: m.group(1) + '\n' + btn('any', 'opt.food.any', 'Geen voorkeur').rstrip('\n') + m.group(2), h, count=1, flags=re.S)
    else:
        for q in ('taste', 'strength'):
            h = re.sub(r'(<div class="opts[^"]*" data-q="' + q + r'"[^>]*>.*?)(\n        </div>)', lambda m: m.group(1) + '\n' + btn('any', 'opt.' + q + '.any', 'Geen voorkeur').rstrip('\n') + m.group(2), h, count=1, flags=re.S)
    open(p, 'w').write(h)
    keys = dict(COMMON)
    if d == 'wijn':
        for k in WT: keys['opt.wtaste.' + k] = WT[k]; keys['opt.wtaste.' + k + '.hint'] = WTH[k]
    js = '\n/* Stap 2: één klik per vraag en nieuwe kaarten. */\n' + '\n'.join(
        f'Object.assign(I18N.{lg}, ' + json.dumps({k: v[lg] for k, v in keys.items()}, ensure_ascii=False) + ');' for lg in LANGS) + '\n'
    open(f'{d}/demo-i18n.js', 'a').write(js)
    print(d, 'ok')
