#!/usr/bin/env python3
"""Nusiunčia miesto duomenis (suskaičiuotus dydžius, plakatus, filmukus – ne pokalbių tekstą) į savo serverį.
Adresas – mano/nustatymai.json „serveris“, slaptažodis – tas pats, kuriuo prisijungiama (VEIK_SLAPTAZODIS; jei nenurodytas, paklausia).

  python3 rinkti/siusti.py
"""
import getpass, glob, hashlib, http.client, json, os, sys, urllib.parse
from nustatymai import CIA, N, tiesus
if not N['serveris']: sys.exit('Nenurodytas serveris: mano/nustatymai.json → "serveris": "https://…"')
A = urllib.parse.urlsplit(N['serveris']); vietinis = A.hostname in ('localhost', '127.0.0.1')
if A.scheme != 'https' and not vietinis: sys.exit('Serverio adresas turi prasidėti https://')
S = os.environ.get('VEIK_SLAPTAZODIS') or getpass.getpass('Slaptažodis: '); ZYM = f'{CIA}/.talpykla/issiusta.json'
sen = json.load(open(ZYM)) if os.path.exists(ZYM) else {}; sen = sen if sen.get('kur') == N['serveris'] else dict(kur=N['serveris'])
def siusti(v):
    f = f'{CIA}/duomenys/{v}'; c = (http.client.HTTPConnection if vietinis else http.client.HTTPSConnection)(A.hostname, A.port, timeout=120)
    with open(f, 'rb') as h: c.request('PUT', f'/api/duomenys/{v}', h, {'Authorization': f'Bearer {S}', 'Content-Length': str(os.path.getsize(f))}); r = c.getresponse(); r.read(); c.close()
    if r.status == 401: sys.exit('Slaptažodis netinka')
    if r.status != 200: sys.exit(f'{v}: serveris atsakė {r.status}')
K = json.load(open(f'{CIA}/duomenys/kuriniai.json')) if os.path.exists(f'{CIA}/duomenys/kuriniai.json') else []; n = 0
# pirma filmukai, sąrašai – gale: miestas niekada nerodo to, ko dar nėra
for v in sorted(tiesus(os.path.relpath(f, f'{CIA}/duomenys')) for f in glob.glob(f'{CIA}/duomenys/filmai/*.*')) + ['nustatymai.json', 'kuriniai.json', 'projektai.json']:
    if not os.path.exists(f'{CIA}/duomenys/{v}'): continue
    z = hashlib.sha1(open(f'{CIA}/duomenys/{v}', 'rb').read()).hexdigest()
    if sen.get(v) != z: siusti(v); sen[v] = z; n += 1; json.dump(sen, open(ZYM, 'w'))
print(f'Išsiųsta failų: {n}. {N["serveris"]}')
