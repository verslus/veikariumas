#!/usr/bin/env python3
"""Viskas, kas asmeniška, yra aplanke mano/ : nustatymai.json (kur projektai, miesto vardas), katalogas.txt (projektų aprašymai),
filmai.json (žinomi filmai). Kodas tų failų nekeičia, todėl jį atnaujinus jie lieka.

  python3 rinkti/nustatymai.py                                           # kur šiame kompiuteryje rasta projektų ir kas nustatyta
  python3 rinkti/nustatymai.py --sukurti ~/Projektai --miestas "Vardas"   # pradžia: sukuria mano/ (esamų failų neperrašo)
  python3 rinkti/nustatymai.py --katalogas                                # prideda eilutes projektams, kurie dar neaprašyti
"""
import collections, glob, hashlib, json, os, re, subprocess, sys, unicodedata
WIN = os.name == 'nt'
# „Windows“ failus skaito sena koduote, todėl programa pati pasileidžia iš naujo su UTF-8
if WIN and not sys.flags.utf8_mode and os.path.isfile(sys.argv[0]): sys.exit(subprocess.call([sys.executable, *sys.argv], env={**os.environ, 'PYTHONUTF8': '1'}))
def tiesus(k):
    """Kelias visur su „/“: „Windows“ rašo C:\\a\\b, o tą patį diską – ir c:, ir C:."""
    if not WIN: return k
    k = re.sub(r'^//[?.]/(?=[A-Za-z]:)', '', k.replace('\\', '/')); return k[:1].upper() + k[1:] if k[1:2] == ':' else k
CIA = tiesus(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); H = tiesus(os.path.expanduser('~'))
def kelias(k): return tiesus(os.path.normpath(os.path.expanduser(k)))
def trumpas(k): return k[len(H):] if k.startswith(H + '/') else k     # „/Projektai“ – kad tiktų ir seniems įrašams iš kito vartotojo aplanko
N = dict(miestas='Veikariumas', projektai=[], archyvas=[], seni_keliai=[], claude='~/.claude/projects', codex='~/.codex', git_autoriai='', praleisti=['node_modules'],
    be_aplanko=[], gyvi=[], aliasai={}, vardu_galunes=[], seimos={}, vartai='', laidos=None, youtube=[], serveris='')
_f = f'{CIA}/mano/nustatymai.json'
if os.path.exists(_f): N.update(json.load(open(_f, encoding='utf8')))
SAKNYS = [k for k in map(kelias, N['projektai']) if os.path.isdir(k)]; ARCHYVAI = [k for k in map(kelias, N['archyvas']) if os.path.isdir(k)]

def normal(n):
    n = unicodedata.normalize('NFC', n.strip()); A = N['aliasai']
    if n in A: return A[n]
    g = next((g for g in N['vardu_galunes'] if n.endswith(g)), ''); b = n[:-len(g)] if g else n
    return A.get(b, b)

# katalogas.txt: id | pavadinimas | sritis | forma | šeima | adresas | aprašymas | žymos
KAT = {}
if os.path.exists(f'{CIA}/mano/katalogas.txt'):
    for l in open(f'{CIA}/mano/katalogas.txt', encoding='utf8'):
        if l.startswith('#') or not l.strip(): continue
        i, pav, sr, fo, se, url, ap, zy = ([x.strip() for x in l.split('|')] + [''] * 8)[:8]
        KAT[i] = dict(pav=pav, sritis=sr, forma=fo, seima=se, url=f'https://{i}' if url == '+' else url, apie=ap, nuolatinis='nuolatinis' in zy, siulau=zy if zy in ('naudoju', 'archyvas') else '')

# kryptys.txt: id | tikslas, į kurį projektas jau plaukia (spėjimas) | siūlomas tikslas | siūlomas žingsnis. Tikslai: uz en sa k4 k5
KRYPTYS = {}
if os.path.exists(f'{CIA}/mano/kryptys.txt'):
    for l in open(f'{CIA}/mano/kryptys.txt', encoding='utf8'):
        if l.startswith('#') or not l.strip(): continue
        i, kr, ti, zi = ([x.strip() for x in l.split('|')] + [''] * 4)[:4]; KRYPTYS[i] = dict(**({'kryptis': kr} if kr else {}), **({'zingsnis': [ti, zi]} if ti else {}))

