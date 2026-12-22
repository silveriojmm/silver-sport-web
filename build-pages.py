#!/usr/bin/env python3
"""Generate fresh GitHub Pages routes from the current root document on each build."""
from pathlib import Path
import shutil,re,sys
root=Path(__file__).resolve().parent
out=Path(sys.argv[1] if len(sys.argv)>1 else root/'.pages-dist').resolve()
if out==root or root in out.parents and out.name!='.pages-dist':
    raise SystemExit('Use .pages-dist or a separate output directory')
if out.exists():shutil.rmtree(out)
out.mkdir(parents=True)
for p in root.iterdir():
    if p.name in {'.git','.github','.pages-dist','build-pages.py','README.md','__pycache__'} or p==out:continue
    if p.is_dir():shutil.copytree(p,out/p.name)
    elif p.is_file():shutil.copy2(p,out/p.name)
if not (root/'routing.js').exists():
    print('No routing.js yet: existing site copied without alteration.')
    sys.exit(0)
html=(root/'index.html').read_text()
paths=dict(re.findall(r"(?:^|[,\{])\s*['\"]?([a-zA-Z-]+)['\"]?:'([a-z-]+)'",re.search(r'const paths=\{[^;]+',(root/'routing.js').read_text()).group()))
assert len(paths)>=30
titles={'inicio':'Silver Sport RD','marcadores':'Marcadores deportivos','analizador':'Análisis deportivo','pronostico':'Pronóstico NBA','analizador-chat':'Silver IA','filterPanel':'Análisis individual','noticias':'Noticias deportivas','multimedia':'Multimedia deportiva','lidom':'Pelota invernal dominicana','mi-boleto':'Mi boleto','ranking':'Ranking de jugadores'}
for key,slug in paths.items():
    name=titles.get(key,slug.replace('-',' ').title())
    content=html.replace('<base href="./">','<base href="../">',1)
    content=content.replace('>Silver Sport RD</h1>',f'>{name}</h1>',1)
    content=re.sub(r'<title>[^<]*</title>',f'<title>{name} | Silver Sport RD</title>',content,count=1)
    canonical='https://silversportrd.com/' if key=='inicio' else f'https://silversportrd.com/{slug}/'
    content=content.replace('rel="canonical" href="https://silversportrd.com/"',f'rel="canonical" href="{canonical}"',1).replace('property="og:url" content="https://silversportrd.com/"',f'property="og:url" content="{canonical}"',1)
    folder=out/slug;folder.mkdir(exist_ok=True);(folder/'index.html').write_text(content)
    assert len(re.findall('<h1\\b',content,re.I))==1 and canonical in content
privacy=(root/'privacidad.html').read_text().replace('<head>','<head><base href="../">',1).replace('https://silversportrd.com/privacidad.html','https://silversportrd.com/privacidad/')
(out/'privacidad').mkdir(exist_ok=True);(out/'privacidad'/'index.html').write_text(privacy)
assert (out/'portafolio.html').read_bytes()==(root/'portafolio.html').read_bytes()
assert (out/'ads.txt').read_bytes()==(root/'ads.txt').read_bytes()
assert 'static.cloudflareinsights.com/beacon.min.js' in html and 'adsterra-banners.js' in html
assert 'noindex' not in html
print(f'{len(paths)} routes generated; advertising, domain, and portfolio preserved.')
