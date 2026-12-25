# Miestas internete (nebūtina)

Reikia tik norint miestą matyti telefone ar kitame kompiuteryje. Projektus ir toliau renka tavo kompiuteris; į serverį keliauja suskaičiuoti dydžiai, pavadinimai ir filmukai. Įeinama su slaptažodžiu.

| | Kaina per mėnesį | Kada rinktis |
|---|---|---|
| **Railway** „Hobby“ | 5 $ (į juos įeina 5 $ sunaudojimo; diskas 0,15 $/GB) | Rekomenduojama: pigiau, viskas viena komanda po kitos |
| **Render** „Starter“ | 7 $ + 0,25 $/GB disko | Jei jau turi ten paskyrą. Nemokamas planas netinka: be disko sprendimai dingtų |
| Draugo ar savas serveris | 0 $ | Užtenka gauti adresą ir slaptažodį – pereik prie „Nusiųsti miestą“ |

Kainos tikrintos 2026-12-25: [railway.com/pricing](https://railway.com/pricing), [render.com/pricing](https://render.com/pricing).

## Railway

Paskyrą ir mokėjimą susitvarko žmogus. Agentas komandas leidžia tik gavęs sutikimą mokėti. Aplanke turi būti `Dockerfile`.

```bash
npx @railway/cli login
```
```bash
npx @railway/cli up --new --name veikariumas --detach
```
```bash
npx @railway/cli volume add --mount-path /data
```
Slaptažodį (bent 12 ženklų) žmogus įrašo pats: Railway puslapyje „Variables“ → `VEIK_SLAPTAZODIS`.
```bash
npx @railway/cli domain
```

## Nusiųsti miestą

`mano/nustatymai.json` įrašyk `"serveris": "https://adresas"`, tada:

```bash
npm run siusti
```

Paklaus to paties slaptažodžio. Kartok po kiekvieno `npm run rinkti` ar `npm run kinas`. Sprendimai (kas kur stovi) serveryje ir kompiuteryje – atskiri; pasirink vieną vietą, kurioje spręsi.
