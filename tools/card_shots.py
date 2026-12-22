"""Echte schermafbeeldingen van elke demo (resultaat) voor de kaarten op de startpagina."""
import asyncio
from PIL import Image
from playwright.async_api import async_playwright
PICK = {'wijn': ['diner', 'vlees', 'rood', 'vol', 'any'], 'whisky': ['cadeau', 'puur', 'single', 'rook', 'sterk'], 'gin': ['aperitief', 'longdrink', 'klassiek', 'citrus', 'midden']}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for d, picks in PICK.items():
            pg = await (await b.new_context(viewport={'width': 1200, 'height': 800})).new_page()
            await pg.goto(f'http://127.0.0.1:8768/{d}/?lang=nl'); await pg.click('#start')
            for v in picks:
                await pg.locator(f'.step.on [data-v="{v}"]').first.click(); await pg.wait_for_timeout(350)
            await pg.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>0)}))")
            await pg.evaluate("document.querySelector('#res').scrollIntoView({block:'start'}); window.scrollBy(0,-120)"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'/tmp/{d}.png')
            Image.open(f'/tmp/{d}.png').convert('RGB').resize((900, 600)).save(f'img/{d}.jpg', quality=82)
        await b.close()
asyncio.run(main())
