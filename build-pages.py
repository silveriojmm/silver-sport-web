#!/usr/bin/env python3
"""Generate fresh GitHub Pages routes from the current root document on each build."""
from pathlib import Path
import shutil,re,sys,json
from html import escape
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
# Route-specific metadata for the public editorial destinations users can actually visit.
# The same data is embedded in each rendered page so SPA navigation cannot restore the
# old generic title or metadata. Keep utility, ticket and account routes out of the sitemap.
seo={
    'inicio': ('Silver Sport RD | Marcadores, resultados NBA y LIDOM',
               'Consulta marcadores en vivo, resultados deportivos, calendarios, posiciones, estadísticas y resúmenes de NBA, LIDOM, MLB y NHL, en horario dominicano.'),
    'marcadores': ('Marcadores en vivo y resultados de hoy | Silver Sport RD',
                   'Consulta los marcadores deportivos de hoy y jornadas anteriores de NBA, LIDOM, MLB y NHL: estados de partidos, calendarios y resultados finales.'),
    'nba': ('NBA hoy: marcadores, resultados y estadísticas | Silver Sport RD',
            'Consulta resultados NBA, marcadores en vivo, calendario de partidos, estadísticas de jugadores y equipos, posiciones y noticias de baloncesto.'),
    'lidom': ('LIDOM hoy: resultados, marcadores y posiciones | Silver Sport RD',
              'Sigue la pelota invernal dominicana (LIDOM): resultados de hoy, marcadores, calendario, tabla de posiciones y estadísticas de los equipos.'),
    'mlb': ('MLB hoy: resultados y marcadores de Grandes Ligas | Silver Sport RD',
            'Consulta marcadores, resultados, calendario y estadísticas del béisbol de Grandes Ligas (MLB) en Silver Sport RD.'),
    'nhl': ('NHL hoy: marcadores, resultados y calendario | Silver Sport RD',
            'Consulta partidos, marcadores en vivo, resultados y estadísticas del hockey sobre hielo de la NHL, en horario dominicano.'),
    'noticias': ('Noticias deportivas de NBA, LIDOM, MLB y NHL | Silver Sport RD',
                 'Consulta la actualidad del deporte, noticias, novedades y contenidos sobre baloncesto, béisbol y hockey en Silver Sport RD.'),
    'multimedia': ('Resúmenes deportivos y videos NBA, LIDOM y NHL | Silver Sport RD',
                   'Encuentra resúmenes y videos de los partidos recientes de NBA, LIDOM y NHL, organizados por liga y fecha.'),
    'pronostico': ('Análisis y pronóstico NBA de hoy | Silver Sport RD',
                  'Análisis estadístico NBA: puntos, rebotes, asistencias, rendimiento reciente e históricos de jugadores. Pronósticos orientativos, sin garantías de resultados.'),
}
def with_seo(content,key):
    title,description=seo.get(key,seo['inicio'])
    if key not in seo:
        title=titles.get(key,paths[key].replace('-',' ').title())+' | Silver Sport RD'
    for pattern,value in [
      (r'<title>[^<]*</title>',f'<title>{escape(title)}</title>'),
      (r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{escape(description,quote=True)}">'),
      (r'<meta property="og:title" content="[^"]*">',f'<meta property="og:title" content="{escape(title,quote=True)}">'),
      (r'<meta property="og:description" content="[^"]*">',f'<meta property="og:description" content="{escape(description,quote=True)}">'),
    ]:
        content,count=re.subn(pattern,lambda _:value,content,count=1)
        assert count==1,pattern
    metadata=json.dumps(seo,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    marker='<script type="application/json" id="ss-route-seo">'+metadata+'</script>'
    assert '</head>' in content and 'id="ss-route-seo"' not in content
    if key in {'inicio','lidom'}:
        cover='https://silversportrd.com/silver-sport-portada-lidom.webp'
        for old,new in [
            ('property="og:image" content="https://silversportrd.com/silver-sport-whatsapp.jpg"', f'property="og:image" content="{cover}"'),
            ('property="og:image:secure_url" content="https://silversportrd.com/silver-sport-whatsapp.jpg"', f'property="og:image:secure_url" content="{cover}"'),
            ('property="og:image:type" content="image/jpeg"','property="og:image:type" content="image/webp"'),
            ('property="og:image:width" content="1200"','property="og:image:width" content="1600"'),
            ('property="og:image:height" content="630"','property="og:image:height" content="711"'),
        ]:
            assert content.count(old)==1,old
            content=content.replace(old,new,1)
        marker+=f'<link rel="image_src" href="{cover}">'
    if key=='inicio':
        webpage={
            '@context':'https://schema.org',
            '@type':'WebPage',
            '@id':'https://silversportrd.com/#webpage',
            'url':'https://silversportrd.com/',
            'name':title,
            'description':description,
            'inLanguage':'es-DO',
            'isPartOf':{'@type':'WebSite','name':'Silver Sport RD','url':'https://silversportrd.com/'},
            'primaryImageOfPage':{
                '@type':'ImageObject',
                'contentUrl':cover,
                'url':cover,
                'width':1600,
                'height':711,
                'caption':'Silver Sport RD: pelota invernal dominicana, LIDOM Round Robin, NBA, MLB y NHL'
            }
        }
        organization={
            '@context':'https://schema.org',
            '@type':'Organization',
            '@id':'https://silversportrd.com/#organization',
            'name':'Silver Sport RD',
            'url':'https://silversportrd.com/',
            'description':'Portal deportivo digital de República Dominicana con marcadores, resultados y estadísticas de NBA, LIDOM, MLB y NHL.',
            'areaServed':{'@type':'Country','name':'República Dominicana'},
            'logo':{'@type':'ImageObject','url':'https://silversportrd.com/silver-sport-192.png','width':192,'height':192},
            'image':webpage['primaryImageOfPage']
        }
        webpage['publisher']={'@id':organization['@id']}
        marker+='<script type="application/ld+json">'+json.dumps(organization,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+'</script>'
        marker+='<script type="application/ld+json">'+json.dumps(webpage,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+'</script>'
    content=content.replace('</head>',marker+'\n</head>',1)
    content,count=re.subn(r'pages\.js\?v=[^"\s]+','pages.js?v=seo-20261226',content,count=1)
    assert count==1
    return content
(out/'index.html').write_text(with_seo(html,'inicio'))
for key,slug in paths.items():
    name=titles.get(key,slug.replace('-',' ').title())
    content=html.replace('<base href="./">','<base href="../">',1)
    content=content.replace('>Silver Sport RD</h1>',f'>{name}</h1>',1)
    content=with_seo(content,key)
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
player_dir=out/'jugador'
player_dir.mkdir(exist_ok=True)
shutil.copy2(root/'jugador.html',player_dir/'index.html')
print(f'{len(paths)} routes generated; advertising, domain, and portfolio preserved.')
