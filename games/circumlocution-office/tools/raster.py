import os,glob,sys
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); F=D+'/../game/fonts/'; A=D+'/../game/assets/'
ff=''.join(f"@font-face{{font-family:'{n}';src:url('file://{F}{f}') format('woff2');font-weight:{w};font-style:{s}}}" for n,f,w,s in [
 ('Libre Baskerville','libre-baskerville-latin-400-normal.woff2',400,'normal'),('Libre Baskerville','libre-baskerville-latin-700-normal.woff2',700,'normal'),
 ('Libre Baskerville','libre-baskerville-latin-400-italic.woff2',400,'italic'),('JetBrains Mono','jetbrains-mono-latin-500-normal.woff2',500,'normal'),
 ('Cormorant Garamond','cormorant-garamond-latin-700-normal.woff2',700,'normal')])
only=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':640},device_scale_factor=1.25)
    for f in sorted(glob.glob(D+'/out/*.svg')):
        n=os.path.basename(f)[:-4]
        if only and n not in only: continue
        fg=n.endswith('_fg')
        html=f"<html><head><style>{ff} body{{margin:0;background:{'transparent' if fg else '#2a1d16'}}} svg{{display:block}}</style></head><body>{open(f).read()}</body></html>"
        open('/tmp/r.html','w').write(html); pg.goto('file:///tmp/r.html'); pg.wait_for_timeout(250)
        if fg: pg.screenshot(path=A+n+'.png',omit_background=True)
        else: pg.screenshot(path=A+n+'.jpg',type='jpeg',quality=84)
    b.close()
print('done')
