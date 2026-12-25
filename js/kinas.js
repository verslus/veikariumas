// Kinas: plakatai arba juostos, ta pati tvarka abiejose; nauji įrašai laukia savininko ✓ arba ×.
import { ik } from './ikonos.js'; import { sk, lt } from './skaiciai.js';
const du = n => String(n).padStart(2, '0'), tr = s => s >= 3600 ? `${Math.floor(s / 3600)}:${du(Math.floor(s % 3600 / 60))}:${du(s % 60)}` : `${Math.floor(s / 60)}:${du(s % 60)}`;
const be = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
export function sukurtiKina({ V, el, H, S, dienM, pagal, spresti, atsaukti }) {
  const N = { vaizdas: 'plakatai', rik: 'data', maz: true, ...(() => { try { return JSON.parse(localStorage.kinas || '{}'); } catch { return {}; } })(), f: 'filmai', q: '', id: null };
  const irasyti = () => { try { localStorage.kinas = JSON.stringify({ vaizdas: N.vaizdas, rik: N.rik, maz: N.maz }); } catch { } };
  const visi = () => ({ filmai: S.K.filmai.filter(k => k.rusis === 'filmas'), laidos: S.K.filmai.filter(k => k.rusis === 'laida'), laukia: S.K.laukia });
  const pr = k => pagal(k.projektas)?.pav || k.projektas || 'Projektas nežinomas', yt = k => S.Z?.yt?.[k.yt], isorinis = k => k.rusis === 'laida' || k.id.startsWith('yt-');
  const eile = () => { const q = be(N.q).split(/\s+/).filter(Boolean), z = N.maz ? -1 : 1; return visi()[N.f].filter(k => { const t = be(`${k.pav} ${pr(k)}`); return q.every(x => t.includes(x)); }).sort((a, b) => (N.rik === 'data' ? z * a.data.localeCompare(b.data) || z * a.id.localeCompare(b.id) : z * ((a.trukme || 0) - (b.trukme || 0))) || a.pav.localeCompare(b.pav)); };
  const ver = k => { const n = k.versijos?.length || 0; return n < 2 ? '' : `${n} ${lt(n, k.versijos.every(v => /kai$/.test(v.pav)) ? ['kalba', 'kalbos', 'kalbų'] : ['versija', 'versijos', 'versijų'])}`; };
  const dal = k => [dienM(k.data), k.trukme ? tr(k.trukme) : '', yt(k) ? `${sk(yt(k).n)} perž.` : '', ver(k)].filter(Boolean), po = k => dal(k).join(', '), poH = k => dal(k).map(x => `<i>${H(x)}</i>`).join(', ');

  // ---------- plakatas ir juosta ----------
  const plakatas = k => el('span', { class: `pl${k.pilnas ? ' pil' : ''}${k.rusis === 'laida' ? ' lai' : ''}`, style: `--sp:${/^#\w{6}$/.test(k.sp || '') ? k.sp : '#3a2a28'}` }, k.sp ? el('img', { src: `/filmai/${k.id}-p.jpg`, alt: '', loading: 'lazy' }) : null, k.pilnas ? null : el('span', { class: 'pt' }, el('b', { class: k.pav.length > 34 ? 'ilg' : k.pav.length > 17 ? 'vid' : '' }, k.pav), el('small', {}, pr(k))), k.juod ? el('i', { class: 'jz' }, 'juodraštis') : null);
  const juosta = (k, h = 114, mx = 2400) => el('span', { class: 'flm' }, el('i', { style: isorinis(k) ? (k.sp ? `width:${Math.round(h * 1.78)}px;background-size:cover;background-image:url(/filmai/${k.id}-p.jpg)` : 'width:90px') : `width:${(k.stacias ? .5625 : 1.7778) * h * 10}px;max-width:${mx}px;background-image:url(/filmai/${k.id}.jpg)` }));
  const juostele = k => el('button', { on: { click: () => leisti(k) } }, juosta(k, 86, 250), el('span', { html: `${H(k.pav)}<br><small>${dienM(k.data)}${yt(k) ? `, ${sk(yt(k).n)} perž.` : ''}</small>` }));
  function kortele(k) {
    const p = N.vaizdas === 'plakatai', b = el('button', { class: `kf${k.juod ? ' juod' : ''}`, 'data-id': k.id, 'aria-label': `${k.pav}, ${po(k)}`, on: { click: () => leisti(k), focus: () => { N.id = k.id; } } }, p ? plakatas(k) : juosta(k), el('span', { class: 'kp', html: p ? `<small>${poH(k)}</small>` : `<b>${H(k.pav)}</b> <small>${H(pr(k))}, ${H(po(k))}${k.juod ? ', juodraštis' : ''}</small>` })); if (N.f !== 'laukia') return b;
    const ko = k.kand.ko && S.K.filmai.find(x => x.id === k.kand.ko), si = k.kand.siulo === 'versija' && !ko ? 'filmas' : k.kand.siulo, M = [si === 'versija' ? ['versija', `Versija: ${ko.pav}`] : null, ['filmas', si === 'versija' ? 'Atskiras' : 'Į kiną'], ['ne', '']].filter(Boolean);
    return el('div', { class: 'lk' }, b, el('small', { class: 'kd' }, k.kand.kodel), el('div', { class: 'lm' }, ...M.map(([v, t]) => el('button', { class: v === si ? 'si' : '', 'aria-label': v === 'ne' ? `Ne į kiną: ${k.pav}` : `${t}: ${k.pav}`, title: v === 'ne' ? 'Ne į kiną' : null, on: { click: () => spresti([[k.id, v]], v === 'ne' ? `${k.pav}: ne kinui` : `${k.pav}: kine`) }, html: ik(v === 'ne' ? 'x' : 'varnele') + H(t) }))));
  }

  // ---------- valdikliai ----------
  const mg = (t, sp, f, x = {}) => el('button', { 'aria-pressed': sp ? 'true' : 'false', ...x, on: { click: f }, html: t });
  function galva() {
    const G = visi(), ro = r => N.rik === r ? `<span class="ro${N.maz ? '' : ' au'}">${ik('kaire')}</span>` : '', rd = r => () => { if (N.rik === r) N.maz = !N.maz; else { N.rik = r; N.maz = true; } irasyti(); piesti(); }, vz = v => () => { const id = matomas(); N.vaizdas = v; irasyti(); piesti(); rodyti(id); };
    return el('header', { class: 'kg' }, el('h2', {}, 'Kinas'),
      el('div', { class: 'sg' }, ...[['filmai', 'Filmai'], ['laidos', 'Laidos'], ['laukia', 'Laukia']].filter(([k]) => G[k].length || k === 'filmai').map(([k, t]) => mg(`${t} <b class="sk">${G[k].length}</b>`, N.f === k, () => { N.f = k; N.id = null; piesti(); V.scrollTop = 0; }, k === 'laukia' ? { class: 'lau' } : {}))),
      el('div', { class: 'sg' }, mg(`Data${ro('data')}`, N.rik === 'data', rd('data'), { 'aria-label': `Pagal sukūrimo datą, ${N.maz ? 'naujausi' : 'seniausi'} pirmi` }), mg(`Trukmė${ro('trukme')}`, N.rik === 'trukme', rd('trukme'), { 'aria-label': `Pagal trukmę, ${N.maz ? 'ilgiausi' : 'trumpiausi'} pirmi` })),
      el('div', { class: 'sg' }, mg(ik('plakatai'), N.vaizdas === 'plakatai', vz('plakatai'), { 'aria-label': 'Plakatai', title: 'Plakatai' }), mg(ik('juostos'), N.vaizdas === 'juostos', vz('juostos'), { 'aria-label': 'Juostos', title: 'Juostos' })),
      el('input', { type: 'search', placeholder: 'Rasti', 'aria-label': 'Rasti filmą', value: N.q, on: { input: e => { N.q = e.target.value; turinys(); }, keydown: e => { if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); V.querySelector('.kf')?.focus(); } } } }));
  }
  const matomas = () => { const l = [...V.querySelectorAll('.kf')], r = e => e.getBoundingClientRect(); return (l.find(e => e.dataset.id === N.id && r(e).bottom > 80 && r(e).top < innerHeight) || l.find(e => r(e).top > 60))?.dataset.id; };
  const rodyti = id => { const e = id && V.querySelector(`.kf[data-id="${CSS.escape(id)}"]`); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' }); } };
  function turinys() {
    const l = eile(), T = V.querySelector('.kt'), lau = N.f === 'laukia', visus = (L, t, i) => lau && L.length > 1 ? el('button', { class: 'ant', on: { click: () => spresti(L.map(k => [k.id, k.kand.siulo]), `${L.length} ${lt(L.length, ['įrašas', 'įrašai', 'įrašų'])}: ${i === 'x' ? 'ne kinui' : 'kine'}`) }, html: `${ik(i)}${t} ${L.length}` }) : null;
    T.className = `kt ${N.vaizdas}`; V.querySelector('.kv0').replaceChildren(...[visus(l.filter(k => k.kand?.siulo !== 'ne'), 'Priimti', 'varnele'), visus(l.filter(k => k.kand?.siulo === 'ne'), 'Atmesti', 'x')].filter(Boolean)); T.replaceChildren(...l.map(kortele)); if (!l.length) T.append(el('p', {}, N.q ? 'Tokio nėra' : 'Filmų dar nėra'));
  }
  function piesti() {
    if (V.hidden || P) return; if (!visi()[N.f].length) N.f = 'filmai'; const a = document.activeElement, kur = a?.closest?.('.kg') ? [...V.querySelectorAll('.kg button')].indexOf(a) : -1, lk = a?.closest?.('.lk'), lki = lk ? [...V.querySelectorAll('.lk')].indexOf(lk) : -1, x = /^Ne/.test(a?.getAttribute?.('aria-label') || ''), sl = V.scrollTop;
    V.replaceChildren(el('button', { class: 'mg uzd', 'aria-label': 'Uždaryti', html: ik('x'), on: { click: uzdaryti } }), galva(), el('div', { class: 'kv0' }), el('div', { class: 'kt' })); turinys(); if (kur >= 0) V.querySelectorAll('.kg button')[kur]?.focus(); if (lki >= 0) { const L = V.querySelectorAll('.lk'), g = L[Math.min(lki, L.length - 1)]; (g ? g.querySelector(x ? '.lm button:last-child' : '.lm .si') : V.querySelector('.kf'))?.focus({ preventScroll: true }); } V.scrollTop = sl;
  }
  function atverti(f) { V.hidden = false; N.q = ''; if (f) { N.f = f; N.id = null; } piesti(); if (N.id) rodyti(N.id); else { V.querySelector('.kf')?.focus({ preventScroll: true }); V.scrollTop = 0; } }
  function uzdaryti() { V.hidden = true; V.replaceChildren(); }

  // ---------- projektorius ----------
  let P = null;
  function leisti(k) {
    if (isorinis(k)) return k.yt && open(`https://www.youtube.com/watch?v=${k.yt}`, '_blank', 'noopener'); const buvo = P ? P.buvo : V.hidden; P?.baigti(true); V.hidden = false; const L = buvo ? [] : eile().filter(x => !isorinis(x)), i = L.findIndex(x => x.id === k.id), gret = z => i >= 0 ? L[i + z] : null; N.id = k.id;
    const v = el('video', { src: `/filmai/${k.id}.mp4`, controls: true, playsinline: true, autoplay: true });
    const baigti = kitas => { v.pause(); v.removeAttribute('src'); v.load(); d.remove(); removeEventListener('keydown', kl, true); P = null; if (kitas) return; if (buvo) uzdaryti(); else { piesti(); rodyti(N.id); } };
    const kl = e => { const z = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); baigti(); } else if (z) { e.preventDefault(); e.stopPropagation(); if (gret(z)) leisti(gret(z)); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.stopPropagation(); v.paused ? v.play() : v.pause(); } };
    const ro = (z, ikona, t) => gret(z) ? el('button', { class: `mg ${z > 0 ? 'grd' : 'grk'}`, 'aria-label': `${t}: ${gret(z).pav}`, title: gret(z).pav, html: ik(ikona), on: { click: () => leisti(gret(z)) } }) : null;
    // kita kalba ar variantas: jei trukmė ta pati, tęsiama nuo tos pačios vietos
    const ver = k.versijos?.length > 1 ? el('div', { class: 'sg' }, ...k.versijos.map((x, j) => el('button', { 'aria-pressed': j ? 'false' : 'true', on: { click: e => { const t = v.currentTime; v.src = `/filmai/${x.id}.mp4`; if (Math.abs((x.trukme || 0) - k.trukme) < 2) v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true }); v.play().catch(() => { }); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false'); v.focus(); } } }, x.pav))) : null;
    const d = el('div', { class: 'prj stovi' }, el('div', { class: 'sp' }), v, el('div', { class: 'rt' }, el('span', { html: ik('rite') }), el('div', {}, el('span', {}, k.pav), ver), el('span', { html: ik('rite') })), ro(-1, 'kaire', 'Ankstesnis'), ro(1, 'desine', 'Kitas'), el('button', { class: 'mg uzd', 'aria-label': 'Uždaryti', html: ik('x'), on: { click: () => baigti() } }));
    for (const e of ['play', 'pause', 'ended']) v.addEventListener(e, () => d.classList.toggle('stovi', v.paused)); addEventListener('keydown', kl, true); P = { baigti, buvo }; V.append(d); v.focus(); v.play().catch(() => { });
  }

  // rodyklės kine – kaip mieste: pas kaimyną; Enter atidaro, Esc – atgal
  function klavisas(e) {
    if (P) return; const lauk = e.target.tagName === 'INPUT'; if (e.key === 'Escape') { if (lauk && N.q) { N.q = ''; e.target.value = ''; turinys(); return; } return uzdaryti(); }
    if (lauk) return; if (e.key.toLowerCase() === 'z' && !e.altKey) { e.preventDefault(); return atsaukti(); } if (e.metaKey || e.ctrlKey) return; if (e.key === '/') { e.preventDefault(); return V.querySelector('input')?.focus(); }
    const R = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!R) return; e.preventDefault(); const l = [...V.querySelectorAll('.kf')], a = l.find(x => x === document.activeElement) || l.find(x => x.dataset.id === N.id); if (!a) return l[0]?.focus(); if (R[0]) return l[l.indexOf(a) + R[0]]?.focus();
    const q = a.getBoundingClientRect(), cx = q.left + q.width / 2; let g = null, gk = 1e9; for (const x of l) { const r = x.getBoundingClientRect(), dy = (r.top - q.top) * R[1]; if (dy < 20) continue; const n = dy * 4 + Math.abs(r.left + r.width / 2 - cx); if (n < gk) { gk = n; g = x; } } if (g) g.focus(); else if (R[1] < 0) V.scrollTop = 0;
  }
  return { atverti, uzdaryti, piesti, leisti, juostele, klavisas, get atidarytas() { return !V.hidden; } };
}
