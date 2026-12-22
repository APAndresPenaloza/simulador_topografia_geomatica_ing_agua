/* U2. Levantamiento por radiación y área por coordenadas. */
(function () {
  const { motor: M } = TOPO, { N, D, frac } = M, AZ = [20, 75, 140, 195, 260, 320];
  TOPO.modulo({
    id: 'area', grupo: 's1', unidad: 'U2', orden: 4, corto: 'Radiación y área', titulo: 'Radiación y área por coordenadas',
    idea: 'Desde una sola estación se miden ángulo y distancia a cada esquina. Con esas coordenadas, multiplicar en cruz da el área sin dibujar nada.',
    controles: [...AZ.map((a, i) => ({ id: 'd' + (i + 1), et: `Distancia al punto ${i + 1} (azimut ${a}°)`, un: 'm', min: 5, max: 120, paso: 0.5, ini: [62, 80, 55, 70, 90, 48][i] })), { id: 'P', et: 'Lluvia sobre el lote', un: 'mm', min: 0, max: 200, paso: 1, ini: 40 }],
    escenarios: [['Lote irregular', { d1: 62, d2: 80, d3: 55, d4: 70, d5: 90, d6: 48 }], ['Casi redondo', { d1: 60, d2: 60, d3: 60, d4: 60, d5: 60, d6: 60 }], ['Alargado', { d1: 25, d2: 115, d3: 30, d4: 25, d5: 118, d6: 30 }]],
    calcular(p) { const d = AZ.map((_, i) => p['d' + (i + 1)]), pts = d.map((x, i) => { const [e, n] = M.proy(AZ[i], x); return [1000 + e, 1000 + n]; }), A = M.area(pts), tri = d.map((x, i) => 0.5 * x * d[(i + 1) % 6] * Math.sin(M.norm(AZ[(i + 1) % 6] - AZ[i]) * M.R)), s1 = pts.reduce((s, a, i) => s + a[0] * pts[(i + 1) % 6][1], 0), s2 = pts.reduce((s, a, i) => s + a[1] * pts[(i + 1) % 6][0], 0); return { d, pts, A, tri, per: M.perimetro(pts), s1, s2, V: (A * p.P) / 1000 }; },
    panel: { al: () => null, html: (r) => `<h2>Coordenadas</h2><div class="tabla"><table><thead><tr><th>Punto</th><th>Este (m)</th><th>Norte (m)</th></tr></thead><tbody>${r.pts.map((q, i) => `<tr><td>${i + 1}</td><td>${D(q[0], 3)}</td><td>${D(q[1], 3)}</td></tr>`).join('')}</tbody></table></div>` },
    resultados: (r) => [['Área', r.A, 'm²', { principal: 1, d: 1 }], ['Área', r.A / 1e4, 'ha', { principal: 1, cifras: 4 }], ['Perímetro', r.per, 'm', { d: 2 }], ['Agua que cae con esa lluvia', r.V, 'm³', { d: 1 }]],
    viendo: (r, p) => `La estación está en (1.000; 1.000). ${p.P ? `Una lluvia de ${p.P} mm deja ${N(r.V)} m³ de agua sobre el lote: 1 mm es 1 litro por cada metro cuadrado.` : 'Los seis triángulos suman la misma área que la cuenta por coordenadas.'}`,
    ojo: 'Los puntos deben ir en orden alrededor del lote y el primero se repite al final. Si se saltan o se cruzan, la cuenta da un número, pero no es el área.',
    modelo: (r) => [
      { t: 'Coordenadas de cada esquina', f: '<i>E</i> = <i>E</i>₀ + <i>d</i>·sen <i>Az</i>; <i>N</i> = <i>N</i>₀ + <i>d</i>·cos <i>Az</i>', s: `Punto 1: ${D(r.pts[0][0], 3)} E; ${D(r.pts[0][1], 3)} N` },
      { t: 'Área por coordenadas', f: `<i>A</i> = ${frac('|Σ <i>E</i>ᵢ·<i>N</i>ᵢ₊₁ − Σ <i>N</i>ᵢ·<i>E</i>ᵢ₊₁|', '2')}`.replace(/ᵢ₊₁/g, '<sub>i+1</sub>').replace(/ᵢ/g, '<sub>i</sub>'), s: `|${D(r.s1, 1)} − ${D(r.s2, 1)}| ÷ 2 = <b>${D(r.A, 1)} m²</b>` },
      { t: 'Comprobación con triángulos', f: `<i>A</i> = Σ ${frac('<i>d</i>₁·<i>d</i>₂·sen θ', '2')}`, s: `${r.tri.map((x) => D(x, 1)).join(' + ')} = ${D(r.tri.reduce((a, b) => a + b, 0), 1)} m²` }],
    grafica: (r) => ({ tipo: 'barras', titulo: 'Cuánto aporta cada triángulo', cats: r.d.map((_, i) => `${i + 1}–${((i + 1) % 6) + 1}`), ejeY: { et: 'Área', un: 'm²' }, series: [{ nombre: 'Triángulo', color: 5, valores: r.tri }] }),
    reto(z) {
      const t = z.ent(1, 4);
      if (t === 1) { const a = z.ent(4, 20) * 5, b = z.ent(4, 20) * 5, c = z.ent(1, 10) * 5, r = M.area([[0, 0], [a, 0], [c, b]]); return { q: `Un lote triangular tiene esquinas (0; 0), (${a}; 0) y (${c}; ${b}) en metros. ¿Cuál es su área en m²?`, r, un: 'm²', e: `Por coordenadas: |${a}·${b}| ÷ 2 = ${D(r, 1)} m².` }; }
      if (t === 2) { const a = z.ent(3, 10) * 10, b = z.ent(3, 10) * 10, g = z.de([30, 45, 60, 90, 120]), r = 0.5 * a * b * Math.sin(g * M.R); return { q: `Desde una estación se miden ${a} m y ${b} m a dos esquinas, con ${g}° entre las visuales. ¿Qué área tiene el triángulo, en m²?`, r, un: 'm²', e: `${a} × ${b} × sen ${g}° ÷ 2 = ${N(r, 5)} m².` }; }
      if (t === 3) { const a = z.ent(2, 9) * 10, b = z.ent(2, 9) * 10, x = z.ent(1, 4) * 5, r = M.area([[0, 0], [a, x], [a, b + x], [0, b]]); return { q: `Halla el área en m² del lote con esquinas (0; 0), (${a}; ${x}), (${a}; ${b + x}) y (0; ${b}).`, r, un: 'm²', e: `Es un paralelogramo de lado vertical ${b} m y ancho ${a} m. La cuenta por coordenadas da ${r} m².` }; }
      const A = z.ent(5, 60) * 100, l = z.ent(5, 90); return { q: `¿Cuántos m³ de agua caen sobre un lote de ${D(A, 0)} m² con una lluvia de ${l} mm?`, r: (A * l) / 1000, un: 'm³', e: `${D(A, 0)} × ${D(l / 1000, 3)} = ${N((A * l) / 1000, 5)} m³.` };
    },
    escena: { cam: { az: 0.3, pol: 0.85, dist: 10.4, y: 0, ancho: 6.6 },
      crear(T, g) { const o = T.lote(g), b = T.caja(6.8, 0.25, 6.2, '#4F8560', { rug: 0.95 }); b.position.y = -0.14; g.add(b); o.e = T.equipo('estacion', 0.8); g.add(o.e); o.ll = T.enjambre({ n: 260, r: 0.022, color: '#BFE9FF', caja: [6, 3.4, 5.4], y0: 0, vel: 0, op: 0.85, emis: 0.5 }); g.add(o.ll.obj); return o; },
      actualizar(o, r, p) {
        const T = TOPO.tres, k = 2.75 / Math.max(75, ...r.d), q = r.pts.map((a) => [(a[0] - 1000) * k, -(a[1] - 1000) * k]); o.P = p.P; o.ll.meta(p.P * 1.3); o.ll.ya(); o.empieza(); o.placa('lote', q, 0.015, p.P ? '#5FA8C9' : '#A9C77A', { rug: 0.5 });
        q.forEach((a, i) => { const b = q[(i + 1) % 6]; o.barra('b' + i, [a[0], 0.04, a[1]], [b[0], 0.04, b[1]], T.C.ama, 0.03); o.barra('r' + i, [0, 0.72, 0], [a[0], 0.3, a[1]], T.C.nar, 0.011, 0.7); o.barra('j' + i, [a[0], 0, a[1]], [a[0], 0.3, a[1]], T.C.bla, 0.025); o.letra('n' + i, [a[0] * 1.08, 0.56, a[1] * 1.08], `${i + 1}`, { alto: 0.28 }); }); o.letra('A', [0, 1.35, 0], `${D(r.A, 0)} m²`, { alto: 0.38 }); o.norte(3, -2.3); o.termina();
      },
      animar(o, t, dt) { o.e.cabeza.rotation.y = -t * 0.35; if (o.P) o.ll.mover(dt, (P, U, a, d) => { P[a + 1] -= 4.2 * d; if (P[a + 1] < 0.06) { P[a + 1] = 3.3; P[a] = (Math.random() - 0.5) * 5.8; P[a + 2] = (Math.random() - 0.5) * 5.2; } }); } },
    casos: [{ que: 'Área del lote irregular (m²)', calc: () => M.area(AZ.map((a, i) => M.proy(a, [62, 80, 55, 70, 90, 48][i]))), ref: 11616.372089, tol: 1e-6, fuente: 'Shapely' }, { que: 'Triángulo 3-4-5: área', calc: () => M.area([[0, 0], [3, 0], [0, 4]]), ref: 6, tol: 1e-12, fuente: 'A mano' }],
  });
})();
