#!/usr/bin/env python3
"""Kinas. Suranda visus ≥15 s vaizdo įrašus, atpažįsta tų pačių filmų kopijas ir kalbas, o naujus siūlo savininkui (kine – ✓ arba ×).
Paruošia duomenys/filmai/<id>.mp4 (iki 540 taškų), <id>.jpg (10 kadrų juosta), <id>-p.jpg (plakato vaizdas) ir duomenys/kuriniai.json.
Žinomi filmai – mano/filmai.json. Originalus tik skaito. Jau paruoštų iš naujo nedaro."""
import colorsys, datetime as dt, json, os, re, shutil, subprocess, sys, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
CIA = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, f'{CIA}/rinkti')
from nustatymai import ARCHYVAI, KAT, N, SAKNYS, normal, tiesus
if not SAKNYS: sys.exit('Nenurodyta, kur projektai: mano/nustatymai.json')
SAK = SAKNYS[0]     # keliai – nuo pirmo projektų aplanko; kituose aplankuose – pilni
def pilnas(f): return tiesus(os.path.join(SAK, f))
K = f'{CIA}/duomenys/filmai'; TALP = f'{CIA}/.talpykla/video.json'; os.makedirs(K, exist_ok=True); os.makedirs(os.path.dirname(TALP), exist_ok=True)
Z = json.load(open(f'{CIA}/mano/filmai.json')) if os.path.exists(f'{CIA}/mano/filmai.json') else dict(filmai=[], neskaityti=[])
ZINOMI = {p['id'] for p in json.load(open(f'{CIA}/duomenys/projektai.json'))['projektai']} if os.path.exists(f'{CIA}/duomenys/projektai.json') else set(KAT)
KALBOS = dict(lt='Lietuviškai', de='Vokiškai', en='Angliškai', ua='Ukrainietiškai', uk='Ukrainietiškai', ru='Rusiškai', pl='Lenkiškai')
def run(*a):
    # rašoma į laikiną vardą: nutraukus darbą, nukirstas filmukas ar plakatas neliks palaikytas baigtu
    g = a[-1]; t = os.path.join(os.path.dirname(g), '.ruosiamas-' + os.path.basename(g)); subprocess.run([*a[:-1], t], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(t, g)
def raw(*a): return subprocess.run(['ffmpeg', '-v', 'error', *a, '-f', 'rawvideo', '-'], capture_output=True, timeout=60).stdout

# ---------- kas yra diske ----------
def dydis(f):
    try: return os.path.getsize(f)
    except OSError: return 0     # nutrūkusi nuoroda arba „Windows“ per ilgas kelias
def perziureti(f):
    s = os.stat(pilnas(f)); r = dict(f=f, m=int(s.st_mtime), b=s.st_size, t=0)
    try:
        o = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', pilnas(f)], capture_output=True, text=True, timeout=30).stdout)
        q = next(x for x in o['streams'] if x['codec_type'] == 'video'); r.update(t=round(float(o['format']['duration']), 2), w=q['width'], h=q['height'], g=any(x['codec_type'] == 'audio' for x in o['streams']))
        if r['t'] >= 15:   # atspaudas: 6 kadrai po 64 bitus – ta pati animacija kita kalba ar kitu dydžiu sutampa
            r['a'] = []
            for u in (.08, .24, .4, .56, .72, .88):
                p = raw('-ss', f"{r['t'] * u:.2f}", '-i', pilnas(f), '-frames:v', '1', '-vf', 'scale=9:8,format=gray'); r['a'].append(sum((p[y * 9 + x] > p[y * 9 + x + 1]) << (y * 8 + x) for y in range(8) for x in range(8)) if len(p) == 72 else None)
    except Exception: pass
    return r
def visi():
    sen = json.load(open(TALP)) if os.path.exists(TALP) else {}; F = []
    for d, ds, fs in (x for s in SAKNYS for x in os.walk(s)):
        d = tiesus(d); rel = (tiesus(os.path.relpath(d, SAK)) if d == SAK or d.startswith(SAK + '/') else d) + '/'; ds[:] = [x for x in ds if x not in ('node_modules', '.git', '.talpykla', '.next', 'cache')]
        if any(x in '/' + rel or rel.startswith(x + '/') for x in Z['neskaityti']): ds[:] = []; continue
        F += [tiesus(os.path.normpath(rel + f)) for f in fs if f.lower().endswith(('.mp4', '.mov', '.webm', '.m4v')) and dydis(f'{d}/{f}') > 200000]
    def v(f): s = os.stat(pilnas(f)); x = sen.get(f); return x if x and x['m'] == int(s.st_mtime) and x['b'] == s.st_size else perziureti(f)
    with ThreadPoolExecutor(5) as p: R = {r['f']: r for r in p.map(v, F)}
    json.dump(R, open(TALP, 'w'), ensure_ascii=False); return {f: r for f, r in R.items() if r['t'] >= 15 and r.get('a')}
def tas_pats(a, b):
    p = [(x, y) for x, y in zip(a['a'], b['a']) if x is not None and y is not None]
    return abs(a['t'] - b['t']) <= .4 and bool(p) and sum(bin(x ^ y).count('1') for x, y in p) / len(p) <= 1.5

# ---------- paruošimas ----------
def geriausias(f, r):
    """Plakatui – ryškiausias, raiškiausias kadras; tamsūs ir vientisi titrų kadrai krenta."""
    n = 26; st = r['h'] > r['w']; W = 24 if st else 44; p = raw('-i', f, '-vf', f"fps={n}/{r['t']:.3f},{'crop=iw:iw*.96:0:ih*.026,' if st else ''}scale={W}:24,format=rgb24", '-frames:v', str(n)); L = W * 24 * 3; g = (0, r['t'] * .3, 0)
    for i in range(len(p) // L):
        q = p[i * L:(i + 1) * L]; Y = [(q[j] * 3 + q[j + 1] * 6 + q[j + 2]) / 10 for j in range(0, L, 3)]; sod = sum(max(q[j:j + 3]) - min(q[j:j + 3]) for j in range(0, L, 3)) / (W * 24); vid = sum(Y) / len(Y); nuo = (sum((y - vid) ** 2 for y in Y) / len(Y)) ** .5
        kr = [sum(abs(Y[y * W + x] - Y[y * W + x + 1]) for y in range(24)) for x in range(W - 1)]; u = (i + .5) / n; bal = nuo * 1.1 + sod * .7 + sum(kr) / 24 / W * 3 - (60 if vid < 45 or vid > 235 else 0) - (25 if u < .06 or u > .84 else 0)
        x0 = 0 if st else max(range(W - 23), key=lambda x: sum(kr[x:x + 22])) / W
        if bal > g[0]: g = (bal, u * r['t'], x0)
    return g[1], g[2]
def spalva(f):
    q = raw('-i', f, '-vf', 'scale=1:1,format=rgb24')[:3] or b'\x40\x40\x40'; h, l, s = colorsys.rgb_to_hls(*[x / 255 for x in q]); return '#%02x%02x%02x' % tuple(round(x * 255) for x in colorsys.hls_to_rgb(h, .19, min(.5, s * 1.2)))
def paruosti(i, f, r, x={}, juosta=True):
    p = pilnas(f)
    if not os.path.exists(f'{K}/{i}.mp4'):
        run('ffmpeg', '-y', '-i', p, '-vf', 'scale=540:-2' if r['h'] > r['w'] else 'scale=-2:540', '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', f'{K}/{i}.mp4')
    if not juosta: return None
    if not os.path.exists(f'{K}/{i}.jpg'): run('ffmpeg', '-y', '-i', p, '-vf', f"fps=10/{r['t']:.3f},scale=-2:300,tile=10x1", '-frames:v', '1', '-q:v', '5', f'{K}/{i}.jpg')
    P = f'{K}/{i}-p.jpg'
    if not os.path.exists(P):
        if x.get('plakatas'): run('ffmpeg', '-y', '-i', f"{SAK}/{x['plakatas']}", '-vf', x.get('kirpti', 'null') + ',scale=480:-2', '-frames:v', '1', '-q:v', '4', P)
        else:
            t, x0 = geriausias(p, r); t = x.get('kadras', t); x0 = x.get('nuo', x0)
            run('ffmpeg', '-y', '-ss', f'{t:.2f}', '-i', p, '-vf', ('crop=iw:iw*.96:0:ih*.026' if r['h'] > r['w'] else f'crop=ih*1.0417:ih:min(iw-ih*1.0417\\,iw*{x0:.3f}):0') + ',scale=480:-2', '-frames:v', '1', '-q:v', '4', P)
    return spalva(P)

# ---------- priskyrimas ----------
def kamienas(f): return re.sub(r'[-_.](lt|de|en|ua|uk|ru|pl|g|\d{3,4}p?|mazas|telefonui|final|v\d)$', '', os.path.splitext(os.path.basename(f))[0].lower())
def kalba(f): m = re.search(r'[-_.](lt|de|en|ua|uk|ru|pl)(?:[-_.]\w{1,10})?\.\w+$', f.lower()); return KALBOS[m[1]] if m else ''
def projektas(f):
    s = next((s for s in sorted(ARCHYVAI + SAKNYS, key=len, reverse=True) if pilnas(f).startswith(s + '/')), SAK)
    if os.path.exists(f'{s}/.git'): return normal(os.path.basename(s))
    n = normal(tiesus(os.path.relpath(pilnas(f), s)).split('/')[0]); return n if n in ZINOMI else ''
def pavadinimas(f):
    d = os.path.dirname(f); s = os.path.splitext(os.path.basename(f))[0]
    while d and d != os.path.dirname(d):
        e = pilnas(f'{d}/episodes/{s}.json')
        if os.path.exists(e):
            try: return json.load(open(e)).get('title') or s
            except ValueError: break
        d = os.path.dirname(d)
    s = re.sub(r'[-_]+', ' ', kamienas(f)).strip()
    if re.search(r'[0-9a-f]{16}', s): return 'Įrašas be pavadinimo'
    return s[:1].upper() + s[1:]
def zodziai(s): return {z for z in re.split(r'[^a-z0-9ąčęėįšųūž]+', s.lower()) if len(z) > 4}
def main():
    if not shutil.which('ffmpeg') or not shutil.which('ffprobe'):
        if not os.path.exists(f'{CIA}/duomenys/kuriniai.json'): json.dump([], open(f'{CIA}/duomenys/kuriniai.json', 'w'))
        return print('Kinas praleistas: šiame kompiuteryje nėra ffmpeg')
    V = visi(); kur, turi, liko, darbai = [], {}, set(V), []; suma = dict(filmai=0, versijos=0, laukia=0)
    for x in Z['filmai']:
        r = V.get(x['kelias'])
        if not r: print('NĖRA FAILO', x['kelias'], file=sys.stderr); continue
        k = dict(id=x['id'], projektas=x['projektas'], rusis='filmas', pav=x['pav'], data=x['data'], trukme=round(r['t']), stacias=r['h'] > r['w'], yt=x.get('yt', '')); vr = []; suma['filmai'] += 1; liko.discard(x['kelias']); S = [r]; darbai.append((k, x['kelias'], r, x))
        if x.get('pilnas'): k['pilnas'] = 1
        for j, v in enumerate(x.get('versijos', []), 1):
            q = V.get(v['kelias'])
            if not q: print('NĖRA FAILO', v['kelias'], file=sys.stderr); continue
            S.append(q)
            if v.get('pav'): vr.append(dict(id=f"{x['id']}-v{j}", pav=v['pav'], trukme=round(q['t']))); darbai.append((None, v['kelias'], q, dict(id=vr[-1]['id'])))
        for f in list(liko):
            if any(f == q['f'] or tas_pats(V[f], q) or kamienas(f) == kamienas(q['f']) and projektas(f) == projektas(q['f']) and abs(V[f]['t'] - q['t']) <= .4 for q in S): liko.discard(f); suma['versijos'] += 1
        if vr: k['versijos'] = [dict(id=x['id'], pav=x.get('versija') or kalba(x['kelias']) or 'Pagrindinė', trukme=k['trukme'])] + vr
        turi[x['id']] = x; kur.append(k)
    # kas liko – laukia savininko: siūlymas ir priežastis
    while liko:
        f = max(liko, key=lambda f: (V[f]['g'], V[f]['h'] * V[f]['w'], -len(f), f)); r = V[f]; pr = projektas(f); G = [x for x in liko if x == f or tas_pats(V[x], r) or kamienas(x) == kamienas(f) and projektas(x) == pr and abs(V[x]['t'] - r['t']) < 6]; liko -= set(G); suma['laukia'] += len(G)
        pav = pavadinimas(f); siulo, ko, kodel = 'filmas', '', 'naujas pavadinimas'
        tas = next((i for i, x in turi.items() if x['pav'].lower() == pav.lower()), None) or next((i for i, x in turi.items() if projektas(x['kelias']) == pr and kamienas(x['kelias']) == kamienas(f)), None) or next((i for i, x in turi.items() if zodziai(kamienas(f)) & zodziai(kamienas(x['kelias']) + ' ' + x['id'])), None)
        if re.search(r'(^|/)(tests?|e2e|audit[^/]*|qc|tmp)/', f): siulo, kodel = 'ne', 'testo įrašas'
        elif re.search(r'atmest|senas|backup', f): siulo, kodel = 'ne', 'atmestas variantas'
        elif tas: siulo, ko, kodel = 'versija', tas, 'panašus pavadinimas'
        jd = not r['g'] or bool(re.search(r'juodrast|draft', ' '.join(G)))
        if siulo == 'filmas' and jd: kodel = 'juodraštis be garso' if not r['g'] else 'juodraštis'
        i = 'k-' + re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', f'{pr or "kita"}-{kamienas(f)}').encode('ascii', 'ignore').decode().lower()).strip('-')[:56]
        if any(k['id'] == i for k in kur): i += f"-{round(r['t'])}"
        k = dict(id=i, projektas=pr, rusis='filmas', pav=pav, data=dt.date.fromtimestamp(min(V[x]['m'] for x in G)).isoformat(), trukme=round(r['t']), stacias=r['h'] > r['w'], yt='', kand=dict(siulo=siulo, ko=ko, kodel=kodel), **(dict(juod=1) if jd else {})); kur.append(k); darbai.append((k, f, r, dict(id=i)))
    def vienas(a): k, f, r, x = a; s = paruosti(x['id'], f, r, x, juosta=bool(k)); return k and k.update(sp=s)
    with ThreadPoolExecutor(3) as p: list(p.map(vienas, darbai))
    kur += list(laidos())
    json.dump(kur, open(f'{CIA}/duomenys/kuriniai.json', 'w'), ensure_ascii=False, indent=0)
    print(f"Kinas: {len(V)} įrašai ≥15 s – {suma['filmai']} filmai, {suma['versijos']} jų kopijos ir kalbos, {suma['laukia']} laukia tavo sprendimo ({sum('kand' in k for k in kur)} darbai)")
def laidos():
    """Laidos: pavadinimas, data ir YouTube numeris iš transkripcijų rodyklės; viršelis – pačios laidos."""
    f = N['laidos'] and pilnas(N['laidos']['rodykle'])
    if not f or not os.path.exists(f): return
    for l in open(f):
        c = [x.strip() for x in l.split('|')]
        if len(c) > 12 and re.fullmatch(r'\d\d', c[1]):
            m = re.search(r'v=([\w-]{11})', c[12]); hh, mm, ss = map(int, c[5].split(':')); i = f'tn-{c[1]}'; P = f'{K}/{i}-p.jpg'
            if m and not os.path.exists(P):
                for q in ('maxresdefault', 'hqdefault'):
                    try: d = urllib.request.urlopen(f'https://i.ytimg.com/vi/{m[1]}/{q}.jpg', timeout=10).read(); open(P, 'wb').write(d); break
                    except OSError: pass
            yield dict(id=i, projektas=N['laidos']['projektas'], rusis='laida', pav=c[3], data=c[2], trukme=hh * 3600 + mm * 60 + ss, yt=m[1] if m else '', **(dict(sp=spalva(P)) if os.path.exists(P) else {}))
if __name__ == '__main__': main()
