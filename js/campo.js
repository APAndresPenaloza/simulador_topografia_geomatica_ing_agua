/* Piezas de campo para las escenas 3D: relieve con curvas de nivel, bloques de perfil, trípodes, miras y un lote de objetos que se reutilizan.
   Este = x, Norte = −z, altura = y. const o = T.lote(g); en actualizar: o.empieza(); o.barra('a', …); …; o.termina(); lo que no se nombra se esconde. */
(function (G) {
  'use strict';
  const T = G.TOPO.tres;
  T.C = { nar: '#FF8A3D', agua: '#45B7E8', ama: '#FFD35C', ver: '#7ED69A', roj: '#FF6B5E', bla: '#F6F3EA', tie: '#A9784C', pas: '#6FA765', gri: '#9FB3AE' };
  const RAMPA = [[0, '#3F8F6B'], [0.25, '#8DB465'], [0.5, '#DCC46F'], [0.75, '#C08850'], [1, '#EFE2CB']];
  T.rampa = (t) => { const x = Math.max(0, Math.min(1, t)); let i = 1; while (i < RAMPA.length - 1 && RAMPA[i][0] < x) i++; const [a, p] = RAMPA[i - 1], [b, q] = RAMPA[i]; return T.col(p).lerp(T.col(q), (x - a) / (b - a)); };
  const FONDO = 'rgba(8,32,30,.8)';

  T.lote = (g) => {
    const P = new Map(); let us = new Set(); const arriba = new THREE.Vector3(0, 1, 0), V = (a) => new THREE.Vector3(...a);
    const pieza = (k, crear) => { let m = P.get(k); if (!m) { m = crear(); P.set(k, m); g.add(m); } us.add(k); m.visible = true; return m; };
    const tinta = (m, c) => { const q = T.col(c); m.material.color.copy(q); m.material.emissive.copy(q); };
    const o = {
      empieza() { us = new Set(); }, termina() { P.forEach((m, k) => { if (!us.has(k)) m.visible = false; }); }, pieza,
      barra(k, a, b, color, r = 0.03, emis = 0.3) { const m = pieza(k, () => new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), T.mat(color, { emis, propio: true }))), A = V(a), d = V(b).sub(A), L = d.length(); if (L < 1e-5) { m.visible = false; return m; } m.scale.set(r, L, r); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(arriba, d.normalize()); tinta(m, color); return m; },
      guiones(k, a, b, color, r = 0.02, n = 12) { for (let i = 0; i < n; i++) { const p = (t) => a.map((x, j) => x + (b[j] - x) * t); o.barra(`${k}~${i}`, p(i / n), p((i + 0.55) / n), color, r); } },
      cinta(k, pts, color, r = 0.03) { for (let i = 1; i < pts.length; i++) o.barra(`${k}~${i}`, pts[i - 1], pts[i], color, r); },
      flecha(k, a, b, color, r = 0.035) { const d = V(b).sub(V(a)), L = d.length(); if (L < 0.02) return; d.normalize(); const h = Math.min(r * 6, L * 0.5), c = V(b).addScaledVector(d, -h); o.barra(k, a, c.toArray(), color, r); const m = pieza(k + '^', () => new THREE.Mesh(new THREE.ConeGeometry(1, 1, 18), T.mat(color, { emis: 0.3, propio: true }))); m.scale.set(r * 2.8, h, r * 2.8); m.position.copy(c).addScaledVector(d, h / 2); m.quaternion.setFromUnitVectors(arriba, d); tinta(m, color); },
      bola(k, p, r, color) { const m = pieza(k, () => new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), T.mat(color, { emis: 0.25, propio: true }))); m.scale.setScalar(r); m.position.set(...p); tinta(m, color); return m; },
      letra(k, p, t, { alto = 0.3, color = '#FFFFFF', fondo = FONDO } = {}) { const m = pieza(k, () => T.etiqueta(t, { alto, color, fondo })); m.texto(t); m.position.set(...p); return m; },
      /** Malla de triángulos [[x,y,z], …] de a tres. */
      malla(k, tri, color, op = {}) { const m = pieza(k, () => new THREE.Mesh(new THREE.BufferGeometry(), T.mat(color, { lado: 2, rug: 0.75, ...op, propio: true }))); m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); m.geometry.computeVertexNormals(); m.material.color.copy(T.col(color)); return m; },
      /** Polígono horizontal [[x, z], …] a la altura y. */
      placa(k, pts, y, color, op) { const t = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []); return o.malla(k, t.flatMap((c) => c.map((i) => [pts[i][0], y, pts[i][1]])), color, op); },
      /** Bloque extruido: perfil superior [[x, y], …], base inferior (número o lista de alturas) y fondo de z0 a z1. */
      bloque(k, sup, inf, z0, z1, color, op) { const b = (i) => (Array.isArray(inf) ? inf[i] : inf), t = [], cu = (p, q, r, s) => t.push(p, q, r, p, r, s); for (let i = 1; i < sup.length; i++) { const [xa, ya] = sup[i - 1], [xb, yb] = sup[i], a = b(i - 1), c = b(i); cu([xa, ya, z1], [xb, yb, z1], [xb, yb, z0], [xa, ya, z0]); cu([xa, a, z1], [xb, c, z1], [xb, yb, z1], [xa, ya, z1]); cu([xb, c, z0], [xa, a, z0], [xa, ya, z0], [xb, yb, z0]); } const e = (i) => { const [x, y] = sup[i]; cu([x, b(i), z0], [x, b(i), z1], [x, y, z1], [x, y, z0]); }; e(0); e(sup.length - 1); return o.malla(k, t, color, op); },
      norte(x, z, y = 0.05) { o.flecha('norte', [x, y, z + 0.45], [x, y, z - 0.45], T.C.bla, 0.03); o.letra('norteN', [x, y + 0.1, z - 0.72], 'N', { alto: 0.32 }); },
    };
    return o;
  };

  /** Relieve cuadrado de n × n vértices con bordes. .poner(z, {alto, min, max, eq, color}) con z[fila][columna], fila 0 al norte. */
  T.relieve = ({ n, w = 6, d = w, base = 0.35 }) => {
    const N = n * n, B = 4 * n, pos = new Float32Array((N + 2 * B) * 3), cl = new Float32Array((N + 2 * B) * 3), hh = new Float32Array(N + 2 * B), ix = [], X = (c) => (c / (n - 1) - 0.5) * w, Z = (r) => (r / (n - 1) - 0.5) * d;
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) { const a = r * n + c; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const borde = []; for (let c = 0; c < n; c++) borde.push(c); for (let r = 0; r < n; r++) borde.push(r * n + n - 1); for (let c = n - 1; c >= 0; c--) borde.push((n - 1) * n + c); for (let r = n - 1; r >= 0; r--) borde.push(r * n);
    for (let i = 0; i < B - 1; i++) { const a = N + 2 * i; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const ge = new THREE.BufferGeometry(); ge.setIndex(ix); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('color', new THREE.BufferAttribute(cl, 3)); ge.setAttribute('aH', new THREE.BufferAttribute(hh, 1));
    const u = { uEq: { value: 1 }, uVer: { value: 1 } }, ma = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
    ma.extensions = { derivatives: true };
    ma.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute float aH; varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = aH;'); s.fragmentShader = 'uniform float uEq; uniform float uVer; varying float vH;\nfloat raya(float f, float g){ float q = fwidth(f); return (1. - smoothstep(g - .6, g + .6, abs(fract(f - .5) - .5) / max(q, 1e-5))) * (1. - smoothstep(.25, .6, q)); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (uVer > .5 && vH > -9000.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .055, .02), max(raya(vH / uEq, .55) * .6, raya(vH / (uEq * 5.), 1.25) * .9));'); };
    const m = new THREE.Mesh(ge, ma), tierra = T.col('#6B4A30'); m.frustumCulled = false;
    m.X = X; m.Z = Z; m.Y = () => 0;
    m.poner = (z, { alto = 1.6, min, max, eq = 0, color } = {}) => {
      const t = z.flat(), a = min ?? Math.min(...t), b = max ?? Math.max(...t), e = alto / Math.max(1e-9, b - a); m.Y = (h) => (h - a) * e; m.esc = e;
      for (let i = 0; i < N; i++) { const r = Math.floor(i / n), c = i % n, h = t[i], q = (color && color(r, c, h)) || T.rampa((h - a) / Math.max(1e-9, b - a)); pos.set([X(c), m.Y(h), Z(r)], 3 * i); cl.set([q.r, q.g, q.b], 3 * i); hh[i] = h; }
      borde.forEach((v, i) => { for (let k = 0; k < 2; k++) { const j = N + 2 * i + k; pos.set([pos[3 * v], k ? -base : pos[3 * v + 1], pos[3 * v + 2]], 3 * j); cl.set([tierra.r, tierra.g, tierra.b], 3 * j); hh[j] = -9999; } });
      u.uEq.value = eq || 1; u.uVer.value = eq ? 1 : 0; ['position', 'color', 'aH'].forEach((k) => { ge.attributes[k].needsUpdate = true; }); ge.computeVertexNormals(); return m;
    };
    return m;
  };

  /** Trípode con instrumento: 'nivel', 'estacion' o 'gnss'. El ocular queda a la altura h; .cabeza gira. */
  T.equipo = (tipo, h = 1) => {
    const g = new THREE.Group(), y = h * 0.8; for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + 0.5; g.add(T.barra([Math.cos(a) * h * 0.34, 0, Math.sin(a) * h * 0.34], [Math.cos(a) * 0.05, y, Math.sin(a) * 0.05], 0.022 * h, '#D9A441')); }
    const c = new THREE.Group(); c.position.y = h; g.add(c); g.cabeza = c; const p = T.cilindro(0.1, 0.1, 0.05, '#2B3B3A'); p.scale.setScalar(h); p.position.y = y; g.add(p); const pon = (m, x, yy, z) => { m.position.set(x, yy, z); m.scale.multiplyScalar(h); c.add(m); return m; };
    if (tipo === 'gnss') { pon(T.cilindro(0.16, 0.2, 0.12, '#F1EFE6'), 0, -0.02, 0); g.add(T.barra([0, y, 0], [0, h - 0.05, 0], 0.02 * h, '#2B3B3A')); }
    else { if (tipo === 'estacion') { pon(T.caja(0.07, 0.34, 0.16, '#F2B632'), 0, 0, 0.13 * h); pon(T.caja(0.07, 0.34, 0.16, '#F2B632'), 0, 0, -0.13 * h); pon(T.caja(0.2, 0.08, 0.34, '#2B3B3A'), 0, -0.16 * h, 0); } const t = pon(T.cilindro(tipo === 'nivel' ? 0.075 : 0.06, 0.06, tipo === 'nivel' ? 0.42 : 0.3, tipo === 'nivel' ? '#2E8F7A' : '#2B3B3A'), 0, 0, 0); t.rotation.z = -Math.PI / 2; g.tubo = t; const l = pon(T.cilindro(0.05, 0.05, 0.02, '#8FD3F0', { emis: 0.4 }), (tipo === 'nivel' ? 0.215 : 0.155) * h, 0, 0); l.rotation.z = Math.PI / 2; }
    return g;
  };
  /** Mira de nivelación de altura h (unidades de la escena), pintada por tramos. */
  T.mira = (h, n = 8) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const m = T.caja(0.11, h / n, 0.04, i % 2 ? '#F6F3EA' : '#D8412F'); m.position.y = (h * (i + 0.5)) / n; g.add(m); } return g; };
})(typeof window !== 'undefined' ? window : globalThis);
