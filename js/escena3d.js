/* Escena 3D: un solo lienzo, piezas listas para armar y cámara que se gira con el dedo, el ratón o el teclado.
   Los módulos usan TOPO.tres (aquí, T). Si no hay WebGL, iniciar() devuelve false y el resto de la página sigue funcionando. */
(function (G) {
  'use strict';
  const TOPO = (G.TOPO = G.TOPO || {}), T = (TOPO.tres = {});
  let ren, esc, cam, cont, act = null, visible = true, quieto = false, ult = 0, reloj = 0, pedido = 0, sucio = true;
  const orb = { az: 0.6, pol: 1.15, dist: 9, y: 0, min: 3, max: 22, tocado: false };
  const suave = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const col = (c) => new THREE.Color(c).convertSRGBToLinear();

  T.iniciar = (el) => {
    cont = el;
    if (!G.THREE) return false;
    try { ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return false; }
    ren.setPixelRatio(Math.min(2, G.devicePixelRatio || 1)); ren.outputEncoding = THREE.sRGBEncoding;
    const cv = ren.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'img'); el.prepend(cv);
    esc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    esc.add(new THREE.HemisphereLight(0xffffff, 0x3a4a3a, 0.2));
    const luz = new THREE.DirectionalLight(0xffffff, 0.72); luz.position.set(4, 8, 6); esc.add(luz);
    const contra = new THREE.DirectionalLight(0xbfe6ff, 0.3); contra.position.set(-6, 3, -5); esc.add(contra);
    ambiente(); controles(cv);
    new ResizeObserver(medir).observe(el); medir();
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; pedir(); }, { threshold: 0.02 }).observe(el);
    document.addEventListener('visibilitychange', pedir);
    return true;
  };
  // Reflejos suaves: una habitación con dos ventanas.
  function ambiente() {
    try {
      const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1), m = (c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide });
      const pared = new THREE.Mesh(g, m('#6f8791', 0.36)); pared.scale.set(20, 12, 20); s.add(pared);
      [[0, 5.8, 0, 7, 0.1, 4, 1.7], [-9.8, 1.5, 2, 0.1, 4, 5, 1.7], [7, 2, 9.8, 3, 3, 0.1, 2]].forEach(([x, y, z, a, b, c, i]) => { const v = new THREE.Mesh(g, m('#ffffff', i)); v.position.set(x, y, z); v.scale.set(a, b, c); s.add(v); });
      const p = new THREE.PMREMGenerator(ren); esc.environment = p.fromScene(s, 0.03).texture; p.dispose();
    } catch (e) { /* sin reflejos */ }
  }
  function medir() { const w = cont.clientWidth, h = cont.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); sucio = true; pedir(); }
  function controles(cv) {
    const p = new Map(); let d0 = 0;
    cv.addEventListener('pointerdown', (e) => { p.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* puntero ya liberado */ } orb.tocado = true; if (p.size === 2) { const [a, b] = [...p.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', (e) => {
      const q = p.get(e.pointerId); if (!q) return;
      const dx = e.clientX - q[0], dy = e.clientY - q[1]; p.set(e.pointerId, [e.clientX, e.clientY]);
      if (p.size === 2) { const [a, b] = [...p.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0) T.acercar(d0 / d); d0 = d; }
      else { orb.az -= dx * 0.008; orb.pol = Math.max(0.25, Math.min(1.75, orb.pol - dy * 0.006)); }
      sucio = true; pedir();
    });
    const fin = (e) => { p.delete(e.pointerId); d0 = 0; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', (e) => { if (!e.ctrlKey && document.activeElement !== cv) return; e.preventDefault(); T.acercar(Math.exp(e.deltaY * 0.001)); }, { passive: false });
    cv.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (k) { orb.az += k[0]; orb.pol = Math.max(0.25, Math.min(1.75, orb.pol + k[1])); } else if (e.key === '+') T.acercar(0.9); else if (e.key === '-') T.acercar(1.1); else return; e.preventDefault(); orb.tocado = true; sucio = true; pedir(); });
  }
  T.acercar = (k) => { orb.dist = Math.max(orb.min, Math.min(orb.max, orb.dist * k)); sucio = true; pedir(); };
  T.centrar = () => { if (act) Object.assign(orb, { az: 0.6, pol: 1.15, dist: 9, y: 0 }, act.cam, { tocado: false }); sucio = true; pedir(); };

  // ------------------------------------------------------------ Ciclo de dibujo
  function pedir() { if (ren && !quieto && !pedido && visible && !document.hidden) { ult = 0; pedido = requestAnimationFrame(paso); } }
  function paso(ms) {
    pedido = 0; if (quieto || !visible || document.hidden) return;
    const dt = ult ? Math.min(0.05, (ms - ult) / 1000) : 0.016; ult = ms;
    const mueve = suave() && act && act.animar; if (mueve) { reloj += dt; act.animar(act.o, reloj, dt); }
    if (mueve || sucio) dibujar();
    if (mueve) pedido = requestAnimationFrame(paso);
  }
  function dibujar() {
    sucio = false; if (!act) return;
    // En pantallas angostas la cámara se aleja lo necesario para que quepa el ancho de la escena (cam.ancho).
    const c = act.cam, cabe = c.ancho ? (c.ancho * 1.06) / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) / (c.dist || 9) : cam.aspect < 1 ? 1 / Math.max(0.55, cam.aspect) : 1, r = orb.dist * Math.max(1, cabe), s = Math.sin(orb.pol);
    cam.position.set(r * s * Math.sin(orb.az), orb.y + r * Math.cos(orb.pol), r * s * Math.cos(orb.az)); cam.lookAt(0, orb.y, 0); ren.render(esc, cam);
  }
  const guardadas = new Map();
  /** Muestra la escena de un módulo; la crea la primera vez. def: { cam: { az, pol, dist, y, ancho }, crear(T, g, r, p) → o, actualizar(o, r, p), animar(o, t, dt) }. */
  T.mostrar = (id, def, r, p) => {
    if (!ren) return;
    if (act) act.g.visible = false;
    let a = guardadas.get(id);
    if (!a) { const g = new THREE.Group(); esc.add(g); a = { g, def, cam: def.cam || {}, o: def.crear(T, g, r, p) || {} }; a.animar = def.animar && ((o, t, dt) => def.animar(o, t, dt)); guardadas.set(id, a); }
    a.g.visible = true; act = a; if (def.actualizar) def.actualizar(a.o, r, p); T.centrar();
  };
  T.actualizar = (r, p) => { if (act && act.def.actualizar) act.def.actualizar(act.o, r, p); if (act && !suave() && act.animar) act.animar(act.o, reloj, 0.3); sucio = true; pedir(); };
  T.quieto = (q) => { quieto = q; if (!q) pedir(); };
  /** Avanza y dibuja n cuadros a mano: sirve para pruebas, capturas e informes. */
  T.cuadro = (n = 1, dt = 0.033) => { if (!ren || !act) return; for (let i = 0; i < n; i++) { reloj += dt; if (act.animar) act.animar(act.o, reloj, dt); } dibujar(); };
  T.capturar = () => { if (!ren || !act) return null; dibujar(); return ren.domElement.toDataURL('image/png'); };

  // ------------------------------------------------------------ Materiales y piezas
  const mats = new Map(), geos = new Map();
  const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
  T.col = col;
  /** Material; con { op } menor que 1 es transparente. propio: true para poder cambiarle el color sin afectar a otros. */
  T.mat = (color, { op = 1, rug = 0.38, met = 0, emis = 0, propio = false, lado } = {}) => {
    const k = [color, op, rug, met, emis, lado].join(); if (!propio && mats.has(k)) return mats.get(k);
    const m = new THREE.MeshStandardMaterial({ color: col(color), roughness: rug, metalness: met, transparent: op < 1, opacity: op, depthWrite: op >= 0.95, side: lado === 2 ? THREE.DoubleSide : THREE.FrontSide });
    if (emis) { m.emissive = col(color); m.emissiveIntensity = emis; } if (!propio) mats.set(k, m); return m;
  };
  const poner = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  T.esfera = (r, color, o) => { const m = new THREE.Mesh(geo('esf', () => new THREE.SphereGeometry(1, 28, 20)), T.mat(color, o)); m.scale.setScalar(r); return m; };
  T.cilindro = (r1, r2, h, color, o = {}) => new THREE.Mesh(geo(`cil${r1},${r2},${h},${o.abierto}`, () => new THREE.CylinderGeometry(r1, r2, h, 40, 1, !!o.abierto)), T.mat(color, o));
  T.caja = (w, h, d, color, o) => new THREE.Mesh(geo(`caj${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), T.mat(color, o));
  T.aro = (r, gr, color, o) => new THREE.Mesh(geo(`aro${r},${gr}`, () => new THREE.TorusGeometry(r, gr, 10, 72)), T.mat(color, o));
  /** Barra entre dos puntos [x,y,z]. */
  T.barra = (a, b, r, color, o) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = new THREE.Mesh(geo('uni', () => new THREE.CylinderGeometry(1, 1, 1, 18)), T.mat(color, o)); m.scale.set(r, d.length(), r); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  T.flecha = (a, b, color, r = 0.04) => { const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), n = d.clone().normalize(), c = A.clone().addScaledVector(n, Math.max(0.01, L - r * 5)); g.add(T.barra(a, c.toArray(), r, color, { emis: 0.25 })); const k = new THREE.Mesh(geo('cono', () => new THREE.ConeGeometry(1, 1, 20)), T.mat(color, { emis: 0.25 })); k.scale.set(r * 2.6, r * 5, r * 2.6); k.position.copy(c).addScaledVector(n, r * 2.5); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); g.add(k); return g; };
  T.sombra = (r) => { const t = geo('sombra', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(2,18,16,.6)'); g.addColorStop(1, 'rgba(2,18,16,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }); const m = new THREE.Mesh(geo('plano', () => new THREE.PlaneGeometry(2, 2)), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.setScalar(r); m.renderOrder = -2; return m; };
  /** Letrero que siempre mira a la cámara; entiende x₀ y x². Con .texto(t) cambia. */
  T.etiqueta = (t, { alto = 0.34, color = '#FFFFFF', fondo = '' } = {}) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false })); s.renderOrder = 9;
    s.texto = (txt) => {
      if (s.userData.t === txt) return s; s.userData.t = txt;
      const P = 64, pz = [...String(txt).matchAll(/([₀-₉]+)|([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)|([^₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)/g)].map((m) => (m[1] ? [[...m[1]].map((q) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(q)).join(''), 0.66, 0.2] : m[2] ? [[...m[2]].map((q) => (q === '⁺' ? '+' : q === '⁻' ? '−' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(q))).join(''), 0.66, -0.34] : [m[3], 1, 0]));
      const f = (k) => `600 ${P * k}px Archivo, "Segoe UI", system-ui, sans-serif`; let w = 0; pz.forEach((q) => { x.font = f(q[1]); q[3] = x.measureText(q[0]).width; w += q[3]; });
      c.width = Math.ceil(w + 36); c.height = P * 1.5; if (fondo) { x.fillStyle = fondo; x.beginPath(); if (x.roundRect) x.roundRect(0, 0, c.width, c.height, 18); else x.rect(0, 0, c.width, c.height); x.fill(); }
      x.fillStyle = color; x.textBaseline = 'middle'; let X = 18; pz.forEach((q) => { x.font = f(q[1]); x.fillText(q[0], X, c.height / 2 + 3 + P * q[2]); X += q[3]; });
      tx.dispose(); tx.needsUpdate = true; s.scale.set((alto * c.width) / c.height, alto, 1); return s;
    };
    return s.texto(t);
  };

  // ------------------------------------------------------------ Enjambre de partículas
  const M4 = () => new THREE.Matrix4();
  /** n partículas que se mueven dentro de una caja [ancho, alto, fondo] o de un cilindro { r, h } apoyado en y0. .meta(k): cuántas se ven. */
  T.enjambre = ({ n = 60, r = 0.08, color = '#FFFFFF', caja, cil, y0 = 0, vel = 0.5, op = 1, emis = 0.15 }) => {
    const mt = T.mat(color, { op, rug: 0.35, emis, propio: true }), m = new THREE.InstancedMesh(geo('esfMini', () => new THREE.SphereGeometry(1, 14, 10)), mt, n), P = new Float32Array(n * 3), U = new Float32Array(n * 3), z = M4(); m.frustumCulled = false;
    const reg = caja ? { w: caja[0] / 2, h: caja[1], d: caja[2] / 2 } : { R: cil.r, h: cil.h }; let visto = n, meta = n, esc1 = r;
    const nace = (i) => { if (caja) { P[3 * i] = (Math.random() * 2 - 1) * reg.w; P[3 * i + 2] = (Math.random() * 2 - 1) * reg.d; } else { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * reg.R; P[3 * i] = q * Math.cos(a); P[3 * i + 2] = q * Math.sin(a); } P[3 * i + 1] = y0 + Math.random() * reg.h; for (let k = 0; k < 3; k++) U[3 * i + k] = (Math.random() * 2 - 1); };
    for (let i = 0; i < n; i++) nace(i);
    const o = { obj: m, mat: mt, P, reg, vel, meta(k) { meta = Math.max(0, Math.min(n, Math.round(k))); return o; }, ya() { visto = meta; return o; }, radio(x) { esc1 = x; return o; }, alto(h) { reg.h = h; return o; }, color(c) { mt.color.copy(col(c)); mt.emissive.copy(col(c)); return o; }, nace,
      mover(dt, fuerza) {
        visto += Math.sign(meta - visto) * Math.min(Math.abs(meta - visto), Math.max(1, Math.abs(meta - visto) * 0.12)); const N = Math.round(visto), f = Math.sqrt(dt) * 1.6;
        for (let i = 0; i < N; i++) {
          const a = 3 * i; for (let k = 0; k < 3; k++) { U[a + k] = U[a + k] * (1 - 0.6 * dt) + (Math.random() - 0.5) * f; P[a + k] += U[a + k] * o.vel * dt; }
          if (fuerza) fuerza(P, U, a, dt, i);
          if (P[a + 1] < y0 + r) { P[a + 1] = y0 + r; U[a + 1] = Math.abs(U[a + 1]); } if (P[a + 1] > y0 + reg.h - r) { P[a + 1] = y0 + reg.h - r; U[a + 1] = -Math.abs(U[a + 1]); }
          if (caja) { if (Math.abs(P[a]) > reg.w - r) { P[a] = Math.sign(P[a]) * (reg.w - r); U[a] *= -1; } if (Math.abs(P[a + 2]) > reg.d - r) { P[a + 2] = Math.sign(P[a + 2]) * (reg.d - r); U[a + 2] *= -1; } }
          else { const q = Math.hypot(P[a], P[a + 2]), L = reg.R - r; if (q > L) { P[a] *= L / q; P[a + 2] *= L / q; U[a] *= -0.8; U[a + 2] *= -0.8; } }
          z.makeScale(esc1, esc1, esc1); z.setPosition(P[a], P[a + 1], P[a + 2]); m.setMatrixAt(i, z);
        }
        m.count = N; m.instanceMatrix.needsUpdate = true;
      } };
    o.mover(0.016); return o;
  };
})(typeof window !== 'undefined' ? window : globalThis);
