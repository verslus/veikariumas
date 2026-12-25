// Žiūrovai: svetainių lankytojai iš bendros telemetrijos (tik skaito) ir vieši YouTube skaičiai. Šaltiniai – mano/nustatymai.json „youtube“:
//   { kanalas: 'UC…', filtras: 'pavadinimo dalis', projektas, rusis: 'filmas' } arba { paieska: 'žodžiai', kanalo_vardas, pradzia: 'pavadinimo pradžia', projektas, rusis: 'laida' }
// Žmogus = lankytojas, kuris užsibuvo bent 5 s arba ką nors paspaudė; savininko įrenginiai ir robotai neskaičiuojami.
import { execFile } from 'node:child_process';
const SQL = `.timeout 8000
.mode json
CREATE TEMP TABLE sv AS SELECT DISTINCT vid FROM events WHERE user IS NOT NULL AND user!='' AND user NOT IN ('api','srvapi');
CREATE TEMP TABLE sip AS SELECT DISTINCT ip FROM events WHERE vid IN (SELECT vid FROM sv) AND ip IS NOT NULL;
CREATE TEMP TABLE l AS SELECT CASE WHEN host LIKE 'www.%' THEN substr(host,5) ELSE host END h, vid, SUM(CASE WHEN type='hb' THEN json_extract(data,'$.act') ELSE 0 END) act, SUM(type='clk') clk, MAX(ts) p FROM events WHERE vid!='server' AND vid NOT IN (SELECT vid FROM sv) AND ip NOT IN (SELECT ip FROM sip) GROUP BY h, vid;
SELECT h, SUM(act>=5 OR clk>0) viso, SUM((act>=5 OR clk>0) AND p>strftime('%s','now')-30*86400) men, SUM((act>=5 OR clk>0) AND p>strftime('%s','now')-7*86400) sav, ROUND(SUM(act)/60) min, (SELECT date(MIN(ts),'unixepoch') FROM events) nuo FROM l GROUP BY h;`;
export const telemetrija = db => new Promise((ok, ne) => { const c = execFile('sqlite3', ['-readonly', db], { maxBuffer: 4e6, timeout: 30000 }, (e, o) => { if (e) return ne(e); try { ok(JSON.parse(o.trim() || '[]')); } catch (x) { ne(x); } }); c.stdin.end(SQL); });
const UA = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140 Safari/537.36', Cookie: 'SOCS=CAI', 'Accept-Language': 'en' }, imk = async u => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${r.status}`); return r.text(); };
const sv = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\\"/g, '"').trim();
// Tik dvi užklausos: įrašų puslapių po vieną neklausti – YouTube serverį už tai riboja (429).
export const isSrauto = x => x.split('<entry>').slice(1).map(e => ({ yt: /<yt:videoId>(.*?)</.exec(e)[1], pav: sv(/<title>(.*?)</.exec(e)[1]), data: /<published>(.{10})/.exec(e)[1], n: +(/views="(\d+)"/.exec(e)?.[1] ?? NaN), patinka: +(/starRating count="(\d+)"/.exec(e)?.[1] ?? NaN) }));
const PR = { minute: 0, hour: 0, second: 0, day: 1, week: 7, month: 30, year: 365 };
export const isPaieskos = (x, siand, { kanalo_vardas = '', pradzia = '' } = {}) => x.split('"videoRenderer":{"videoId":"').slice(1).map(m => { const t = /"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/.exec(m)?.[1] || '', k = /"viewCountText":\{"simpleText":"([^"]+)/.exec(m)?.[1] || '', d = /"publishedTimeText":\{"simpleText":"(?:Streamed )?(\d+) (\w+?)s? ago/.exec(m); return { yt: m.slice(0, 11), pav: sv(t), n: /^No views/.test(k) ? 0 : +(/^([\d,]+) view/.exec(k)?.[1].replace(/,/g, '') ?? NaN), data: d ? new Date(Date.parse(siand) - d[1] * PR[d[2]] * 864e5).toISOString().slice(0, 10) : siand, tas: m.slice(0, 6000).includes(kanalo_vardas) }; }).filter(v => v.tas && v.pav.startsWith(pradzia));
export async function ziurovuAtnaujinimas(sena, d, db, saltiniai = []) {
  const z = structuredClone(sena), siand = new Date().toISOString().slice(0, 10); z.gedimai = [];
  if (db) try { const e = await telemetrija(db); z.hostai = Object.fromEntries(e.map(x => [x.h, { viso: x.viso, men: x.men, sav: x.sav, min: x.min }])); z.hostaiNuo = e[0]?.nuo; } catch (e) { z.gedimai.push('lankytojai'); console.error('telemetrija:', e.message); }
  z.nauji ||= []; const zin = new Set([...d.kuriniai, ...z.nauji].map(k => k.yt).filter(Boolean)), ist = (z.istorija ||= {})[siand] ||= {};
  z.yt ||= {}; const priimk = (v, nauja) => { if (!zin.has(v.yt)) { if (!nauja) return; z.nauji.push({ id: `yt-${v.yt}`, yt: v.yt, data: v.data, ...nauja }); zin.add(v.yt); } if (!(v.n >= 0)) return; const s = z.yt[v.yt]; z.yt[v.yt] = { n: Math.max(v.n, s?.n || 0), patinka: v.patinka >= 0 ? v.patinka : s?.patinka ?? null, kada: siand }; ist[v.yt] = z.yt[v.yt].n; };
  for (const s of saltiniai) try {
    const l = s.kanalas ? isSrauto(await imk(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(s.kanalas)}`)) : isPaieskos(await imk(`https://www.youtube.com/results?search_query=${encodeURIComponent(s.paieska)}&sp=CAISAhAB`), siand, s); if (!l.length) throw new Error('tuščia');
    for (const v of l) priimk(v, (!s.filtras || v.pav.includes(s.filtras)) && { projektas: s.projektas, rusis: s.rusis || 'filmas', pav: s.pradzia ? v.pav.slice(s.pradzia.length).trim() : v.pav.split('|')[0].trim() });
  } catch (e) { z.gedimai.push('YouTube peržiūros'); console.error('youtube:', s.kanalas || s.paieska, e.message); }
  z.kada = new Date().toISOString(); return z; }
