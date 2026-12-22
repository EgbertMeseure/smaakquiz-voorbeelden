"""'Geen voorkeur' als volle, duidelijke keuze in alle drie de demo's."""
import re, json
V = '20261222e'
LANGS = ['nl', 'fr', 'en', 'es', 'de']
HINT = dict(zip(LANGS, ['Toon mij alles', 'Montrez-moi tout', 'Show me everything', 'Muéstramelo todo', 'Zeig mir alles']))
for d in ('wijn', 'whisky', 'gin'):
    p = f'{d}/index.html'; h = open(p).read()
    if 'opt-any' in h: continue
    def fix(m):
        b = m.group(0).replace('class="opt"', 'class="opt opt-any"', 1)
        if '<small' not in b:
            b = b.replace('</button>', '<small data-i18n="opt.anyHint">Toon mij alles</small></button>')
        return b
    h = re.sub(r'<button class="opt" type="button" data-v="any">.*?</button>', fix, h)
    h = h.replace('<div class="chips" data-q="region"><button type="button" class="chip" data-v="any"><span data-i18n="opt.region.any">Geen voorkeur</span></button></div>',
                  '<div class="opts opts-any" data-q="region"><button class="opt opt-any" type="button" data-v="any"><span data-i18n="opt.region.any">Geen voorkeur</span><small data-i18n="opt.anyHint">Toon mij alles</small></button></div>')
    h = re.sub(r'\?v=20261222d', '?v=' + V, h)
    open(p, 'w').write(h)
    open(f'{d}/demo-i18n.js', 'a').write('\n/* Hulpregel bij "Geen voorkeur". */\n' + '\n'.join(
        f'Object.assign(I18N.{lg}, ' + json.dumps({'opt.anyHint': HINT[lg]}, ensure_ascii=False) + ');' for lg in LANGS) + '\n')
    print(d, h.count('opt-any'))
