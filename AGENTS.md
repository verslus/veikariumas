# Veikariumas – instrukcija DI agentui

Miniatiūrinis 3D miestas naršyklėje: kiekvienas žmogaus projektas – namelis, jo dydis – įdėtas darbas, žibintai – ką jis dabar vysto. Viskas veikia jo paties kompiuteryje.

## Kai žmogus sako „įdiek man šitą“

Daryk pats, klausk tik 3 punkte. Kalbėk paprastai ir žmogaus kalba: jis gali būti ne programuotojas.

Veikia „Mac“ ir „Windows“ – nieko pritaikyti nereikia, komandos tos pačios. Jei „PowerShell“ neleidžia `npm`, rašyk `npm.cmd`.

Jei smėliadėžė neleidžia pasiekti GitHub, paprašyk leidimo komandai `git clone <šios saugyklos nuoroda>`. Jei leidimo gauti negalima, žmogus tą pačią komandą paleidžia savo terminale arba atsisiunčia ZIP ir išskleidžia, tada atveria tą aplanką tau. ZIP į pokalbį kelti neverta: miestas turi gyventi aplanke, šalia žmogaus projektų.

1. **Patikrink įrankius:** `node -v` (reikia 20 ar naujesnio), `git --version`, Python 3.9+ (`python3 --version`, „Windows“ – `py --version`). Papildomų bibliotekų nereikia, `npm install` neleisk. Ko trūksta – pasakyk žmogui ir įdiek gavęs jo leidimą („Windows“: `winget install -e --id Python.Python.3.13`, `OpenJS.NodeJS.LTS`, `Git.Git`; po to terminalą atverk iš naujo). `ffmpeg` nebūtinas: jo reikia tik kinui.
2. **Rask projektus:** `node rinkti/python.mjs nustatymai` parodo aplankus, kuriuose žmogus dirbo su Claude Code ar Codex. Jei sąrašas tuščias, pažiūrėk įprastas vietas (`~/Projects`, `~/Documents`, `~/Documents/GitHub`, `~/Developer`, `~/code`).
3. **Vienas klausimas žmogui:** „Projektus radau čia: … Ar juos rodyti ir kaip pavadinti miestą?“ Jei atsakymo negali gauti, imk visus rastus aplankus ir vardą „Veikariumas“.
4. **Nustatymai:** `node rinkti/python.mjs nustatymai --sukurti "<aplankas>" ["kitas aplankas"] --miestas "<vardas>"`. Nurodyk aplanką, kuriame projektai guli, ne patį projektą. Pavienį projektą su savo `.git` irgi galima nurodyti.
5. **Surink:** `npm run rinkti`. Iki kelių minučių, kai pokalbių daug. „Pokalbiai ne apie šiuos projektus“ – normalu: tai darbas aplankuose, kurių žmogus nerodo.
6. **Aprašyk projektus** – nuo to labiausiai priklauso, ar miestas bus savas. `node rinkti/python.mjs nustatymai --katalogas` įrašo spėjimus į `mano/katalogas.txt`. Pataisyk eilutes pagal kiekvieno projekto README ar `package.json`; kai projektų daugiau nei 30, pradėk nuo 20 didžiausių, kitus pasiūlyk aprašyti vėliau. Eilutėje: žmogui pažįstamas pavadinimas, aprašymas iki 60 ženklų, tinkama sritis ir forma (galimos reikšmės – to failo viršuje). Stenkis, kad formos nesikartotų. Tada dar kartą `npm run rinkti`.
7. **Paleisk ir patikrink:** `npm start` išspausdina adresą (serveris veikia, kol neuždarytas, todėl leisk fone). Smėliadėžėje prievado atverti negalima: paprašyk leidimo šiai vienai komandai arba paleisk `open Veikariumas.command` („Windows“: `start Veikariumas.cmd`). `curl -s <adresas>api/miestas` („Windows“: `curl.exe`) turi grąžinti `"as":"savininkas"` ir projektus.
8. **Kinas** (jei yra `ffmpeg`): `npm run kinas` randa ≥15 s vaizdo įrašus ir paruošia juos žiūrėti. Gali trukti ilgai, todėl leisk fone ir nelauk; nutraukus tęsia ten, kur sustojo.
9. **Pasakyk žmogui:** miestą atidaro dukart paspaudus `Veikariumas.command` („Windows“: `Veikariumas.cmd`) šiame aplanke; naujus darbus surenka „atnaujink Veikariumą“ (tau tai – `npm run rinkti`, tada `npm run kinas`). Balti, nenudažyti nameliai – tik miesto siūlymas, kur projektui vieta; nusprendžia žmogus („Apžiūra“ apačioje), ir namelis nusidažo.

## Ribos

- Projektų aplankus ir pokalbius tik skaityk. Nieko juose nekeisk, neperkelk ir netrink.
- `.env`, raktų ir slaptažodžių neatverk. Pokalbių teksto niekur nerodyk ir nekopijuok: rinkėjas į `duomenys/` rašo tik suskaičiuotus dydžius.
- `duomenys/busena.json` – žmogaus sprendimai. Neperrašyk ir netrink.
- `mano/` ir `duomenys/` į git nededami: ten vardai ir skaičiai.
- Į internetą nieko nekelk, kol žmogus pats nepaprašo. Tada – `docs/serveris.md`.

## Kas kur

- `mano/nustatymai.json` – vienintelis nustatymų failas: kur projektai, archyvas, miesto vardas, vardų pakeitimai (`aliasai`: senas → dabartinis), YouTube šaltiniai (`server/ziurovai.mjs` viršuje).
- `mano/katalogas.txt` – projektų aprašymai. `mano/filmai.json` – žinomi filmai (nebūtina: rasti įrašai kine laukia žmogaus ✓ arba ×).
- `mano/kryptys.txt` – nebūtinas: spėjama projekto kryptis vaizdui „Burės“. Eilutė: `id | tikslas, į kurį jau plaukia | siūlomas tikslas | siūlomas kitas žingsnis`; tikslai `uz` (uždirbti), `en` (energija), `sa` (santykiai), `k4`, `k5`. Sprendžia žmogus pačiame ekrane.
- `rinkti/` – rinkėjas (Python be priklausomybių), `server/` – serveris (Node be priklausomybių), `js/`, `css/` – miestas (three.js jau viduje).
- `docs/koncepcija.md` – kodėl miestas toks. Perskaityk prieš keisdamas išvaizdą ar veikimą.

## Atnaujinti kodą

`git pull`, tada `npm test`, `npm run rinkti` ir `npm run kinas`. `mano/` ir `duomenys/` lieka nepaliesti. Žmogaus pageidavimus daryk jo kopijoje; pakeitęs kodą, paleisk `npm test`.
