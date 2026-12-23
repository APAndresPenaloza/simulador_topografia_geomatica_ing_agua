/* U1. Escala, medidas sobre el plano y límite de percepción. */
(function () {
  const { motor: M } = TOPO, { N, D, frac } = M, ESC = [500, 1000, 2000, 5000, 10000, 25000, 50000], e0 = (x) => D(x, 0);
  TOPO.modulo({
    id: 'escala', grupo: 's1', unidad: 'U1', orden: 1, corto: 'Escala del plano', titulo: 'Escala y medidas sobre el plano',
    idea: 'Una escala 1:2.000 dice que cada centímetro del plano son 2.000 cm del terreno. Las áreas crecen con el cuadrado de ese número.',
    controles: [
      { id: 'E', et: 'Escala', tipo: 'lista', ini: 2000, ops: ESC.map((x) => [x, `1:${e0(x)}`]) },
      { id: 'cm', et: 'Distancia medida en el plano', un: 'cm', min: 0.5, max: 25, paso: 0.1, ini: 12 },
      { id: 'a', et: 'Área medida en el plano', un: 'cm²', min: 0.5, max: 200, paso: 0.5, ini: 30 },
      { id: 'w', et: 'Ancho real de un canal', un: 'm', min: 0.1, max: 50, log: 1, ini: 1.2, ayuda: '¿Se puede dibujar con su ancho verdadero?' },
    ],
    escenarios: [['Planta de tratamiento', { E: 500, cm: 14, a: 60, w: 0.6 }], ['Acueducto veredal', { E: 5000, cm: 18, a: 25, w: 1.2 }], ['Cuenca', { E: 25000, cm: 20, a: 160, w: 12 }]],
    calcular: (p) => ({ L: (p.cm * p.E) / 100, A: (p.a * p.E ** 2) / 1e4, ap: 0.0002 * p.E, mm: (p.w / p.E) * 1000 }),
    resultados: (r, p) => [['Distancia en el terreno', r.L, 'm', { principal: 1, cifras: 5 }], ['Área en el terreno', r.A / 1e4, 'ha', { principal: 1, cifras: 4 }], ['Área en el terreno', r.A, 'm²', { cifras: 5 }], ['Lo más pequeño que se distingue', r.ap, 'm', { nota: '0,2 mm del plano' }], ['Ancho del canal en el plano', r.mm, 'mm']],
    revision: (r) => [{ ok: r.mm >= 0.2, t: r.mm >= 0.2 ? 'El canal se puede dibujar a escala.' : 'El canal es más delgado que un trazo: hay que usar un símbolo o una escala más grande.', f: 'Valor usual: el ojo distingue 0,2 mm.' }],
    viendo: (r, p) => `La línea naranja es la misma en el plano y en el terreno: ${N(p.cm)} cm de papel son ${N(r.L, 5)} m de campo.`,
    ojo: 'Para pasar un área del plano al terreno no se multiplica por la escala, sino por la escala al cuadrado. Y 1:500 es una escala más grande que 1:5.000: muestra más detalle.',
    modelo: (r, p) => [
      { t: 'Distancia', f: `<i>L</i> = ${frac('<i>l</i> (cm) × <i>E</i>', '100')}`, s: `${N(p.cm)} × ${e0(p.E)} ÷ 100 = <b>${N(r.L, 5)} m</b>` },
      { t: 'Área', f: `<i>A</i> = ${frac('<i>a</i> (cm²) × <i>E</i>²', '10.000')}`, s: `${N(p.a)} × ${e0(p.E)}² ÷ 10.000 = ${N(r.A, 5)} m² = <b>${N(r.A / 1e4)} ha</b>` },
      { t: 'Límite de percepción', f: 'mínimo = 0,2 mm × <i>E</i>', s: `0,0002 m × ${e0(p.E)} = <b>${N(r.ap)} m</b>` }],
    grafica: (r, p) => ({ titulo: 'A menor escala, más cosas dejan de caber en el plano', ejeX: { et: 'Denominador de la escala', min: 0, max: Math.max(10000, p.E * 1.3) }, ejeY: { et: 'Tamaño mínimo que se dibuja', un: 'm', min: 0, max: Math.max(2.4, r.ap * 1.5, Math.min(p.w * 1.2, r.ap * 4)) }, series: [{ nombre: 'Tamaño mínimo', color: 1, puntos: M.muestra((x) => 0.0002 * x, 0, Math.max(10000, p.E * 1.3), 20) }], refs: [{ y: p.w, et: 'ancho del canal', izq: 1 }], puntos: [{ x: p.E, y: r.ap, et: `${N(r.ap)} m` }] }),
    reto(z) {
      const t = z.ent(1, 5), E = z.de([500, 1000, 2000, 5000, 10000, 25000]), l = z.paso(2, 24, 0.5);
      if (t === 1) return { q: `En un plano 1:${e0(E)} un canal mide ${D(l, 1)} cm. ¿Cuántos metros mide en el terreno?`, r: (l * E) / 100, un: 'm', e: `${D(l, 1)} cm × ${e0(E)} ÷ 100 = ${N((l * E) / 100, 6)} m.` };
      if (t === 2) { const a = z.ent(2, 60), r = (a * E * E) / 1e8; return { q: `Un embalse ocupa ${a} cm² en un plano 1:${e0(E)}. ¿Cuál es su área real en hectáreas?`, r, un: 'ha', e: `${a} × ${e0(E)}² ÷ 10.000 = ${N(r * 1e4, 6)} m² = ${N(r)} ha.` }; }
      if (t === 3) { const L = z.ent(2, 30) * 50; return { q: `Una tubería de ${L} m se dibuja a 1:${e0(E)}. ¿Cuántos centímetros mide en el plano?`, r: (L * 100) / E, un: 'cm', e: `${L} m × 100 ÷ ${e0(E)} = ${N((L * 100) / E)} cm.` }; }
      if (t === 4) return { q: `Si el ojo distingue 0,2 mm, ¿cuál es el objeto más pequeño, en metros, que se puede dibujar a escala en un plano 1:${e0(E)}?`, r: 0.0002 * E, un: 'm', e: `0,0002 m × ${e0(E)} = ${N(0.0002 * E)} m.` };
      const L = z.ent(2, 9) * 100, c = z.de([4, 5, 8, 10, 20]); return { q: `Dos pozos separados ${L} m aparecen a ${c} cm en un plano. ¿Cuál es el denominador de la escala?`, r: (L * 100) / c, un: '', e: `${L * 100} cm ÷ ${c} cm = ${e0((L * 100) / c)}, es decir 1:${e0((L * 100) / c)}.` };
    },
    escena: { cam: { az: 0.55, pol: 1.08, dist: 10.8, y: 1.3, ancho: 6.6 },
      crear(T, g) {
        const o = T.lote(g), h = M.terreno([[[0.5, 1, 0], [0.42, 0.6, 5], [0.55, 0.25, 12], [0.5, 0, 18]], [[0.42, 0.6, 5], [0.15, 0.2, 18]]], 70, 0.08), n = 49, z = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => h(c / (n - 1), r / (n - 1))));
        const a = T.relieve({ n, w: 5.4, d: 3.9 }); a.poner(z, { alto: 0.75, eq: 4 }); g.add(a); const b = T.relieve({ n, w: 2.4, d: 1.72, base: 0.015 }); b.poner(z, { alto: 0.004, eq: 4 }); b.position.y = 3.1; g.add(b); const pa = T.caja(2.66, 0.02, 1.98, '#FBF8EE', { rug: 0.9 }); pa.position.y = 3.07; g.add(pa); o.a = a; o.h = h;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => g.add(T.barra([x * 1.2, 3.07, y * 0.86], [x * 2.7, 0.1, y * 1.95], 0.008, '#CFE5DF', { op: 0.6 }))); return o;
      },
      actualizar(o, r, p) {
        const T = TOPO.tres, k = Math.max(0.03, p.cm / 25) * 0.46; o.empieza(); const u = (t) => 0.5 + (2 * t - 1) * k, v = (t) => 0.52 + (2 * t - 1) * k * 0.35;
        o.cinta('t', M.muestra((t) => t, 0, 1, 26).map(([t]) => [(u(t) - 0.5) * 5.4, o.a.Y(o.h(u(t), v(t))) + 0.06, (v(t) - 0.5) * 3.9]), T.C.nar, 0.04); o.barra('p', [(u(0) - 0.5) * 2.4, 3.13, (v(0) - 0.5) * 1.72], [(u(1) - 0.5) * 2.4, 3.13, (v(1) - 0.5) * 1.72], T.C.nar, 0.03);
        o.letra('e', [0, 3.75, 0], `1:${e0(p.E)}   ${N(p.cm)} cm`, { alto: 0.34 }); o.letra('l', [0, 1.35, 0.3], `${N(r.L, 5)} m`, { alto: 0.36 }); o.termina();
      } },
    casos: [{ que: '8 cm a escala 1:2.500, en metros', calc: () => (8 * 2500) / 100, ref: 200, tol: 0, fuente: 'A mano' }, { que: '4 cm² a escala 1:10.000, en hectáreas', calc: () => TOPO.MODULOS.find((m) => m.id === 'escala').calcular({ E: 10000, cm: 1, a: 4, w: 1 }).A / 1e4, ref: 4, tol: 1e-9, fuente: 'A mano: 1 cm² son 100 m × 100 m' }],
  });
})();
