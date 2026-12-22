"""Klikt 'Geen voorkeur' door een volledige quiz (alle demo's, 1440 en 390) en maakt schermafbeeldingen."""
import asyncio, sys, os
from playwright.async_api import async_playwright
BASE = sys.argv[1]; SH = sys.argv[2]; os.makedirs(SH, exist_ok=True)
FIRST = {'wijn': 'diner', 'whisky': 'cadeau', 'gin': 'aperitief'}
async def main():
    probs = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw, vh in ((1440, 900), (390, 844)):
            for d in ('wijn', 'whisky', 'gin'):
                for lang in ('nl', 'fr', 'en', 'es', 'de'):
                    ctx = await b.new_context(viewport={'width': vw, 'height': vh}); pg = await ctx.new_page(); errs = []
                    pg.on('pageerror', lambda e: errs.append(str(e)))
                    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
                    pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
                    await pg.goto(f'{BASE}/{d}/?lang={lang}&nc=4'); await pg.click('#start')
                    info = []; shot = False
                    for i in range(6):
                        if await pg.locator('.nc').count(): break
                        step = pg.locator('.step.on'); key = await step.get_attribute('data-s')
                        anyb = step.locator('[data-v="any"]')
                        if await anyb.count():
                            bb = await anyb.first.bounding_box()
                            fs = await anyb.first.evaluate("e=>parseFloat(getComputedStyle(e.querySelector('span[data-i18n]')).fontSize)")
                            other = await step.locator('[data-v]:not([data-v="any"]) span[data-i18n]').first.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)") if await step.locator('[data-v]:not([data-v="any"]) span[data-i18n]').count() else fs
                            infold = bb['y'] + bb['height'] <= vh
                            info.append((key, round(bb['height']), infold, fs >= other - 0.5))
                            if bb['height'] < 48 or fs < other - 0.5: probs += 1; print('SMALL', vw, d, key, bb, fs, other)
                            if lang == 'nl' and not shot and key != 'occ':
                                await anyb.first.scroll_into_view_if_needed(); await pg.screenshot(path=f'{SH}/{d}-any-{vw}.png'); shot = True
                            await anyb.first.click()
                        else:
                            info.append((key, '-', '-', '-'))
                            await step.locator(f'[data-v="{FIRST[d]}"]').first.click()
                        await pg.wait_for_timeout(330)
                    rows = await pg.eval_on_selector_all('.nt', "ts=>ts.map(t=>t.querySelectorAll('.nc').length)")
                    ov = await pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                    ok = rows == [5, 5, 5, 5] and not ov and not errs
                    probs += not ok
                    print(vw, d, lang, info, rows, 'ov', ov, errs[:2], 'OK' if ok else 'PROBLEM', flush=True)
                    await ctx.close()
        await b.close()
    print('problems', probs)
asyncio.run(main())
