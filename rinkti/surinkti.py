#!/usr/bin/env python3
"""Surenka projektų istoriją šiame kompiuteryje. Skaito TIK: mano/nustatymai.json nurodytus projektų aplankus (git istoriją)
ir Claude Code bei Codex pokalbių failus. Į duomenys/projektai.json rašo tik suskaičiuotus dydžius – jokio pokalbių teksto.

  python3 rinkti/surinkti.py            # surinkti
"""
import collections, datetime as dt, glob, hashlib, json, multiprocessing as mp, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nustatymai import CIA, N, SAKNYS, ARCHYVAI, KAT, KRYPTYS, WIN, atspeti, kelias, normal, tiesus, trumpas
TALP = f'{CIA}/.talpykla'; os.makedirs(TALP, exist_ok=True)
VERSIJA = 3          # pakeitus skaičiavimą, pakelk – talpykla nebegalios
PERTRAUKA = 5        # min.: ilgesnis tarpas tarp įvykių nelaikomas darbu

def savaite(d): y, w, _ = d.isocalendar(); return f'{y}-W{w:02}'
def vardas_is_kelio(k):
    m = VARDAS.search(tiesus(k or '') + '/')
    return m and (VIENI.get(m.group(0).rstrip('/')) or m.group(1) and normal(m.group(1)))

