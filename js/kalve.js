// Kalvė: iš paprastų kūnų sudeda vieną miniatiūros geometriją (viena miniatiūra – vienas piešimo kvietimas).
import * as T from './vendor/three.module.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
export const TAU = Math.PI * 2;
export const seka = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
const C = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();
const talp = new Map(), geo = (k, f) => { let g = talp.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); talp.set(k, g); } return g; };

export class Kalve {
  constructor() { this.d = []; this.gr = [new T.Matrix4()]; }
  // grupė: visi kūnai f viduje perkeliami kartu
  grupe([x = 0, y = 0, z = 0] = [], rot = [0, 0, 0], sk = 1, f) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), Array.isArray(sk) ? new T.Vector3(...sk) : new T.Vector3(sk, sk, sk)); this.gr.push(this.gr.at(-1).clone().multiply(m)); f(this); this.gr.pop(); return this; }
  deti(g, [x = 0, y = 0, z = 0], sp, o = {}, sk = [1, 1, 1]) { E.set(...(o.rot || [0, 0, 0])); M.compose(V.set(x, y, z), Q.setFromEuler(E), S.set(...sk)); this.d.push([g, this.gr.at(-1).clone().multiply(M), sp, o.m || 0, o.r ?? .62, o.e || 0]); return this; }
  // y – kūno apačia
  deze([w, h, d], p, sp, o = {}) { const b = Math.min(o.b ?? .035, w / 2.1, h / 2.1, d / 2.1), k = `b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${b.toFixed(3)}`; return this.deti(geo(k, () => new RoundedBoxGeometry(w, h, d, 1, b).translate(0, h / 2, 0)), p, sp, o); }
  cil([r1, r2, h], p, sp, o = {}) { const n = o.n || (Math.max(r1, r2) > .5 ? 40 : Math.max(r1, r2) > .12 ? 18 : 8); return this.deti(geo(`c${r1.toFixed(3)},${r2.toFixed(3)},${h.toFixed(3)},${n}`, () => { const bb = Math.min(.03, h * .3, Math.max(r1, r2) * .3), pt = []; if (o.astr) return new T.CylinderGeometry(r2, r1, h, n).translate(0, h / 2, 0); pt.push([0, 0], [Math.max(0, r1 - bb), 0], [r1, bb], [r2, h - bb], [Math.max(0, r2 - bb), h], [0, h]); return new T.LatheGeometry(pt.map(q => new T.Vector2(...q)), n); }), p, sp, o); }
  kug(r, p, sp, o = {}) { const sk = Array.isArray(r) ? r : [r, r, r]; return this.deti(geo(o.low ? 'ko' : 'k', () => o.low ? new T.IcosahedronGeometry(1, 1) : new T.SphereGeometry(1, 18, 12)), p, sp, o, sk); }
  tor([R, r], p, sp, o = {}) { const a = o.lankas || TAU; return this.deti(geo(`t${R.toFixed(3)},${r.toFixed(3)},${a.toFixed(3)}`, () => new T.TorusGeometry(R, r, 6, R > .4 ? 40 : 20, a)), p, sp, o); }
  tek(pts, p, sp, o = {}) { return this.deti(geo('l' + JSON.stringify(pts) + (o.n || 32), () => new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), o.n || 32)), p, sp, o); }
  // plokščia figūra su storiu, stovi XY plokštumoje
  fig(k, piesk, st, p, sp, o = {}) { return this.deti(geo(`f${k}${st}`, () => { const s = new T.Shape(); piesk(s); const g = new T.ExtrudeGeometry(s, { depth: st, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 14 }); return g.translate(0, 0, -st / 2); }), p, sp, o); }
  vamz(pts, r, sp, o = {}) { return this.deti(geo(`v${JSON.stringify(pts)}${r}`, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), o.seg || 24, r, 8)), [0, 0, 0], sp, o); }
  geometrija() {
    let n = 0; for (const [g] of this.d) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), A = new Float32Array(n * 3), nm = new T.Matrix3(); let i = 0;
    for (const [g, m, sp, me, ro, em] of this.d) { const p = g.attributes.position, no = g.attributes.normal; nm.getNormalMatrix(m); C.set(sp);
      for (let j = 0; j < p.count; j++, i++) { V.fromBufferAttribute(p, j).applyMatrix4(m).toArray(P, i * 3); V.fromBufferAttribute(no, j).applyMatrix3(nm).normalize().toArray(N, i * 3); C.toArray(K, i * 3); A[i * 3] = me; A[i * 3 + 1] = ro; A[i * 3 + 2] = em; } }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); r.setAttribute('color', new T.BufferAttribute(K, 3)); r.setAttribute('aM', new T.BufferAttribute(A, 3)); r.computeBoundingSphere(); r.computeBoundingBox(); return r;
  }
}

// Bendra medžiaga: spalva, metalas, šiurkštumas ir švytėjimas – viršūnėse. „Dažai“ (0–1) kyla nuo apačios: gipsas virsta spalva.
export const vakaras = { value: 0 };
export function medziaga(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...o });
  m.uniforms = { uDaz: { value: 1 }, uH: { value: 2 }, uDulk: { value: 0 }, uZvilg: { value: 0 }, uVak: vakaras, uAkm: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, m.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM;varying vec3 vM;varying float vY;varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vY=position.y;vUp=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;varying float vY;varying float vUp;uniform float uDaz,uH,uDulk,uZvilg,uVak,uAkm;float dz_;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float kr=uDaz*(uH+.5)-.25; dz_=1.-smoothstep(kr-.12,kr+.12,vY);
        float sv=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 gip=mix(vec3(.80,.77,.715),vec3(.93,.905,.86),smoothstep(.02,.6,sv));gip=mix(gip,diffuseColor.rgb*.8+.12,.24);
        vec3 akm=mix(vec3(.36,.35,.32),vec3(.74,.71,.65),smoothstep(0.,.75,sv)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(akm,diffuseColor.rgb,.28),uAkm);
        diffuseColor.rgb=mix(gip,diffuseColor.rgb,dz_);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.70,.62),uDulk*(.25+.6*smoothstep(.2,.95,vUp)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.755,.68),max(-uZvilg,0.)*.82);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,vM.y,dz_*(1.-uDulk*.6)*(1.-uAkm*.6));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x*dz_*(1.-uAkm*.7)*(1.-uDulk*.5);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vM.z*dz_*(.25+uVak*2.4)*(1.-uAkm)+diffuseColor.rgb*max(uZvilg,0.)*.35;'); };
  m.customProgramCacheKey = () => 'kalve'; return m;
}
