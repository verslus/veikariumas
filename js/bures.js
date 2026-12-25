// Burės: kur savaitės valandos plaukia. Žalia srovė – į tikslą, geltona – kaifui, ruda – be krypties, pilka – atsisakyta.
// Sprendimas įrašomas projektui, todėl galioja ir kitą savaitę; praėjusios valandos lieka tokios, kokios buvo.
import * as T from './vendor/three.module.js';
import { Kalve, medziaga, vakaras, TAU } from './kalve.js'; import { aplinka } from './sviesa.js'; import { FORMOS, SRITYS, medelis, egle } from './miniatiuros.js';
import { ik } from './ikonos.js'; import { kursas, savId } from './skaiciai.js';
const { sin, cos, PI, min, max, hypot, atan2, round } = Math, V3 = (x, y, z) => new T.Vector3(x, y, z), art = (a, b, k) => a + (b - a) * k;
const SP = { t: '#3f8a68', k: '#dba23a', n: '#c25a3c', u: '#a9a596' }, BUR = V3(0, 0, 2.4), R0 = 12.6, N = 60, plotis = h => .3 + min(h, 40) * .045;
const SALOS = { uz: [-52, 'monetos', SRITYS.praktika[0]], en: [-26, 'saule', SRITYS.seimai[0]], sa: [0, 'sirdis', ['#c4503f', '#c4503f', '#c4503f']], k4: [26, 'zvaigzde', SRITYS.mokslas[0]], k5: [52, 'perlas', SRITYS.ramybe[0]] };
const KAMPAI = [118, -128, -96, 158, 88, -156, -76, 138, -112, 76, 178], SR = { zaidimai: 'Žaidimai', irankiai: 'Įrankiai', praktika: 'Praktika', istorijos: 'Istorijos', seimai: 'Šeimos projektai', ramybe: 'Ramybės projektai', mokslas: 'Mokslas' };
const kryptis = (a, r) => V3(sin(a * PI / 180) * r, 0, -cos(a * PI / 180) * r);
const JURA = `varying vec2 p;uniform float t;void main(){float r=length(p)/12.9;vec3 c=mix(vec3(.36,.63,.65),vec3(.17,.42,.50),smoothstep(.1,1.,r));
  float w=sin(p.x*1.5+sin(p.y*1.7+t*.3)*1.8+t*.25)*sin(p.y*6.2+sin(p.x*1.1-t*.2)*2.1);c+=smoothstep(.86,1.,w)*vec3(.11,.12,.10);gl_FragColor=vec4(c,1.);}`;
const SROVE = `varying vec2 u;uniform float t,o,g;uniform vec3 c;void main(){float k=smoothstep(0.,.05,u.x)*(1.-smoothstep(.86,1.,u.x));float e=smoothstep(0.,.10,u.y)*(1.-smoothstep(.9,1.,u.y));
  float n=max(3.,g);float l=floor(u.y*n),f=abs(fract(u.y*n)-.5)*2.;float d=fract(u.x*1.6-t*(.10+.07*fract(l*.37))+fract(l*.618)*3.);float b=smoothstep(.0,.7,d)*(1.-smoothstep(.93,1.,d));float gi=1.-smoothstep(.45,.8,f);vec3 q=mix(c,vec3(1.,.9,.72),b*b*.16);k*=smoothstep(.07,.24,u.x);
  gl_FragColor=vec4(q,o*k*(gi*(.62+.38*b)+.16*e));
  #include <colorspace_fragment>
  }`;

