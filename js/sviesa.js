// Šviesa: iš kodo sudėtas kambarys su langu ir lempa – iš jo ateina atspindžiai ir minkštas užpildas.
import * as T from './vendor/three.module.js';
export function aplinka(r, scena, i = .75) {
  const e = new T.Scene(), pl = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  const g = new T.SphereGeometry(20, 32, 20), c = new Float32Array(g.attributes.position.count * 3), A = new T.Color('#b98f6a'), B = new T.Color('#f3ead9'), D = new T.Color('#cfdcdc'), q = new T.Color();
  for (let j = 0; j < c.length / 3; j++) { const y = g.attributes.position.getY(j) / 20; y < 0 ? q.copy(B).lerp(A, -y) : q.copy(B).lerp(D, y); q.toArray(c, j * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3));
  e.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  pl('#fff3dc', 7, -9, 8, 5, 5, 7); pl('#fff3dc', 7, -4, 9, 9, 3, 6); pl('#e3f0f4', 3, 9, 7, -6, 7, 5); pl('#ffcf96', 3.5, 9, 2, 8, 3, 3);
  const pm = new T.PMREMGenerator(r); scena.environment = pm.fromScene(e, .02).texture; scena.environmentIntensity = i; pm.dispose(); }