TS = re.compile(rb'"timestamp":"(\d{4}-\d\d-\d\dT\d\d:\d\d)')
# projekto vardas iš kelio: <šaknis>/<projektas>/…; ilgesnė šaknis pirma, kad archyvas netaptų projektu
VIENI = {trumpas(s): os.path.basename(s) for s in SAKNYS if os.path.exists(f'{s}/.git')}
VARDAS = re.compile('(?:' + '|'.join([re.escape(k) + '(?=/)' for k in VIENI] + ['(?:' + '|'.join(re.escape(trumpas(s)) for s in sorted(ARCHYVAI + SAKNYS + [kelias(x) for x in N['seni_keliai']], key=len, reverse=True)) + r')/([^/"\\]+)']) + ')', re.I if WIN else 0)
SK = r'(?:/|\\+)' if WIN else '/'     # pokalbio faile „Windows“ kelias užrašytas su \\ arba \\\\
KEL = re.compile(('(?:' + '|'.join(SK.join(map(re.escape, trumpas(s).split('/'))) for s in SAKNYS) + ')' + SK + r'([A-Za-z0-9][^/"\\ ]+)' + SK).encode(), re.I if WIN else 0)
def minute(s): return int(dt.datetime.fromisoformat(s + '+00:00').timestamp() // 60)

def claude(f):
    minutes, zet, cwd, kel = set(), {}, collections.Counter(), collections.Counter()
    with open(f, 'rb') as h:
        for l in h:
            m = TS.search(l[:4000]) or TS.search(l)
            if m and (b'"type":"assistant"' in l or b'"type":"user"' in l): minutes.add(m.group(1).decode())
            if b'"type":"assistant"' in l and b'"usage"' in l:
                try: d = json.loads(l)
                except ValueError: continue
                if d.get('type') != 'assistant': continue
                g = d.get('message') or {}; u = g.get('usage') or {}
                cwd[d.get('cwd') or ''] += 1
                for a in KEL.findall(l): kel[a.decode('utf8', 'ignore')] += 1
                if u: zet[f"{g.get('id')}|{d.get('requestId')}"] = (d.get('timestamp', '')[:16],
                        (u.get('input_tokens') or 0) + (u.get('cache_creation_input_tokens') or 0) + (u.get('output_tokens') or 0))
    return dict(minutes=sorted(minutes), zet=zet, cwd=cwd.most_common(3), kel=kel.most_common(5))

def codex(f):
    minutes, zet, cwd, kel, prev = set(), {}, collections.Counter(), collections.Counter(), 0
    with open(f, 'rb') as h:
        for l in h:
            m = TS.search(l[:300])
            if m: minutes.add(m.group(1).decode())
            if b'"cwd"' in l[:6000] and (b'"turn_context"' in l[:200] or b'"session_meta"' in l[:200]):
                try: cwd[(json.loads(l).get('payload') or {}).get('cwd') or ''] += 1
                except ValueError: pass
            for a in KEL.findall(l[:20000]): kel[a.decode('utf8', 'ignore')] += 1
            if b'"token_count"' in l[:400]:
                try: t = (((json.loads(l)['payload'].get('info') or {}).get('total_token_usage')) or {})
                except (ValueError, KeyError): continue
                v = (t.get('input_tokens') or 0) - (t.get('cached_input_tokens') or 0) + (t.get('output_tokens') or 0)
                if v > prev and m: zet[f'{f}|{len(zet)}'] = (m.group(1).decode(), v - prev); prev = v
    return dict(minutes=sorted(minutes), zet=zet, cwd=cwd.most_common(3), kel=kel.most_common(5))

def darbas(a):
    rusis, f = a
    try: st = os.stat(f)
    except OSError: return rusis, f, None
    k = f'{TALP}/{hashlib.sha1(f"{VERSIJA}{KEL.pattern}{f}{st.st_size}{int(st.st_mtime)}".encode()).hexdigest()}.json'
    if os.path.exists(k): return rusis, f, json.load(open(k))
    try: r = (claude if rusis == 'c' else codex)(f)
    except OSError as e: print('neperskaityta', f, e, file=sys.stderr); return rusis, f, None
    json.dump(r, open(k, 'w')); return rusis, f, json.loads(json.dumps(r))

def git(d, *a): return subprocess.run(['git', '-C', d, *a], capture_output=True, text=True).stdout
# svetimų bibliotekų kopijose skaičiuojami tik savi įrašai
PASTAS = subprocess.run(['git', 'config', '--global', 'user.email'], capture_output=True, text=True).stdout.strip()
SAVI = re.compile(N['git_autoriai'] or '|'.join([re.escape(PASTAS)] * bool(PASTAS) + ['@anthropic', 'codex@']) if N['git_autoriai'] or PASTAS else '', re.I)

def main():
    proj = {}
    def P(v): return proj.setdefault(v, dict(id=v, git=collections.Counter(), min={}, zet=collections.Counter(), pok=collections.defaultdict(set), kopijos=[], archyve=False, tikslu=0, spejama=0))
    def aplankai(s): return [os.path.basename(s)] if s in SAKNYS and os.path.exists(f'{s}/.git') else sorted(n for n in os.listdir(s) if n[0] not in '._' and os.path.isdir(f'{s}/{n}') and n not in N['praleisti'])
    for s in SAKNYS:
        for n in aplankai(s): P(normal(n)).setdefault('aplankai', []).append(s if os.path.exists(f'{s}/.git') else f'{s}/{n}')
    gyvi = set(proj)
    for s in ARCHYVAI:
        for n in aplankai(s): v = normal(n); p = P(v); p['kopijos'].append(f'{s}/{n}'); p['archyve'] = v not in gyvi and v not in N['gyvi']
    for v in N['be_aplanko']: P(v)
    # git: visų šakų įrašai, tas pats sha skaičiuojamas kartą
    for v, p in proj.items():
        sha = {}
        for d in p.get('aplankai', []) + p['kopijos']:
            if os.path.exists(f'{d}/.git'):
                for l in git(d, 'log', '--all', '--format=%H %ad %ae', '--date=short').splitlines():
                    h, x, *e = l.split(' ', 2)
                    if SAVI.search((e or [''])[0]): sha[h] = x
        for x in sha.values(): p['git'][savaite(dt.date.fromisoformat(x))] += 1
        p['dienos'] = sorted(set(sha.values()))
    # pokalbiai
    fs = [('c', f) for f in glob.glob(f"{kelias(N['claude'])}/**/*.jsonl", recursive=True)] + \
         [('x', f) for r in ('sessions', 'archived_sessions') for f in glob.glob(f"{kelias(N['codex'])}/{r}/**/*.jsonl", recursive=True)]
    if not SAKNYS: sys.exit('Nenurodyta, kur projektai. Pradžia: python3 rinkti/nustatymai.py')
    print(len(fs), 'pokalbių failų', file=sys.stderr)
    matyti, minutes, be = {}, collections.defaultdict(set), collections.Counter(); seniausia = '9'
    try: pool = mp.Pool(); eile = pool.imap_unordered(darbas, fs, 4)
    except (OSError, ImportError): pool = None; eile = map(darbas, fs)     # smėliadėžėje lygiagretūs procesai gali būti uždrausti
    for i, (rusis, f, r) in enumerate(eile):
        if i % 500 == 0: print(i, file=sys.stderr)
        if not r or not r['minutes']: continue
        seniausia = min(seniausia, r['minutes'][0])
        v, tikslu = None, False
        for c, _ in r['cwd']:
            v = vardas_is_kelio(c)
            if v in proj: tikslu = True; break
            v = None
        if not v:
            kel = collections.Counter()
            for a, k in r['kel']: kel[normal(a)] += k
            kel = {a: k for a, k in kel.items() if a in proj}
            if kel:
                a = max(kel, key=kel.get)
                if kel[a] >= .6 * sum(kel.values()) and kel[a] >= 5: v = a
        if not v: be[rusis] += len(r['minutes']); continue
        p = proj[v]; ses = tiesus(f).split('/subagents/')[0].removesuffix('.jsonl')
        ms = [minute(x) for x in r['minutes']]
        pilnos = set(ms)
        for a, b in zip(ms, ms[1:]):
            if 1 < b - a <= PERTRAUKA: pilnos.update(range(a, b))
        minutes[v] |= pilnos; p['tikslu' if tikslu else 'spejama'] += len(pilnos)
        for x in {m[:10] for m in r['minutes']}: p['pok'][savaite(dt.date.fromisoformat(x))].add(ses)
        for k, (t, n) in r['zet'].items():
            if t and k not in matyti: matyti[k] = 1; p['zet'][savaite(dt.date.fromisoformat(t[:10]))] += n
    if pool: pool.close(); pool.join()
    kiek = collections.Counter(m for ms in minutes.values() for m in ms)     # kai vienu metu vyksta keli pokalbiai, žmogaus minutė viena: „dalis“ ją padalija projektams, todėl savaitės suma tikra
    for v, ms in minutes.items():
        c = collections.Counter(); da = collections.Counter(); dien = set()
        for m in ms: d = dt.datetime.fromtimestamp(m * 60).date(); c[savaite(d)] += 1; da[savaite(d)] += 1 / kiek[m]; dien.add(d.isoformat())
        proj[v]['min'] = c; proj[v]['dalis'] = da; proj[v]['dienos'] = sorted(set(proj[v]['dienos']) | dien)
    out, be_apraso = [], []
    for v, p in proj.items():
        k = KAT.get(v)
        if not k: k = atspeti(v, (p.get('aplankai') or p['kopijos'] or [''])[0]); be_apraso.append(v)
        sav = sorted(set(p['git']) | set(p['min']) | set(p['zet']))
        if not p['dienos'] and k.get('nuo'): p['dienos'] = [k['nuo'], k.get('iki', k['nuo'])]
        out.append(dict(id=v, pav=k.get('pav', v), apie=k.get('apie', ''), sritis=k.get('sritis', 'irankiai'), forma=k.get('forma', 'deze'),
            url=k.get('url', ''), nuolatinis=bool(k.get('nuolatinis')), seima=k.get('seima', ''), siulau=k.get('siulau', ''), archyve=p['archyve'], kopijos=len(p['kopijos']), **KRYPTYS.get(v, {}),
            pirma=(p['dienos'] or [''])[0], paskutine=(p['dienos'] or [''])[-1], dienu=len(p['dienos']), dienos=p['dienos'],
            tikslu=round(p['tikslu'] / max(1, p['tikslu'] + p['spejama']), 2) if p['tikslu'] + p['spejama'] else None,
            # savaitė: [git įrašai, darbo su DI minutės, pokalbiai, žetonai tūkst., minutės be persidengimo su kitais projektais]
            sav={s: [p['git'].get(s, 0), p['min'].get(s, 0), len(p['pok'].get(s, ())), round(p['zet'].get(s, 0) / 1000), round(p.get('dalis', {}).get(s, 0), 1)] for s in sav}))
    os.makedirs(f'{CIA}/duomenys', exist_ok=True)
    json.dump(dict(surinkta=dt.datetime.now().astimezone().isoformat(timespec='minutes'), pokalbiai_nuo=seniausia[:10], seimos=N['seimos'], projektai=out),
        open(f'{CIA}/duomenys/projektai.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    # serveriui – tik tai, ko jam reikia: miesto vardas, prisijungimo adresas, YouTube šaltiniai
    json.dump({k: N[k] for k in ('miestas', 'vartai', 'youtube')}, open(f'{CIA}/duomenys/nustatymai.json', 'w'), ensure_ascii=False)
    if be_apraso: print('Be aprašymo mano/katalogas.txt (pavadinimas ir forma atspėti):', len(be_apraso), 'projektų:', ', '.join(be_apraso[:8]) + (' …' if len(be_apraso) > 8 else ''))
    vis = sum(sum(x[1] for x in p['sav'].values()) for p in out)
    print(f"{len(out)} projektų · {vis // 60} val. su DI · pokalbiai nuo {seniausia[:10]} · pokalbiai ne apie šiuos projektus: {sum(be.values()) // 60} val.")

if __name__ == '__main__': main()