# projektui be aprašymo – pavadinimas ir trumpas aprašymas iš jo paties README arba package.json, forma – iš žodžių
BENDROS = 'deze pastatas lentyna ekranas stalas lagaminas kompasas diskas tvirtove medis tiltas laivas ziburys veliava egle automobilis lenta'.split()     # kai apie projektą nežinoma nieko: kad miestas nebūtų iš vienodų dėžių
ZODZIAI = [('zaidimai', 'kamuolys', r'basket|football|soccer|krepš|sport'), ('zaidimai', 'zvaigzde', r'space|rocket|kosmos'), ('zaidimai', 'trofejus', r'\bgame|žaidim|zaidim|puzzle|quiz'), ('irankiai', 'monetos', r'financ|budget|money|invoice|finans|biudžet|sąskait'),
    ('irankiai', 'kalendorius', r'calendar|schedul|planner|kalendor|plan(ai|as)\b'), ('irankiai', 'laiskas', r'\bmail|newsletter|laišk|pašt'), ('istorijos', 'mikrofonas', r'podcast|tinklalaid'), ('istorijos', 'kamera', r'video|film|movie'), ('irankiai', 'nata', r'music|audio|sound|muzik|gars'),
    ('irankiai', 'debesis', r'weather|orai\b|orų'), ('irankiai', 'pokalbis', r'\bchat|\bbot\b|pokalb'), ('seimai', 'sirdis', r'family|wedding|birthday|šeim|vestuv|gimtadien'), ('irankiai', 'grafikas', r'dashboard|analytic|chart|statist'), ('irankiai', 'telefonas', r'android|\bios\b|mobile app'),
    ('irankiai', 'kompasas', r'travel|trip|\bmap|kelion|žemėlap'), ('irankiai', 'knyga', r'\bbook|recipe|notes|knyg|recept|užraš'), ('irankiai', 'pastatas', r'portfolio|landing|homepage|website|svetain')]
def atspeti(v, d):
    pav, ap, url = '', '', f'https://{v}' if re.fullmatch(r'[a-z0-9-]+(\.[a-z0-9-]+)+', v) and v.rsplit('.', 1)[1] in ('com', 'lt', 'app', 'dev', 'io', 'net', 'org', 'eu', 'de', 'me', 'ai', 'site') else ''
    for f in sorted(glob.glob(f'{glob.escape(d)}/[Rr][Ee][Aa][Dd][Mm][Ee]*')) if d else []:
        try: t = open(f, encoding='utf8', errors='ignore').read(6000)
        except OSError: continue
        m = re.search(r'^#\s+(.+)$', t, re.M); pav = re.sub(r'[*_`\[\]]|\(.*?\)|<.*?>', '', m[1]).strip() if m else ''
        ap = next((re.sub(r'\s+', ' ', re.sub(r'[*_`]|\[([^\]]*)\]\([^)]*\)', r'\1', x)).strip() for x in re.split(r'\n\s*\n', t) if re.match(r'\s*[^\W\d_]', x) and len(x) > 15), '')
        break
    try: p = json.load(open(f'{d}/package.json', encoding='utf8')); ap = p.get('description') or ap
    except (OSError, ValueError, AttributeError): pass
    s = f'{v} {pav} {ap}'.lower(); sr, fo = next(((a, b) for a, b, r in ZODZIAI if re.search(r, s)), ('irankiai', BENDROS[hashlib.sha1(v.encode()).digest()[0] % len(BENDROS)]))
    if not pav or len(pav) > 40: pav = re.sub(r'[-_]+', ' ', v if url else re.sub(r'\.\w+$', '', v)).strip(); pav = pav if url else pav[:1].upper() + pav[1:]
    if len(ap) > 110: ap = ap[:108].rsplit(' ', 1)[0].rstrip(',;:') + '…'
    return dict(pav=pav, apie=ap, sritis=sr, forma=fo, url=url)

