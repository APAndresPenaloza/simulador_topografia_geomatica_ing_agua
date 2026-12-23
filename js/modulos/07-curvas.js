/* U5. Curvas de nivel, interpolación y pendiente sobre un modelo de terreno. */
(function () {
  const { motor: M } = TOPO, { N, D, frac } = M, n = 65, L = 200;
  const F = { cerro: (u, v) => 50 + 38 * Math.exp(-((u - 0.55) ** 2 + (v - 0.45) ** 2) / 0.06) + 5 * Math.sin(3 * u + 1) + 4 * v, valle: (u, v) => { const c = 0.5 + 0.12 * Math.sin(5 * v); return 40 + 14 * (1 - v) + 130 * (Math.sqrt((u - c) ** 2 + 0.01) - 0.1); }, collado: (u, v) => 60 + 95 * ((u - 0.5) ** 2 - (v - 0.5) ** 2) + 6 * u };
  const Z = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => f(c / (n - 1), r / (n - 1))))])), cota = (t, x, y) => F[t](x / L, 1 - y / L);
  TOPO.modulo({
    id: 'curvas', grupo: 's3', unidad: 'U5', orden: 8, corto: 'Curvas de nivel', titulo: 'Curvas de nivel y pendiente',
    idea: 'Una curva de nivel une puntos de igual cota: es la orilla que dejaría el agua a esa altura. Donde se juntan, el terreno es empinado.',
    controles: [
      { id: 't', et: 'Terreno', tipo: 'lista', ini: 'cerro', ops: [['cerro', 'Cerro'], ['valle', 'Valle con quebrada'], ['collado', 'Collado entre dos lomas']], ayuda: 'Terrenos inventados de 200 m × 200 m.' }, { id: 'eq', et: 'Equidistancia', tipo: 'lista', ini: 5, ops: [[1, '1 m'], [2, '2 m'], [5, '5 m'], [10, '10 m']] },
      { id: 'xa', et: 'Este de A', un: 'm', min: 0, max: L, paso: 1, ini: 110 }, { id: 'ya', et: 'Norte de A', un: 'm', min: 0, max: L, paso: 1, ini: 110 }, { id: 'xb', et: 'Este de B', un: 'm', min: 0, max: L, paso: 1, ini: 30 }, { id: 'yb', et: 'Norte de B', un: 'm', min: 0, max: L, paso: 1, ini: 40 },
    ],
    escenarios: [['Bajar del cerro', { t: 'cerro', eq: 5, xa: 110, ya: 110, xb: 30, yb: 40 }], ['Cruzar el valle', { t: 'valle', eq: 5, xa: 20, ya: 100, xb: 180, yb: 100 }], ['Seguir la quebrada', { t: 'valle', eq: 2, xa: 100, ya: 195, xb: 77, yb: 5 }], ['Pasar por el collado', { t: 'collado', eq: 2, xa: 100, ya: 5, xb: 100, yb: 195 }]],
    calcular(p) {
      const d = Math.hypot(p.xb - p.xa, p.yb - p.ya); if (d < 5) throw new Error('A y B están casi en el mismo sitio: sepáralos al menos 5 m.');
      const pf = M.muestra((s) => cota(p.t, p.xa + ((p.xb - p.xa) * s) / d, p.ya + ((p.yb - p.ya) * s) / d), 0, d, 120), a = pf[0][1], b = pf[120][1], cr = []; for (let i = 1; i <= 120; i++) { const [x0, z0] = pf[i - 1], [x1, z1] = pf[i], lo = Math.min(z0, z1), hi = Math.max(z0, z1); for (let k = Math.floor(lo / p.eq) + 1; k * p.eq <= hi; k++) cr.push([x0 + ((x1 - x0) * (k * p.eq - z0)) / (z1 - z0), k * p.eq]); }
      return { d, pf, a, b, dh: b - a, S: (100 * (b - a)) / d, cr, ang: Math.atan((b - a) / d) / M.R, real: pf.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pf[i][0], q[1] - pf[i][1]), 0) };
    },
    resultados: (r) => [['Pendiente media de A a B', r.S, '%', { principal: 1, d: 1 }], ['Curvas que cruza', D(r.cr.length, 0), '', { principal: 1 }], ['Cota de A', r.a, 'm', { d: 2 }], ['Cota de B', r.b, 'm', { d: 2 }], ['Distancia horizontal', r.d, 'm', { d: 2 }], ['Distancia sobre el terreno', r.real, 'm', { d: 2 }], ['Ángulo de inclinación', r.ang, '°', { d: 1 }]],
    viendo: (r, p) => `${Math.abs(r.dh) < 0.05 ? 'A y B están a la misma altura.' : `B queda ${N(Math.abs(r.dh))} m ${r.dh < 0 ? 'más abajo' : 'más arriba'} que A.`} Cada línea del terreno sube ${p.eq} m; las gruesas van cada ${5 * p.eq} m.`,
    ojo: 'En una quebrada las curvas forman una V que apunta aguas arriba; en una loma apunta cuesta abajo. Las curvas no se cruzan ni se acaban en la mitad del plano.',
    modelo: (r, p) => { const c = r.cr[0]; return [
      { t: 'Distancia entre A y B', f: '<i>d</i> = √(Δ<i>E</i>² + Δ<i>N</i>²)', s: `√((${D(p.xb - p.xa, 0)})² + (${D(p.yb - p.ya, 0)})²) = ${D(r.d, 2)} m` }, { t: 'Pendiente media', f: `<i>S</i> = 100 × ${frac('cota B − cota A', '<i>d</i>')}`, s: `100 × (${D(r.b, 2)} − ${D(r.a, 2)}) ÷ ${D(r.d, 2)} = <b>${D(r.S, 1)} %</b>` },
      { t: 'Interpolar una curva', f: `<i>x</i> = <i>d</i> × ${frac('cota de la curva − cota A', 'cota B − cota A')}`, s: c && Math.abs(r.dh) > 0.5 && (c[1] - r.a) * (c[1] - r.b) < 0 ? `La curva ${D(c[1], 0)} pasaría a ${D((r.d * (c[1] - r.a)) / r.dh, 1)} m de A si el terreno fuera recto; en el modelo pasa a ${D(c[0], 1)} m` : 'Entre A y B ninguna curva queda entre sus dos cotas' }]; },
    grafica(r, p) { const z = r.pf.map((q) => q[1]), a = Math.min(...z), b = Math.max(...z), m = Math.max(3, (b - a) * 0.12); return { titulo: 'Perfil del terreno entre A y B', ejeX: { et: 'Distancia desde A', un: 'm', min: 0, max: r.d }, ejeY: { et: 'Cota', un: 'm', min: a - m, max: b + m }, series: [{ nombre: 'Terreno', color: 5, puntos: r.pf }, { nombre: 'Pendiente media', color: 3, guion: 1, puntos: [[0, r.a], [r.d, r.b]] }], puntos: r.cr.length <= 40 ? r.cr.map((q) => ({ x: Math.min(r.d, q[0]), y: q[1], fijo: 1 })) : [] }; },
    reto(z) {
      const t = z.ent(1, 4), eq = z.de([1, 2, 5, 10]);
      if (t === 1) { const c = z.ent(2, 8), d = z.ent(4, 30) * 10, r = (100 * eq * c) / d; return { q: `Entre dos curvas de nivel hay ${c} intervalos de ${eq} m y ${d} m de distancia horizontal. ¿Cuál es la pendiente en porcentaje?`, r, tol: 0.01, abs: 0.05, un: '%', e: `Desnivel ${c * eq} m. 100 × ${c * eq} ÷ ${d} = ${N(r)} %.` }; }
      if (t === 2) { const a = z.ent(20, 80) + z.de([0.4, 0.8, 1.2]), h = z.ent(4, 9), d = z.ent(3, 9) * 10, k = Math.ceil(a) + z.ent(0, 1), r = (d * (k - a)) / h; return { q: `A está en cota ${D(a, 1)} m y B en ${D(a + h, 1)} m, a ${d} m de distancia y con pendiente uniforme. ¿A cuántos metros de A pasa la curva ${k}?`, r, tol: 0.01, abs: 0.05, un: 'm', e: `${d} × (${k} − ${D(a, 1)}) ÷ ${h} = ${N(r)} m.` }; }
      if (t === 3) { const S = z.ent(2, 25), r = (100 * eq) / S; return { q: `El terreno tiene ${S} % de pendiente y la equidistancia es ${eq} m. ¿Cuántos metros horizontales hay entre dos curvas seguidas?`, r, un: 'm', e: `${eq} ÷ ${D(S / 100, 2)} = ${N(r)} m.` }; }
      const S = z.ent(1, 8), d = z.ent(5, 40) * 10, a = z.ent(30, 90), r = a - (S * d) / 100; return { q: `Un canal arranca en cota ${a} m y baja ${S} % durante ${d} m. ¿A qué cota llega, en metros?`, r, tol: 0, abs: 0.05, un: 'm', e: `${a} − ${D(S / 100, 2)} × ${d} = ${N(r)} m.` };
    },
    escena: { cam: { az: 0.55, pol: 0.95, dist: 10.3, y: 0.2, ancho: 6.8 },
      crear(T, g) { const o = T.lote(g); o.r = T.relieve({ n, w: 5.8 }); g.add(o.r); return o; },
      actualizar(o, r, p) { const T = TOPO.tres, X = (x) => (x / L - 0.5) * 5.8, Zz = (y) => (0.5 - y / L) * 5.8; o.r.poner(Z[p.t], { alto: 1.7, eq: p.eq }); const q = (x, y, h) => [X(x), o.r.Y(h) + 0.05, Zz(y)], en = (s) => { const t = s / r.d; return [p.xa + (p.xb - p.xa) * t, p.ya + (p.yb - p.ya) * t]; }; o.empieza(); o.cinta('ab', r.pf.filter((_, i) => i % 3 === 0).map(([s, h]) => q(...en(s), h)), T.C.nar, 0.035); [['A', p.xa, p.ya, r.a], ['B', p.xb, p.yb, r.b]].forEach(([k, x, y, h]) => { const a = q(x, y, h); o.barra(k, a, [a[0], a[1] + 0.5, a[2]], T.C.bla, 0.025); o.letra(k + 't', [a[0], a[1] + 0.68, a[2]], `${k}  ${D(h, 1)} m`, { alto: 0.29 }); }); o.norte(3.35, -2.1); o.termina(); } },
    casos: [{ que: 'Collado: cota en el centro (m)', calc: () => cota('collado', 100, 100), ref: 63, tol: 1e-9, fuente: 'A mano: 60 + 6 × 0,5' }, { que: 'Collado: pendiente media de (0; 100) a (100; 100), en %', calc: () => TOPO.MODULOS.find((m) => m.id === 'curvas').calcular({ t: 'collado', eq: 5, xa: 0, ya: 100, xb: 100, yb: 100 }).S, ref: -20.75, tol: 1e-9, fuente: 'A mano: de 83,75 m a 63 m' }],
  });
})();
