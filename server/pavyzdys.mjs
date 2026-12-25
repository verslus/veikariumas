// Išgalvotas miestas: pamatyti, kaip viskas atrodo, dar nesurinkus savo projektų. Visi pavadinimai sugalvoti, datos – nuo šiandien atgal.
import fs from 'node:fs'; import path from 'node:path';
const T = `Upelis|Vandens gėrimo priminimai|irankiai|telefonas|dirbtuve|3
Sėklų dienynas|Kada ir ką sodinti balkone|irankiai|medis|dirbtuve|2
Naktinis traukinys|Lėtas žaidimas apie keliones|zaidimai|lagaminas|dirbtuve|2
Trečiadienio sriuba|Receptai iš to, kas liko šaldytuve|seimai|knyga|dirbtuve|1
Laiškai močiutei|Didelės raidės, nuotraukos ir vienas mygtukas|seimai|laiskas|naudoju
Kiek liko|Mėnesio išlaidos vienu skaičiumi|irankiai|monetos|naudoju
Ryto langas|Orai, kalendorius ir viena mintis|irankiai|kalendorius|naudoju
Tylos laikmatis|Dešimt minučių be ekrano|ramybe|laikrodis|naudoju
Paukščių balsai|Atpažink giesmininką iš įrašo|mokslas|pauksti|baigti
Mėnulio kalendorius|Fazės ir matomumas virš namų|mokslas|menulis|baigti
Vestuvių puslapis|Kvietimas, žemėlapis, dainų sąrašas|seimai|sirdis|baigti
Žodžių namelis|Vaikams, kurie mokosi skaityti|zaidimai|raide|baigti
Kvėpavimo banga|Įkvėpk, palaikyk, iškvėpk|ramybe|banga|sodas
Žvaigždžių stiklainis|Po vieną žvaigždę už gerą dieną|ramybe|zvaigzde|sodas
Lietaus garsai|Šeši lietūs ir vienas griaustinis|ramybe|debesis|sodas
Kaimynų mugė|Mainai laiptinėje|praktika|skrynia|archyvas
Pirmas puslapis|Mano pirmoji svetainė|praktika|pastatas|archyvas
Kavos žemėlapis|Kur gera sėdėti lyjant|irankiai|kompasas|archyvas
Robotas vėdintojas|Primena atidaryti langą|irankiai|kistukas
Dviračių eismas|Kiek mūsų rytais ant tilto|mokslas|grafikas
Šachmatai su dėde|Partija laiškais|zaidimai|stalas
Orkestras kišenėje|Penki garsai, viena daina|istorijos|nata
Pasakos prieš miegą|Trumpos, lėtos, su pabaiga|istorijos|mikrofonas
Atostogų planas|Vieta, žmonės, biudžetas|seimai|automobilis
Vyšnių sodas|Spektaklio programėlė|istorijos|kauke
Skaičių bokštas|Sudėk iki šimto|zaidimai|tvirtove
Kambarinių augalų ligoninė|Nufotografuok lapą|mokslas|fikusas
Senelio nuotraukos|Skenuoti ir pavadinti|seimai|kamera
Pokalbių kortelės|Klausimai ilgam vakarui|praktika|pokalbis
Dienos lentyna|Viena knyga ant stalo|istorijos|lentyna`.split('\n').map(l => l.split('|'));
const D = 864e5, iso = t => new Date(t).toISOString().slice(0, 10), sav = t => { const d = new Date(iso(t)); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); return `${d.getUTCFullYear()}-W${String(Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / D + 1) / 7)).padStart(2, '0')}`; };
export function pavyzdys(kur) {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, dab = Date.now(), p = {}, kada = new Date(dab - 40 * D).toISOString();
  const projektai = T.map(([pav, apie, sritis, forma, vieta, lempos], i) => {
    const id = pav.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ /g, '-'), aktyvus = vieta === 'dirbtuve', nuo = dab - (30 + r() * 210) * D, iki = aktyvus ? dab - r() * 3 * D : vieta ? nuo + r() * 50 * D : dab - r() * 25 * D, n = 3 + (r() * (aktyvus ? 34 : 14) | 0), dienos = [...new Set([iso(nuo), ...Array.from({ length: n }, () => iso(nuo + r() * (iki - nuo))), iso(iki)])].sort(), S = {};
    for (const d of dienos) { const x = S[sav(Date.parse(d))] ||= [0, 0, 0, 0], m = 20 + r() * 130 | 0; x[0] += r() * 5 | 0; x[1] += m; x[2] += 1; x[3] += m * 9; }
    if (vieta) p[id] = { vieta, kada, ...(lempos ? { lempos: +lempos } : {}), ...(vieta === 'dirbtuve' ? { eile: i } : {}) };
    return { id, pav, apie, sritis, forma, url: '', nuolatinis: false, seima: '', siulau: '', archyve: vieta === 'archyvas', kopijos: 0, pirma: dienos[0], paskutine: dienos.at(-1), dienu: dienos.length, dienos, tikslu: 1, sav: S }; });
  fs.mkdirSync(path.join(kur, 'filmai'), { recursive: true }); const W = (f, v) => fs.writeFileSync(path.join(kur, f), JSON.stringify(v));
  W('projektai.json', { surinkta: new Date(dab).toISOString(), pokalbiai_nuo: iso(dab - 240 * D), seimos: {}, projektai }); W('kuriniai.json', []); W('nustatymai.json', { miestas: 'Pavyzdžių miestas' });
  W('busena.json', { v: 1, nuo: kada, p, zurnalas: Object.entries(p).map(([id, x]) => [kada, id, 'vieta', null, x.vieta]), apziuros: {}, paslepti: {}, filmai: {} });
}
