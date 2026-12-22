/* U2. Poligonal cerrada alrededor de un humedal: cierre angular, cierre lineal y compensación por brújula (Bowditch). */
(function () {
  const { motor: M } = TOPO, { N, D, S, gms, frac } = M, V = ['A', 'B', 'C', 'D', 'E'];
  const BASE = [[0, 0], [-35, 95], [45, 160], [140, 110], [120, 5]]; // horario, en metros; terreno inventado
  const verdad = (k) => { const P = BASE.map((q) => [q[0] * k, q[1] * k]), n = 5, az = P.map((a, i) => M.azimut(a, P[(i + 1) % n])); return { P, d: P.map((a, i) => M.dist(a, P[(i + 1) % n])), az0: az[0], ang: P.map((a, i) => M.norm(180 + az[(i + 4) % n] - az[i])) }; };
  TOPO.modulo({
    id: 'poligonal', grupo: 's1', unidad: 'U2', orden: 3, corto: 'Poligonal cerrada', titulo: 'Poligonal cerrada y su compensación',
    idea: 'Si sales de un punto y vuelves a él, las sumas deben dar cero. Lo que falta es el error de cierre, y se reparte según el largo de cada lado.',
    controles: [
      { id: 'ea', et: 'Error al medir un ángulo', un: '″', min: -300, max: 300, paso: 5, ini: 40 }, { id: 'v', et: 'Ángulo con error', tipo: 'lista', ini: 2, ops: V.map((x, i) => [i, `Vértice ${x}`]) },
      { id: 'ed', et: 'Error al medir un lado', un: 'cm', min: -50, max: 50, paso: 1, ini: 6 }, { id: 'l', et: 'Lado con error', tipo: 'lista', ini: 1, ops: V.map((x, i) => [i, `Lado ${x}${V[(i + 1) % 5]}`]) },
      { id: 'k', et: 'Tamaño del levantamiento', un: '×', min: 0.5, max: 4, paso: 0.1, ini: 1 },
      { id: 'eq', et: 'Aproximación del equipo', tipo: 'lista', ini: 20, ops: [[5, '5″'], [10, '10″'], [20, '20″'], [60, '1′']] }, { id: 'pr', et: 'Precisión exigida', tipo: 'lista', ini: 3000, ops: [[1000, '1:1.000'], [3000, '1:3.000'], [5000, '1:5.000'], [10000, '1:10.000']] },
    ],
    escenarios: [['Buen levantamiento', { ea: 25, ed: 2, k: 1 }], ['Error en un lado', { ea: 0, ed: 40, k: 1 }], ['Error en un ángulo', { ea: 240, ed: 0, k: 1 }], ['Sin errores', { ea: 0, ed: 0, k: 1 }]],
    calcular(p) { const t = verdad(p.k), ang = t.ang.map((a, i) => a + (i === p.v ? p.ea / 3600 : 0)), dist = t.d.map((d, i) => d + (i === p.l ? p.ed / 100 : 0)), q = M.poligonal({ ang, dist, az0: t.az0, p0: [1000, 1000] }); return { ...q, ang, dist, verd: M.area(t.P), tol: p.eq * Math.sqrt(5) }; },
    panel: { al: () => null, html: (r) => `<h2>Cartera</h2><div class="tabla"><table><thead><tr><th>Lado</th><th>Azimut</th><th>Distancia</th><th>ΔE</th><th>ΔN</th></tr></thead><tbody>${r.az.map((a, i) => `<tr><td>${V[i]}${V[(i + 1) % 5]}</td><td>${gms(a)}</td><td>${D(r.dist[i], 3)}</td><td>${D(r.pr[i][0], 3)}</td><td>${D(r.pr[i][1], 3)}</td></tr>`).join('')}<tr><th>Suma</th><td></td><td>${D(r.L, 3)}</td><td>${D(r.eE, 3)}</td><td>${D(r.eN, 3)}</td></tr></tbody></table></div>` },
    resultados: (r) => [['Error de cierre lineal', r.e * 100, 'cm', { principal: 1, d: 1 }], ['Precisión', r.e > 1e-6 ? `1:${D(Math.floor(r.prec), 0)}` : 'cierre perfecto', '', { principal: 1 }], ['Error de cierre angular', r.eAng * 3600, '″', { d: 0 }], ['Corrección a cada ángulo', r.cAng * 3600, '″', { d: 1 }], ['Perímetro', r.L, 'm', { d: 3 }], ['Área compensada', r.area, 'm²', { d: 1 }], ...r.pts.map((q, i) => [`Coordenadas de ${V[i]}`, `${D(q[0], 3)} E; ${D(q[1], 3)} N`, ''])],
    revision: (r, p) => [{ ok: Math.abs(r.eAng * 3600) <= r.tol + 1e-6, t: `Cierre angular dentro de ${D(r.tol, 0)}″.`, f: 'Criterio usual: aproximación del equipo × √n.' }, { ok: r.prec >= p.pr, t: `Precisión de 1:${D(p.pr, 0)} o mejor.`, f: 'La exigida la fija el tipo de trabajo.' }],
    viendo: (r) => (r.e < 1e-6 ? 'La poligonal vuelve exactamente al punto A.' : `Al volver, la poligonal queda a ${D(r.e * 100, 1)} cm de A. En la escena ese hueco se dibuja mucho más grande para poder verlo.`),
    ojo: 'Primero se corrigen los ángulos y después se calculan las proyecciones. Una precisión de 1:10.000 es mejor que 1:1.000: el error es una parte más pequeña del recorrido. Si el cierre se pasa de lo permitido no se compensa: se vuelve a medir.',
    modelo: (r) => [
      { t: 'Cierre angular', f: 'Σ ángulos internos = (<i>n</i> − 2) × 180°', s: `${gms(r.suma)} − ${r.teor}° = ${D(r.eAng * 3600, 0)}″; a cada ángulo se le suma ${D(r.cAng * 3600, 1)}″` },
      { t: 'Azimut del lado siguiente', f: '<i>Az</i> siguiente = <i>Az</i> anterior + 180° − ángulo interno (recorrido horario)', s: `<i>Az</i> BC = ${gms(r.az[0])} + 180° − ${gms(r.angC[1])} = <b>${gms(r.az[1])}</b>` },
      { t: 'Cierre lineal', f: `<i>e</i> = √(ΣΔ<i>E</i>² + ΣΔ<i>N</i>²); precisión = 1 : ${frac('perímetro', '<i>e</i>')}`, s: `<i>e</i> = √((${D(r.eE, 4)})² + (${D(r.eN, 4)})²) = <b>${D(r.e, 4)} m</b>` },
      { t: 'Compensación por brújula', f: `corrección Δ<i>E</i> = −ΣΔ<i>E</i> × ${frac('lado', 'perímetro')}`, s: `En AB: −(${D(r.eE, 4)}) × ${D(r.dist[0], 2)} ÷ ${D(r.L, 2)} = <b>${D(r.cor[0][0], 4)} m</b>` }],
    grafica: (r) => ({ tipo: 'barras', titulo: 'Los lados largos reciben más corrección', cats: r.dist.map((d, i) => `${V[i]}${V[(i + 1) % 5]}`), ejeY: { et: 'Corrección, sin signo', un: 'cm', min: 0, max: Math.max(1, ...r.cor.flat().map((x) => Math.abs(x) * 118)) }, series: [{ nombre: 'En ΔE', color: 3, valores: r.cor.map((c) => Math.abs(c[0]) * 100) }, { nombre: 'En ΔN', color: 1, valores: r.cor.map((c) => Math.abs(c[1]) * 100) }] }),
    reto(z) {
      const t = z.ent(1, 5), n = z.ent(4, 9);
      if (t === 1) return { q: `¿Cuánto deben sumar, en grados, los ángulos internos de una poligonal cerrada de ${n} lados?`, r: (n - 2) * 180, tol: 0, abs: 0.01, un: '°', e: `(${n} − 2) × 180° = ${(n - 2) * 180}°.` };
      if (t === 2) { const e = z.ent(2, 9) * n; return { q: `Los ángulos internos de una poligonal de ${n} vértices suman ${e}″ de más. ¿Cuántos segundos se le suman a cada ángulo (con signo)?`, r: -e / n, tol: 0, abs: 0.05, un: '″', e: `Sobra, entonces se resta: −${e} ÷ ${n} = −${e / n}″.` }; }
      if (t === 3) { const x = z.ent(3, 30), y = z.ent(3, 30), r = Math.hypot(x, y); return { q: `En una poligonal, ΣΔE = ${x} cm y ΣΔN = −${y} cm. ¿Cuánto mide el error de cierre lineal, en cm?`, r, un: 'cm', e: `√(${x}² + ${y}²) = ${N(r)} cm.` }; }
      if (t === 4) { const L = z.ent(4, 30) * 100, e = z.de([4, 5, 8, 10, 20, 25]), r = (L * 100) / e; return { q: `Una poligonal de ${L} m de perímetro cierra con ${e} cm de error. La precisión es 1 : P. ¿Cuánto vale P?`, r, un: '', e: `${L} m ÷ ${D(e / 100, 2)} m = ${D(r, 0)}.` }; }
      const L = z.ent(4, 12) * 100, d = z.ent(5, 20) * 10, e = z.ent(4, 30), r = (-e * d) / L; return { q: `ΣΔN = +${e} cm en una poligonal de ${L} m. Por el método de la brújula, ¿qué corrección en ΔN, en cm y con signo, recibe un lado de ${d} m?`, r, tol: 0.02, abs: 0.01, un: 'cm', e: `−${e} × ${d} ÷ ${L} = ${D(r, 2)} cm.` };
    },
    escena: { cam: { az: 0.35, pol: 0.82, dist: 10.4, y: -0.15, ancho: 6.8 },
      crear(T, g) { const o = T.lote(g), b = T.caja(6.6, 0.3, 5.6, '#5E9A5F', { rug: 0.95 }); b.position.y = -0.17; g.add(b); const t = T.caja(6.6, 0.25, 5.6, '#6B4A30', { rug: 1 }); t.position.y = -0.44; g.add(t); const w = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * Math.PI, q = 1 + 0.13 * Math.sin(3 * a) + 0.07 * Math.cos(5 * a); w.push([0.1 + 1.25 * q * Math.cos(a), -0.05 + 0.95 * q * Math.sin(a)]); } o.w = w; for (let i = 0; i < 16; i++) { const a = i * 2.4, q = w[Math.floor(i * 2.5)], m = T.barra([q[0] * 1.06, 0, q[1] * 1.08], [q[0] * 1.06 + 0.04 * Math.cos(a), 0.3, q[1] * 1.08], 0.012, '#B8D77A'); g.add(m); } return o; },
      actualizar(o, r, p) {
        const T = TOPO.tres, k = 0.0268, X = (q) => [(q[0] - 52) * k, -(q[1] - 80) * k], b = BASE.map(X), ex = r.e > 1e-9 ? Math.min(1.1, 0.25 + (r.e / r.L) * 700) / r.e : 0; o.empieza(); o.placa('agua', o.w, 0.012, '#45B7E8', { rug: 0.15 });
        let ac = 0; const cr = [b[0]]; for (let i = 0; i < 5; i++) { ac += r.dist[i] / r.L; const q = b[(i + 1) % 5]; cr.push([q[0] + r.eE * ex * ac, q[1] - r.eN * ex * ac]); }
        for (let i = 0; i < 5; i++) { const q = b[(i + 1) % 5]; o.barra('c' + i, [b[i][0], 0.1, b[i][1]], [q[0], 0.1, q[1]], T.C.ama, 0.03); if (r.e > 1e-6) o.guiones('m' + i, [cr[i][0], 0.16, cr[i][1]], [cr[i + 1][0], 0.16, cr[i + 1][1]], T.C.nar, 0.02, 14); o.barra('e' + i, [b[i][0], 0, b[i][1]], [b[i][0], 0.42, b[i][1]], T.C.bla, 0.03); o.letra('t' + i, [b[i][0], 0.68, b[i][1]], V[i], { alto: 0.32 }); }
        if (r.e > 1e-6) { o.flecha('gap', [cr[5][0], 0.2, cr[5][1]], [b[0][0], 0.2, b[0][1]], T.C.roj, 0.035); o.letra('gt', [cr[5][0] - 0.1, 0.36, cr[5][1] + 0.5], `cierre: ${D(r.e * 100, 1)} cm`, { alto: 0.27 }); } o.norte(2.8, -1.9); o.termina();
      } },
    casos: [{ que: 'Cuadrado de 100 m sin error: cierre lineal (m)', calc: () => M.poligonal({ ang: [90, 90, 90, 90], dist: [100, 100, 100, 100], az0: 0 }).e, ref: 0, tol: 1e-9, fuente: 'A mano' }, { que: 'Cuadrado con un lado de 100,20 m: precisión 1 : P', calc: () => M.poligonal({ ang: [90, 90, 90, 90], dist: [100.2, 100, 100, 100], az0: 0 }).prec, ref: 2001, tol: 1e-6, fuente: 'A mano: 400,20 ÷ 0,20' }, { que: 'Área de la poligonal sin errores (m²)', calc: () => TOPO.MODULOS.find((m) => m.id === 'poligonal').calcular({ ea: 0, v: 0, ed: 0, l: 0, k: 1, eq: 20, pr: 1000 }).area, ref: 19912.500000, tol: 1e-6, fuente: 'Shapely' }],
  });
})();
