// Mažas ciferblatas kampe: kuriame rajone esu, kiek matau ir į kurią pusę žiūriu. Paspaudus sektorių – skrendama ten,
// tempiant – sukamas ir pakreipiamas miestas. Pirštui ciferblatas per mažas, todėl pirmas bakstelėjimas jį padidina.
import { RAJONAI } from './miestas.js';
const NS = 'http://www.w3.org/2000/svg', D = Math.PI / 180, t = (r, a) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
const n = (k, a, tev) => { const e = document.createElementNS(NS, k); for (const [x, y] of Object.entries(a)) e.setAttribute(x, y); tev?.append(e); return e; };
export function kompasas(vieta, m, eiti) {
  const V = document.createElement('span'), s = n('svg', { viewBox: '-26 -26 52 52', role: 'group', 'aria-label': 'Miesto planas' }), S = {}; let tempta = false, pirst = false, pr = null; V.className = 'kv'; V.setAttribute('role', 'status'); vieta.replaceChildren(V, s);
  n('circle', { r: 25.4, class: 'kr' }, s);
  const mygt = (id, pav, e) => { S[id] = e; e.setAttribute('role', 'button'); e.setAttribute('aria-label', pav); n('title', {}, e).textContent = pav; e.addEventListener('click', ev => { if (tempta) return; if (ev.detail && pirst && !vieta.classList.contains('did')) return; ev.stopPropagation(); vieta.classList.remove('did'); eiti(id); }); };
  for (const r of RAJONAI) { const a = (r.nuo + 1) * D, b = (r.nuo + r.plotis - 1) * D; mygt(r.id, r.pav, n('path', { d: `M${t(11.6, a)}L${t(23.4, a)}A23.4 23.4 0 0 1 ${t(23.4, b)}L${t(11.6, b)}A11.6 11.6 0 0 0 ${t(11.6, a)}Z`, fill: r.sp }, s)); }
  mygt('dirbtuve', 'Dirbtuvė', n('circle', { r: 9.4, fill: '#cf9f56' }, s));
  const g = n('g', { class: 'kz' }, s), mat = n('circle', { class: 'km' }, g), ro = n('path', { d: 'M0-5.200 3.900 4.200 0 2.200-3.900 4.200Z', class: 'kk' }, g); let sen = '';
  s.addEventListener('pointerdown', e => { if (e.button) return; tempta = false; pirst = e.pointerType !== 'mouse'; pr = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  addEventListener('pointermove', e => { if (!pr || e.pointerId !== pr.id) return; const dx = e.clientX - pr.x, dy = e.clientY - pr.y; if (!tempta && Math.hypot(dx, dy) < 5) return; tempta = true; vieta.classList.add('suka'); pr.x = e.clientX; pr.y = e.clientY; m.sukti(dx * .012, dy * .008); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (!pr || e.pointerId !== pr.id) return; pr = null; vieta.classList.remove('suka'); });
  s.addEventListener('click', () => { if (!tempta && pirst && !vieta.classList.contains('did')) vieta.classList.add('did'); }); addEventListener('pointerdown', e => { if (!vieta.contains(e.target)) vieta.classList.remove('did'); }, true);
  const pav = Object.fromEntries([...RAJONAI.map(r => [r.id, r.pav]), ['dirbtuve', 'Dirbtuvė']]);
  return () => { const k = m.k, { rajonas, lygis } = m.cia(), z = [k.x.toFixed(1), k.z.toFixed(1), k.az.toFixed(2), k.d.toFixed(0), rajonas, lygis].join(); if (z === sen) return; sen = z;
    g.setAttribute('transform', `translate(${Math.max(-23, Math.min(23, k.x))} ${Math.max(-23, Math.min(23, k.z))})`); mat.setAttribute('r', Math.min(26, Math.max(4, k.d / m.tol(1) * .24))); mat.style.display = lygis ? '' : 'none'; ro.setAttribute('transform', `rotate(${(-k.az / D).toFixed(1)})`);
    for (const [id, e] of Object.entries(S)) e.classList.toggle('cia', !!lygis && id === rajonas); const x = lygis ? pav[rajonas] : ''; if (V.textContent !== x) V.textContent = x; };
}
