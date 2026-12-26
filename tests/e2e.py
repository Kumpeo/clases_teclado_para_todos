"""Pruebas de navegador con micrófono simulado. Uso:
   python tests/gen_audio.py && python -m http.server 8765 &  python tests/e2e.py"""
import asyncio, re, sys
from playwright.async_api import async_playwright
URL = 'http://localhost:8765/index.html'
AUD = '/home/claude/taller/tests/audio/'
errs = []
async def browser(p, wav=None):
    args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
    if wav: args.append(f'--use-file-for-fake-audio-capture={AUD}{wav}')
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=args)
    ctx = await b.new_context(viewport={'width': 1024, 'height': 1366}, device_scale_factor=1)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    return b, pg
async def setup(pg, kid=True):
    await pg.goto(URL); await pg.wait_for_timeout(300)
    await pg.fill('#newname', 'Sofi'); await pg.click('#addf button.felt')
    await pg.fill('#newname', 'Jorge'); await pg.click('#addf .seg button[data-r=completa]'); await pg.click('#addf button.felt')
    await pg.click('.pick >> nth=%d' % (0 if kid else 1))
async def opn(pg, lid):
    await pg.evaluate(f"location.hash='#{lid}'"); await pg.wait_for_timeout(250)
async def banner(pg): return await pg.locator('.done-banner').count()
async def run():
    async with async_playwright() as p:
        b, pg = await browser(p, 'do3.wav')
        await setup(pg)
        print('kid class:', await pg.evaluate("document.body.classList.contains('kid')"))
        ids = await pg.eval_on_selector_all('nav button', 'e=>e.map(x=>x.dataset.id)')
        for i in ids:
            await pg.click(f'nav button[data-id="{i}"]'); await pg.wait_for_timeout(120)
            if i in ('k-postura', 'k-dedos', 'k-mano', 'k-cinco', 'k-s-maria', 'k-g-tres', 'k-acorde', 'k-pulso', 'k-sube'):
                await pg.screenshot(path=f'shots/{i}.png', full_page=True)
        print('peques recorridas', len(ids))
        await opn(pg, 'k-do'); await pg.click('#go'); await pg.wait_for_timeout(7000)
        print('k-do validado:', await banner(pg))
        await opn(pg, 'k-teclas')
        for k in range(5):
            txt = await pg.text_content('#tq'); name = txt.replace('Toca un', '').strip()
            m = {'Do': 60, 'Re': 62, 'Mi': 64, 'Fa': 65, 'Sol': 67}[name]
            await pg.dispatch_event(f'#kb [data-m="{m}"]', 'pointerdown'); await pg.wait_for_timeout(800)
        print('k-teclas validado:', await banner(pg))
        await opn(pg, 'k-dedos')
        for k in range(6):
            t = await pg.text_content('#fq'); f = int(re.search(r'\d', t).group())
            await pg.dispatch_event(f'#hb .fg[data-f="{f}"]', 'click'); await pg.wait_for_timeout(1200)
        print('k-dedos validado:', await banner(pg))
        await opn(pg, 'k-s-tres'); await pg.click('.tabs button[data-m=mira]'); await pg.click('#pl'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/mira.png')
        # panel adulto
        await pg.click('#adultBtn'); q = await pg.text_content('#gq'); a, c = map(int, re.findall(r'\d+', q)); await pg.fill('#ga', str(a * c)); await pg.click('#gatef button.felt')
        for t in ['avance', 'ajustes', 'nube', 'respaldo']:
            await pg.click(f'.ptabs button[data-p={t}]'); await pg.wait_for_timeout(200); await pg.screenshot(path=f'shots/panel_{t}.png', full_page=True)
        await pg.click('#px')
        await b.close()

        b, pg = await browser(p, 'mi_re_do.wav')
        await setup(pg)
        await opn(pg, 'k-s-tres'); await pg.click('.tabs button[data-m=practica]'); await pg.click('#go'); await pg.wait_for_timeout(16000)
        print('canción practica validada:', await banner(pg), '|', await pg.text_content('#ex .msg.out'))
        await pg.screenshot(path='shots/practica.png')
        await opn(pg, 'k-g-tres'); await pg.click('#gs'); await pg.wait_for_timeout(4500); await pg.screenshot(path='shots/juego.png'); await pg.wait_for_timeout(16000)
        print('juego terminó:', await pg.text_content('#ex .msg.out'))
        await b.close()

        b, pg = await browser(p, 'acorde_do.wav')
        await setup(pg, kid=False)
        ids = await pg.eval_on_selector_all('nav button', 'e=>e.map(x=>x.dataset.id)')
        for i in ids:
            await pg.click(f'nav button[data-id="{i}"]'); await pg.wait_for_timeout(100)
            if i in ('panel', 'escdo', 'mayores', 's-oda', 's-cumple'): await pg.screenshot(path=f'shots/{i}.png', full_page=True)
        print('completa recorridas', len(ids))
        await opn(pg, 'mayores'); await pg.click('#go'); await pg.wait_for_timeout(5000)
        print('acorde Do detectado (chip 1 ok):', await pg.locator('.chipn.ok').count())
        await b.close()
    print('ERRORES JS:', errs or 'ninguno')
asyncio.run(run())
