/* U3. Nivelación geométrica compuesta entre dos puntos de cota conocida. */
(function () {
  const { motor: M } = TOPO, { N, D, S } = M, PT = ['BM₁', 'C₁', 'C₂', 'BM₂'], mir = (id, et, ini) => ({ id, et, un: 'm', min: 0, max: 4, paso: 0.001, ini });
  TOPO.modulo({
    id: 'nivelacion', grupo: 's2', unidad: 'U3', orden: 5, corto: 'Nivelación geométrica', titulo: 'Nivelación geométrica compuesta',
    idea: 'El nivel traza una horizontal. Lo que se lee en la mira de atrás se suma para subir hasta esa línea y lo de adelante se resta para bajar al punto nuevo.',
    controles: [
      { id: 'c0', et: 'Cota de BM₁', un: 'm', min: 0, max: 200, paso: 0.001, ini: 25 }, mir('m1', 'Vista atrás V+ en BM₁', 2.845), mir('v1', 'Vista adelante V− en C₁', 0.932), mir('m2', 'V+ en C₁', 2.51), mir('v2', 'V− en C₂', 1.204), mir('m3', 'V+ en C₂', 1.118), mir('v3', 'V− en BM₂', 2.365),
      { id: 'cf', et: 'Cota conocida de BM₂', un: 'm', min: 0, max: 210, paso: 0.001, ini: 26.976 }, { id: 'K', et: 'Longitud nivelada', un: 'km', min: 0.05, max: 5, paso: 0.05, ini: 0.3 },
      { id: 'C', et: 'Tolerancia', tipo: 'lista', ini: 12, ops: [[4, '4 mm·√K'], [8, '8 mm·√K'], [12, '12 mm·√K'], [24, '24 mm·√K']] },
    ],
    escenarios: [['Línea para una tubería', {}], ['Mira mal leída', { m2: 2.61 }], ['Terreno plano', { m1: 1.502, v1: 1.47, m2: 1.388, v2: 1.401, m3: 1.62, v3: 1.544, cf: 25.092 }]].map(([n, v]) => [n, { c0: 25, m1: 2.845, v1: 0.932, m2: 2.51, v2: 1.204, m3: 1.118, v3: 2.365, cf: 26.976, K: 0.3, C: 12, ...v }]),
    calcular(p) { const L = [[p.m1, p.v1], [p.m2, p.v2], [p.m3, p.v3]], q = M.nivelar(p.c0, L), e = q.cotas[3] - p.cf, tol = (p.C * Math.sqrt(p.K)) / 1000; return { ...q, L, e, tol, cor: q.cotas.map((c, i) => c - (e * i) / 3), sm: p.m1 + p.m2 + p.m3, sv: p.v1 + p.v2 + p.v3 }; },
    panel: { al: () => null, html: (r, p) => `<h2>Cartera de nivelación</h2><div class="tabla"><table><thead><tr><th>Punto</th><th>V+</th><th>Altura inst.</th><th>V−</th><th>Cota</th><th>Compensada</th></tr></thead><tbody>${PT.map((t, i) => `<tr><td>${TOPO.formato.rico(t)}</td><td>${i < 3 ? D(r.L[i][0], 3) : ''}</td><td>${i < 3 ? D(r.hi[i], 3) : ''}</td><td>${i ? D(r.L[i - 1][1], 3) : ''}</td><td>${D(r.cotas[i], 3)}</td><td>${D(r.cor[i], 3)}</td></tr>`).join('')}</tbody></table></div>` },
    resultados: (r) => [['Cota calculada de BM₂', r.cotas[3], 'm', { principal: 1, d: 3 }], ['Error de cierre', r.e * 1000, 'mm', { principal: 1, d: 0 }], ['Desnivel total', r.dif, 'm', { d: 3 }], ['Tolerancia', r.tol * 1000, 'mm', { d: 1, nota: 'más o menos' }], ['Corrección por armada', (-r.e / 3) * 1000, 'mm', { d: 1 }]],
    revision: (r) => [{ ok: Math.abs(r.e) <= r.tol + 1e-9, t: Math.abs(r.e) <= r.tol + 1e-9 ? 'El cierre se acepta y se puede compensar.' : 'El cierre no se acepta: hay que repetir la nivelación.', f: 'Valor usual C·√K, con K en km. El orden de precisión lo fija el proyecto.' }, { ok: Math.abs(r.sm - r.sv - r.dif) < 1e-9, t: 'ΣV+ − ΣV− da el mismo desnivel.', f: 'Comprueba la cuenta, no la medida.' }],
    viendo: (r) => `BM₂ queda ${D(Math.abs(r.dif), 3)} m ${r.dif >= 0 ? 'por encima' : 'por debajo'} de BM₁. Las líneas naranjas son las visuales horizontales; las alturas están exageradas frente a las distancias.`,
    ojo: 'Que ΣV+ − ΣV− coincida solo prueba que sumaste bien. El error de campo se ve al llegar a un punto de cota conocida o al devolverse. Y una lectura grande en la mira significa un punto más bajo.',
    modelo: (r, p) => [
      { t: 'Subir hasta la visual', f: 'altura del instrumento = cota + V+', s: `${D(p.c0, 3)} + ${D(p.m1, 3)} = <b>${D(r.hi[0], 3)} m</b>` }, { t: 'Bajar al punto siguiente', f: 'cota = altura del instrumento − V−', s: `C₁: ${D(r.hi[0], 3)} − ${D(p.v1, 3)} = <b>${D(r.cotas[1], 3)} m</b>` },
      { t: 'Comprobación', f: 'ΣV+ − ΣV− = cota final − cota inicial', s: `${D(r.sm, 3)} − ${D(r.sv, 3)} = ${D(r.dif, 3)} m` }, { t: 'Cierre', f: '<i>e</i> = cota calculada − cota conocida; se acepta si |<i>e</i>| ≤ <i>C</i>·√<i>K</i>', s: `${D(r.cotas[3], 3)} − ${D(p.cf, 3)} = <b>${D(r.e * 1000, 0)} mm</b>; límite ${p.C} × √${N(p.K)} = ${D(r.tol * 1000, 1)} mm` }],
    grafica(r) { const a = Math.min(...r.cotas, ...r.cor), b = Math.max(...r.hi); return { titulo: 'Las cotas y la altura del instrumento en cada armada', ejeX: { et: 'Punto', min: 0, max: 3, paso: 1 }, ejeY: { et: 'Cota', un: 'm', min: a - 0.5, max: b + 0.5 }, series: [{ nombre: 'Terreno', color: 5, puntos: r.cotas.map((c, i) => [i, c]) }, { nombre: 'Visual', color: 3, puntos: r.hi.flatMap((h, i) => [[i + 0.02, h], [i + 0.98, h], ...(i < 2 ? [[i + 0.99, null]] : [])]) }], puntos: r.cotas.map((c, i) => ({ x: i, y: c, fijo: 1, et: D(c, 3) })) }; },
    reto(z) {
      const t = z.ent(1, 5), c = z.paso(10, 90, 0.005), a = z.paso(0.4, 3.8, 0.005), b = z.paso(0.4, 3.8, 0.005);
      if (t === 1) return { q: `La cota de un BM es ${D(c, 3)} m y sobre él se lee V+ = ${D(a, 3)} m. En el punto siguiente se lee V− = ${D(b, 3)} m. ¿Cuál es su cota en metros?`, r: c + a - b, tol: 0, abs: 0.0021, un: 'm', e: `${D(c, 3)} + ${D(a, 3)} − ${D(b, 3)} = ${D(c + a - b, 3)} m.` };
      if (t === 2) return { q: `Cota ${D(c, 3)} m, vista atrás ${D(a, 3)} m. ¿Cuál es la altura del instrumento, en metros?`, r: c + a, tol: 0, abs: 0.0021, un: 'm', e: `${D(c, 3)} + ${D(a, 3)} = ${D(c + a, 3)} m.` };
      if (t === 3) { const k = z.de([0.25, 1, 2.25, 4]), C = z.de([4, 8, 12, 24]); return { q: `La tolerancia es ${C} mm·√K. ¿Cuántos milímetros se permiten en ${N(k)} km?`, r: C * Math.sqrt(k), un: 'mm', e: `${C} × √${N(k)} = ${N(C * Math.sqrt(k))} mm.` }; }
      if (t === 4) { const s = z.paso(6, 15, 0.005), q = z.paso(6, 15, 0.005); return { q: `En una nivelación ΣV+ = ${D(s, 3)} m y ΣV− = ${D(q, 3)} m. ¿Cuál es el desnivel, en metros y con signo?`, r: s - q, tol: 0, abs: 0.002, un: 'm', e: `${D(s, 3)} − ${D(q, 3)} = ${D(s - q, 3)} m.` }; }
      const h = c + a, f = z.paso(0.3, 3.5, 0.005); return { q: `La altura del instrumento es ${D(h, 3)} m y el fondo de la tubería debe quedar en ${D(h - f, 3)} m. ¿Qué lectura de mira, en metros, lo indica?`, r: f, tol: 0, abs: 0.0021, un: 'm', e: `${D(h, 3)} − ${D(h - f, 3)} = ${D(f, 3)} m.` };
    },
    escena: { cam: { az: 0.18, pol: 1.28, dist: 9.9, y: 1.6, ancho: 7.2 },
      crear(T, g) { const o = T.lote(g); o.n = [0, 1, 2].map(() => { const e = T.equipo('nivel', 1); g.add(e); return e; }); o.m = PT.map(() => { const m = T.mira(1, 8); g.add(m); return m; }); return o; },
      actualizar(o, r) {
        const T = TOPO.tres, a = Math.min(...r.cotas), e = 3.6 / Math.max(5, Math.max(...r.hi) - a, Math.max(...r.cotas) - a + 4), Y = (c) => (c - a) * e + 0.35, X = (i) => -3 + 2 * i, sup = []; o.empieza(); for (let i = 0; i <= 60; i++) { const t = Math.min(2.9999, i / 20), k = Math.floor(t), u = t - k, s = u * u * (3 - 2 * u); sup.push([-3.35 + (6.7 * i) / 60, Y(r.cotas[k] + (r.cotas[k + 1] - r.cotas[k]) * s)]); }
        const en = (x) => { const i = M.lim(Math.round(((x + 3.35) / 6.7) * 60), 0, 60); return sup[i][1]; }; o.bloque('t', sup, -0.25, -0.8, 0.8, '#6FA765');
        r.cotas.forEach((c, i) => { const y = en(X(i)), h = 4 * e; o.m[i].position.set(X(i), y, 0); o.m[i].scale.set(1, h, 1); o.letra('p' + i, [X(i), y - 0.34, 0.95], `${PT[i]}  ${D(c, 3)}`, { alto: 0.25 }); });
        r.hi.forEach((c, i) => { const x = X(i) + 1, y0 = en(x), y = Y(c), h = Math.max(0.35, y - y0); o.n[i].position.set(x, y0, 0); o.n[i].scale.set(Math.min(1.1, h + 0.3), h, Math.min(1.1, h + 0.3)); o.barra('v' + i, [X(i), y, 0.04], [X(i + 1), y, 0.04], T.C.nar, 0.014, 0.8); o.letra('a' + i, [X(i) + 0.38, y + 0.2, 0.1], D(r.L[i][0], 3), { alto: 0.21 }); o.letra('d' + i, [X(i + 1) - 0.38, y + 0.2, 0.1], D(r.L[i][1], 3), { alto: 0.21 }); }); o.termina();
      } },
    casos: [{ que: 'Cota de BM₂ en «Línea para una tubería» (m)', calc: () => M.nivelar(25, [[2.845, 0.932], [2.51, 1.204], [1.118, 2.365]]).cotas[3], ref: 26.972, tol: 1e-9, fuente: 'A mano: 25 + 6,473 − 4,501' }],
  });
})();