export function sukurtiBures({ V, el, H, S, savT, keisti, atsaukti, uzmigti }) {
  const ramu = matchMedia('(prefers-reduced-motion:reduce)').matches, val = h => h > 0 && h < .95 ? `${max(1, round(h * 60))}\u00a0min.` : `${round(h)}\u00a0h`;
  let G = null, K = null, srv = new Map(), islaisvinti = [], zym = [], akt = null, prJ = null; // G – scena, K – savaitės kursas, srv – srovės, akt – atverta kortelė

  // ---------- scena: kuriama pirmą kartą atvėrus ----------
  function scena() {
    const gl = el('canvas', { class: 'bgl' }), R = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: true }); R.setPixelRatio(min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.toneMapping = T.NeutralToneMapping;
    const s = new T.Scene(), kam = new T.PerspectiveCamera(34, 1, .1, 200); aplinka(R, s, .75); const sau = new T.DirectionalLight('#ffe6bf', 3); sau.position.set(-14, 22, 12); sau.castShadow = true; sau.shadow.mapSize.setScalar(2048); Object.assign(sau.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 }); sau.shadow.normalBias = .03; s.add(sau, new T.HemisphereLight('#fff6e6', '#c69a78', .3));
    const kunas = (f, daz = 1, tevas = s) => { const b = new Kalve(); f(b); const g = b.geometrija(), m = new T.Mesh(g, medziaga()); m.castShadow = m.receiveShadow = true; m.material.uniforms.uDaz.value = daz; m.material.uniforms.uH.value = g.boundingBox.max.y; tevas.add(m); return m; };
    kunas(b => b.cil([R0 + .75, R0 + .75, .7], [0, -.86, 0], '#a8744a', { r: .7, n: 96 }).tor([R0 + .4, .2], [0, -.13, 0], '#c79a4b', { m: .9, r: .3, rot: [PI / 2, 0, 0] }));
    const jg = new T.CircleGeometry(R0 + .3, 96, 0, TAU).rotateX(-PI / 2), jm = new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: JURA }), jura = new T.Mesh(jg, jm), ses = new T.Mesh(jg, new T.ShadowMaterial({ opacity: .22 })); jura.position.y = -.02; ses.position.y = -.005; ses.receiveShadow = true; s.add(jura, ses);
    const salos = new Map(); for (const [id, [a, f, c]] of Object.entries(SALOS)) { const p = kryptis(a, 11.6).add(BUR), L = hypot(p.x, p.z); if (L > 10.4) p.multiplyScalar(10.4 / L);
      const m = kunas(b => { b.kug([1.55, .32, 1.3], [0, 0, 0], '#e8d3a2', { r: .9 }).kug([1.2, .42, 1], [0, .06, 0], '#8fae72', { r: .9 }); b.grupe([0, .42, 0], [0, 0, 0], .92, () => FORMOS[f](b, c, () => .5, {})); medelis(b, -1.05, .1, .75, undefined, .2); egle(b, 1.05, -.1, .8, undefined, .15); medelis(b, .85, .45, .5, '#7fa86a', .2); }, 0); m.position.copy(p); m.scale.setScalar(1.12); salos.set(id, { m, p }); }
    const laivas = new T.Group(); kunas(b => b.grupe([0, 0, 0], [0, PI / 2, 0], 1.25, () => { const n = b.d.length; FORMOS.laivas(b, ['#c4603f', '#3f6f7d', '#f0c472'], () => .5, {}); b.d.splice(n, 1); }), 1, laivas); laivas.position.copy(BUR); s.add(laivas); // be pagrindo disko: laivas stovi jūroje
    G = { gl, R, s, kam, jm, salos, laivas, laivoK: 0, pirm: 1, spd: new T.Raycaster() }; G.kas = e => { const r = gl.getBoundingClientRect(); G.spd.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kam); const sr = [...srv.values()], h = G.spd.intersectObjects([...sr.map(x => x.m), ...[...salos.values()].map(x => x.m)])[0]; return h && (sr.find(x => x.m === h.object) || [...salos].find(([, x]) => x.m === h.object)[0]); };
    gl.onclick = e => { const h = G.kas(e); if (!h) return uzverti(); typeof h === 'string' ? salosKortele(h) : srovesKortele(h.d.key); }; gl.onpointermove = e => { gl.style.cursor = e.pointerType === 'mouse' && G.kas(e) ? 'pointer' : ''; }; addEventListener('resize', dydis);
  }
  const dydis = () => { if (!G || V.hidden) return; G.R.setSize(innerWidth, innerHeight, false); G.kam.aspect = innerWidth / innerHeight; G.kam.updateProjectionMatrix(); zymos(); };

  // ---------- srovės: juosta nuo laivo, plotis – valandos ----------
  function kelias(d, a) {
    const o = [], rus = d.key[0]; if (rus === 't') { const v = G.salos.get(d.kr).p.clone().sub(BUR), n = V3(-v.z, 0, v.x).normalize(), z = d.spej ? -1 : 1; for (let i = 0; i <= N; i++) { const u = i / N; o.push(BUR.clone().addScaledVector(v, u * .9).addScaledVector(n, sin(u * PI) * .6 * z)); } }
    else if (rus === 'k') for (let i = 0; i <= N; i++) { const u = i / N * TAU * .93 + 2; o.push(BUR.clone().add(V3(sin(u) * 1.9, 0, -cos(u) * 1.75))); }
    else { const L = min(3.4 + d.h * .16, 7.4), v = kryptis(a, 1), n = V3(-v.z, 0, v.x), z = a > 0 ? 1 : -1, q0 = .55 + plotis(d.h) * .55; for (let i = 0; i <= N; i++) { const u = i / N; let p; if (u < .62) p = BUR.clone().addScaledVector(v, u / .62 * L).addScaledVector(n, sin(u / .62 * PI) * .35 * z); else { const q = (u - .62) / .38, an = q * TAU * .8, r = q0 * (1 - q * .35); p = BUR.clone().addScaledVector(v, L + sin(an) * r).addScaledVector(n, z * (q0 - cos(an) * r)); } const l = hypot(p.x, p.z); if (l > 11.9) p.multiplyScalar(11.9 / l); o.push(p); } }
    return o; }
  function nauja(d, is) { const g = new T.BufferGeometry(), uv = [], ix = []; for (let i = 0; i <= N; i++) { uv.push(i / N, 0, i / N, 1); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * 6), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, c: { value: is ? is.m.material.uniforms.c.value.clone() : new T.Color(SP[d.key[0]]) }, o: { value: is ? 1 : 0 }, g: { value: 4 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SROVE })); m.frustumCulled = false; m.renderOrder = 2; G.s.add(m); return { m, dab: is?.dab.map(p => p.clone()), w: is?.w ?? .05 }; }
  const juosta = s => { const P = s.dab, a = s.m.geometry.attributes.position; for (let i = 0; i <= N; i++) { const q = P[max(0, i - 1)], r = P[min(N, i + 1)], dx = r.x - q.x, dz = r.z - q.z, l = hypot(dx, dz) || 1, k = s.w * (.55 + .45 * min(1, i / 14)) / 2; a.setXYZ(i * 2, P[i].x - dz / l * k, 0, P[i].z + dx / l * k); a.setXYZ(i * 2 + 1, P[i].x + dz / l * k, 0, P[i].z - dx / l * k); } a.needsUpdate = true; };
  function sudeti() {
    K = kursas(S.M, S.B, S.siandien); const sena = srv, uzimti = new Set(), D = K.sroves; srv = new Map(); for (const d of D) if ('nu'.includes(d.key[0]) && sena.has(d.key)) uzimti.add(sena.get(d.key).a);
    D.forEach((d, i) => { const pg = d.p[0].p.id, is = sena.get(d.key) || [...sena.values()].find(x => x.d.p.some(y => y.p.id === pg)), s = sena.get(d.key) || nauja(d, is); s.d = d; if ('nu'.includes(d.key[0]) && s.a == null) { s.a = is?.a != null && !uzimti.has(is.a) ? is.a : KAMPAI.find(a => !uzimti.has(a)) ?? 178; uzimti.add(s.a); }
      s.tik = kelias(d, s.a); s.dab ||= s.tik.map(p => p.clone()); s.wT = plotis(d.h) * (d.key === 'k' ? .5 : 1); s.sp = new T.Color(SP[d.key[0]]); s.m.material.uniforms.g.value = round(3 + min(d.h, 40) * .32); s.m.position.y = .03 + i * .006; srv.set(d.key, s); });
    // dingusi srovė įteka ten, kur nukreipti jos projektai
    for (const [k, s] of sena) if (!srv.has(k)) { const i = s.d.p[0].p.id, nj = [...srv.values()].find(x => x.d.p.some(y => y.p.id === i)); s.tik = (nj || s).tik; s.sp = (nj || s).sp; islaisvinti.push(s); }
    const v = V3(0, 0, 0); for (const s of srv.values()) if (s.d.key[0] === 't') v.add(G.salos.get(s.d.kr).p.clone().sub(BUR).normalize().multiplyScalar(s.d.h)); G.laivoK = (v.length() > .01 ? atan2(-v.x, -v.z) : 0) - .5 - 2 * (K.viso ? K.be / K.viso : 0);
    for (const t of K.tikslai) G.salos.get(t.id).daz = t.pav ? 1 : 0;
  }

  // ---------- užrašai ----------
  const vard = d => { const n = d.p.length, P = d.p.map(x => x.p.pav); if (n === 1) return P[0]; if (d.sritis === 'kita') return 'Kita'; const sr = d.p[0].p.sritis; if (n > 2 && SR[sr] && (d.didz || !d.sritis && d.p.every(x => x.p.sritis === sr))) return SR[sr]; return n === 2 && P.join().length < 30 ? P.join(', ') : `${P[0]} ir dar ${n - 1}`; };
  function zymos() {
    const Z = V.querySelector('.bz'); if (!Z || !K) return; const a = document.activeElement?.dataset?.z, siaura = innerWidth < 1000; Z.replaceChildren(); zym = []; const zm = (k, p, kl, html, t, f) => { const e = el('button', { class: kl, 'data-z': k, 'aria-label': t, title: t, html, on: { click: f } }); Z.append(e); zym.push({ e, p }); };
    for (const t of K.tikslai) { const s = G.salos.get(t.id); zm('s:' + t.id, () => s.p.clone().add(V3(0, t.id === 'sa' || t.id === 'k4' || t.id === 'k5' ? 2.95 : 2.4, 0)), `sala${t.pav ? '' : ' gipsas'}`, t.pav ? H(t.pav) + (K.viso && !t.h ? `<b class="nul">0\u00a0h</b>` : '') : ik('piestukas') + 'Tikslas', t.pav || 'Įrašyti tikslą', () => salosKortele(t.id)); }
    const pirmas = !K.nuspresta && !akt && K.sroves.find(d => d.key[0] === 'n')?.key; for (const s of srv.values()) { const d = s.d, r = d.key[0], pv = vard(d); if (innerWidth < 600 && d.h < 3 && r !== 't') continue; zm(d.key, () => s.dab[r === 't' ? (d.spej ? 26 : 36) : r === 'k' ? 20 : 34], `${r}${d.spej ? ' spej' : ''}${d.key === pirmas ? ' pirmas' : ''}`, siaura && innerWidth >= 600 && d.h < 5 ? `<b>${val(d.h)}</b>` : `<span>${H(pv)}</span><b>${val(d.h)}</b>`, `${pv}, ${val(d.h)}`, () => srovesKortele(d.key)); }
    if (a) Z.querySelector(`[data-z="${CSS.escape(a)}"]`)?.focus({ preventScroll: true });
  }
  function virsus() {
    const viso = round(K.viso), t = round(K.t), k = round(K.k), u = round(K.u), n = max(0, viso - t - k - u), sav = K.w === savId(S.siandien) ? 'šią savaitę' : savT(K.w);
    V.querySelector('.bh h2').textContent = !viso ? 'Pokalbių su DI laiko dar nėra' : K.nuspresta ? `Kitą savaitę be krypties liktų ${n}\u00a0h` : n ? `${n} iš ${viso} valandų – be krypties` : `Visos ${viso}\u00a0h turi kryptį`;
    V.querySelector('.bh p').textContent = !viso ? '' : K.nuspresta ? `Jei laiko skirsi tiek pat. ${sav[0].toUpperCase() + sav.slice(1)} – ${round(K.buvo)} iš ${viso}\u00a0h.` : `Pokalbių su DI laikas${sav[0] === 'š' ? ' ' : ', '}${sav}${sav.endsWith('.') ? '' : '.'}${K.sroves.some(d => d.spej) ? ' Kryptį spėjo DI.' : ''}`;
    const J = V.querySelector('.bj'), v = [t, k, n, u], pr = prJ || v; J.hidden = !viso; if (!J.children.length) J.append(...['t', 'k', 'n', 'u'].map(x => el('i', { style: `background:${SP[x]}` }))); [...J.children].forEach((e, i) => { e.style.flexGrow = pr[i]; e.style.display = pr[i] || v[i] ? '' : 'none'; e.title = `${['Į tikslus', 'Kaifui', 'Be krypties', 'Atsisakyta'][i]}: ${v[i]} h`; }); requestAnimationFrame(() => requestAnimationFrame(() => [...J.children].forEach((e, i) => { e.style.flexGrow = v[i]; }))); prJ = v;
  }

  // ---------- kortelė ----------
  const kort = (...v) => { const k = V.querySelector('.bk'); k.hidden = !v.length; k.replaceChildren(...(v.length ? [el('button', { class: 'mg bx', 'aria-label': 'Uždaryti', html: ik('x'), on: { click: uzverti } }), ...v.filter(Boolean)] : [])); k.scrollTop = 0; };
  const uzverti = () => { const z = akt?.z; akt = null; kort(); if (K) zymos(); if (z) V.querySelector(`[data-z="${CSS.escape(z)}"]`)?.focus({ preventScroll: true }); };
  const nukreipti = (d, P, kr) => { const zm = kr === 'kaifas' ? 'kaifui' : kr === 'atsisakyti' ? 'atsisakyta' : kr === 'jokia' ? 'be krypties' : K.tikslai.find(t => t.id === kr).pav.toLowerCase(), pv = P.length === 1 ? P[0].pav : vard(d), ops = P.filter(p => p.b.kryptis !== kr).map(p => ({ k: 'p', id: p.id, l: 'kryptis', v: kr })); akt = null; kort(); if (ops.length) keisti(ops, { tekstas: `${pv}: ${zm}` }); else zymos(); };
  function srovesKortele(key, id) {
    const d = srv.get(key)?.d; if (!d) return uzverti(); const v = id && d.p.find(x => x.p.id === id), P = v ? [v.p] : d.p.map(x => x.p), h = v ? v.h : d.h; akt = { z: key, id }; zymos();
    const zg = P.find(p => p.zingsnis?.[0] && K.tikslai.some(t => t.id === p.zingsnis[0] && t.pav))?.zingsnis, T1 = K.tikslai.filter(t => t.pav).sort((a, b) => (b.id === zg?.[0]) - (a.id === zg?.[0])), dab = d.key[0] === 'n' ? null : d.kr;
    const pas = (kr, sp, b, s) => el('button', { class: 'bp', 'aria-pressed': dab === kr ? 'true' : 'false', on: { click: () => nukreipti(d, P, kr) } }, el('i', { style: `background:${sp}` }), el('span', {}, el('b', {}, b), s ? el('span', {}, s) : null));
    kort(el('h2', {}, v ? v.p.pav : vard(d), el('small', {}, `Kur nukreipti ${val(h)}?`)), ...T1.map(t => pas(t.id, SP.t, t.pav, d.key[0] === 'n' && t.id === zg?.[0] ? zg[1] : '')), pas('kaifas', SP.k, 'Kaifas'), pas('atsisakyti', SP.u, 'Atsisakyti'), dab ? pas('jokia', SP.n, 'Be krypties') : null,
      !v && d.p.length > 1 ? el('div', { class: 'bs' }, ...d.p.map(x => el('button', { on: { click: () => srovesKortele(key, x.p.id) } }, el('span', {}, x.p.pav), el('b', { class: 'sk' }, val(x.h)), el('i', { html: ik('desine') })))) : null); V.querySelector('.bp').focus({ preventScroll: true });
  }
  function salosKortele(id) { const t = K.tikslai.find(x => x.id === id), i = el('input', { type: 'text', maxlength: 40, value: t.pav, 'aria-label': 'Tikslas', placeholder: 'Tikslas', autocomplete: 'off' }); akt = { z: 's:' + id }; zymos();
    kort(el('form', { on: { submit: e => { e.preventDefault(); const v = i.value.trim().replace(/\s+/g, ' '); akt = null; kort(); if (v !== t.pav) keisti([{ k: 'tikslas', id, v }], { tekstas: v ? `Tikslas: ${v}` : 'Sala tuščia' }); else zymos(); } } }, i, el('button', { class: 'mg', 'aria-label': 'Išsaugoti', html: ik('varnele') }))); i.focus(); i.select(); }

  // ---------- kadras ----------
  const q = V3(0, 0, 0), kt = V3(-.3, 0, -.1); function kadras(ms) {
    const t = ramu ? 0 : ms / 1000, k = G.pirm || ramu ? 1 : .07, siaur = innerWidth < 600, asp = G.kam.aspect, zemas = siaur ? 0 : max(0, min(1, (900 - innerHeight) / 260)), r = 34 * max(1, (siaur ? 1.2 : 1.5) / asp) * (1 + .26 * zemas), A = (siaur ? 70 : 50) * PI / 180; kt.z = -.1 - 2.2 * zemas; G.kam.position.set(kt.x, sin(A) * r, kt.z + cos(A) * r); G.kam.lookAt(kt); G.kam.updateMatrixWorld(); G.jm.uniforms.t.value = t;
    const sr = (s, o) => { s.dab.forEach((p, i) => p.lerp(s.tik[i], k)); s.w = art(s.w, s.wT ?? s.w, G.pirm || ramu ? 1 : .12); juosta(s); const u = s.m.material.uniforms; u.t.value = s.d.key === 'u' ? 0 : t; u.c.value.lerp(s.sp, k); u.o.value = art(u.o.value, o, G.pirm || ramu ? 1 : .1); };
    for (const s of srv.values()) sr(s, (s.d.key === 'u' ? .35 : s.d.spej ? .62 : 1) * (akt && akt.z !== s.d.key ? .4 : 1)); islaisvinti = islaisvinti.filter(s => { sr(s, 0); if (s.m.material.uniforms.o.value > .02) return true; G.s.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); return false; });
    for (const x of G.salos.values()) { const u = x.m.material.uniforms.uDaz; u.value = art(u.value, x.daz, G.pirm || ramu ? 1 : .04); }
    let d = G.laivoK - G.laivas.rotation.y; d = atan2(sin(d), cos(d)); G.laivas.rotation.y += d * (G.pirm || ramu ? 1 : .05); G.laivas.rotation.z = sin(t * 1.1) * .035; G.laivas.position.y = sin(t * 1.4) * .03; G.R.render(G.s, G.kam); G.pirm = 0;
    // užrašai: prie savo vietos, bet vienas ant kito nelipa
    const M = 6, R = [], h0 = V.querySelector('.bh').getBoundingClientRect(), kk = V.querySelector('.bk'), kr = kk.hidden ? null : kk.getBoundingClientRect(), ap = innerHeight - 14; q.copy(BUR).setY(.8).project(G.kam); { const a = innerWidth * .035 + 8; R.push([(q.x + 1) / 2 * innerWidth - a, (1 - q.y) / 2 * innerHeight - a, a * 2, a * 1.7]); } for (const z of zym) { q.copy(z.p()).project(G.kam); const w = z.w ||= z.e.offsetWidth, h = z.h ||= z.e.offsetHeight; let x = max(M, min(innerWidth - w - M, (q.x + 1) / 2 * innerWidth - w / 2)), y = min(ap - h, (1 - q.y) / 2 * innerHeight - h / 2); if (y < h0.bottom + 6 && x < h0.right) y = h0.bottom + 6; if (y < 66 && x + w > innerWidth - 66) y = 66;
      const laisva = (a, b) => a >= M && a + w <= innerWidth - M && b + h <= ap && !(b < h0.bottom + 4 && a < h0.right + 4) && !(b < 62 && a + w > innerWidth - 64) && !R.some(s => a < s[0] + s[2] + 4 && a + w + 4 > s[0] && b < s[1] + s[3] + 3 && b + h + 3 > s[1]); if (!laisva(x, y)) { let g = 1e9, gx = x, gy = y; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const a = max(M, min(innerWidth - w - M, x + i * 22)), b = y + j * 18, c = hypot(a - x, (b - y) * 1.2); if (c < g && laisva(a, b)) { g = c; gx = a; gy = b; } } x = gx; y = gy; } R.push([x, y, w, h]); z.x = z.x === undefined ? x : art(z.x, x, .35); z.y = z.y === undefined ? y : art(z.y, y, .35); z.e.style.transform = `translate(${z.x.toFixed(1)}px,${z.y.toFixed(1)}px)`; z.e.style.visibility = kr && x + w > kr.left && x < kr.right && y + h > kr.top && y < kr.bottom ? 'hidden' : ''; }
  }

  // ---------- atverti, uždaryti ----------
  function piesti() { if (V.hidden) return; sudeti(); if (akt && akt.z[0] !== 's' && !srv.has(akt.z)) { akt = null; kort(); } zymos(); virsus(); }
  function atverti() { V.hidden = false; uzmigti(true); vakaras.value = 0; if (!G) scena(); prJ = null; akt = null; V.replaceChildren(G.gl, el('div', { class: 'bz' }), el('header', { class: 'bh' }, el('h2', {}), el('p', {}), el('div', { class: 'bj' })), el('button', { class: 'mg uzd', 'aria-label': 'Uždaryti', html: ik('x'), on: { click: uzdaryti } }), el('aside', { class: 'bk', hidden: true })); G.pirm = 1; dydis(); piesti(); G.R.setAnimationLoop(kadras); }
  function uzdaryti() { if (V.hidden) return; G.R.setAnimationLoop(null); V.hidden = true; V.replaceChildren(); zym = []; akt = null; uzmigti(false); }
  function klavisas(e) { const l = e.target.tagName === 'INPUT'; if (e.key === 'Escape') { e.preventDefault(); return akt ? uzverti() : uzdaryti(); } if (!l && e.key.toLowerCase() === 'z' && !e.altKey) { e.preventDefault(); atsaukti(); } }
  return { atverti, uzdaryti, piesti, klavisas, get atidarytas() { return !V.hidden; }, get kursas() { return K; } };
}