def paieska():
    """Tėviniai aplankai, kuriuose daugiausia projektų: pagal pokalbių darbo aplankus."""
    K, D = collections.Counter(), set()
    for f in glob.glob(f"{kelias(N['claude'])}/*/*.jsonl") + glob.glob(f"{kelias(N['codex'])}/*sessions/**/*.jsonl", recursive=True):
        try:
            with open(f, 'rb') as h: m = re.search(rb'"cwd":"([^"]+)"', h.read(60000))
        except OSError: continue
        if m: D.add(tiesus(json.loads(b'"' + m[1] + b'"')))
    for c in D:
        d = c
        while d not in (H, os.path.dirname(d)) and not os.path.exists(f'{d}/.git'): d = os.path.dirname(d)
        if d in (H, os.path.dirname(d)): d = c if c != d and os.path.isdir(c) else ''     # projektas be git – pats darbo aplankas
        v = d[len(H):] if d.startswith(H + '/') else d if WIN else ''
        if v and os.path.dirname(d) != H + '/.claude' and '/.' not in v and not v.startswith('/AppData/'): K[d] += 1
    T = collections.defaultdict(set)
    for d in K: T[os.path.dirname(d)].add(os.path.basename(d))
    return sorted(T.items(), key=lambda x: -len(x[1]))
ANTRASTE = '''# Vienas projektas – viena eilutė. Kas čia neparašyta, tą miestas atspėja iš projekto README.
# id | pavadinimas | sritis | forma | šeima | adresas (+ = https://id, tuščia = nėra) | aprašymas iki 60 ženklų | žymos (nuolatinis, naudoju, archyvas)
# sritis: praktika istorijos zaidimai ramybe seimai irankiai mokslas
# forma: FORMOS
'''
def rasyti(f, t):
    if os.path.exists(f): return print('jau yra, neliečiu:', os.path.relpath(f, CIA))
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w', encoding='utf8').write(t); print('sukurta:', os.path.relpath(f, CIA))
def formos(): return ' '.join(re.findall(r'^  (\w+)\(b, ', open(f'{CIA}/js/miniatiuros.js', encoding='utf8').read(), re.M))
if __name__ == '__main__' and '--sukurti' in sys.argv:
    a = sys.argv[sys.argv.index('--sukurti') + 1:]; m = a[a.index('--miestas') + 1] if '--miestas' in a else 'Veikariumas'; ks = [k for k in (a[:a.index('--miestas')] if '--miestas' in a else a)]
    bl = [k for k in ks if not os.path.isdir(kelias(k))]
    if bl or not ks: sys.exit(f'Nėra tokio aplanko: {bl}' if bl else 'Nurodyk bent vieną aplanką, kuriame guli projektai')
    rasyti(_f, json.dumps(dict(miestas=m, projektai=[kelias(k).replace(H, '~', 1) for k in ks], archyvas=[], praleisti=['node_modules'], aliasai={}, seimos={}, youtube=[], serveris=''), ensure_ascii=False, indent=1) + '\n')
    rasyti(f'{CIA}/mano/katalogas.txt', ANTRASTE.replace('FORMOS', formos())); rasyti(f'{CIA}/mano/filmai.json', '{"neskaityti": [], "filmai": []}\n')
elif __name__ == '__main__' and '--katalogas' in sys.argv:
    P = [p for p in json.load(open(f'{CIA}/duomenys/projektai.json', encoding='utf8'))['projektai'] if p['id'] not in KAT]
    with open(f'{CIA}/mano/katalogas.txt', 'a', encoding='utf8') as h:
        for p in P: h.write(' | '.join(x.replace('|', '/') for x in (p['id'], p['pav'], p['sritis'], p['forma'], p['seima'], '+' if p['url'] == f"https://{p['id']}" else p['url'], p['apie'], '')).rstrip() + '\n')
    print('Pridėta eilučių:', len(P))
elif __name__ == '__main__':
    print('Nustatyta:', ', '.join(N['projektai']) or 'dar nieko (mano/nustatymai.json → "projektai")')
    for t, ps in [x for x in paieska() if '/Application Support/' not in x[0]][:12]: print(f"  {t.replace(H, '~')} – {len(ps)} su pokalbiais: {', '.join(sorted(ps)[:8])}{' …' if len(ps) > 8 else ''}")
