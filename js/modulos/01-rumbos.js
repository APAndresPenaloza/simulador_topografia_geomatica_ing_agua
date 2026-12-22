/* U1. Azimut, rumbo y proyecciones. */
(function () {
  const { motor: M } = TOPO, { N, D, gms, frac } = M;
  TOPO.modulo({
    id: 'rumbos', grupo: 's1', unidad: 'U1', orden: 1, corto: 'Azimut y rumbo', titulo: 'Azimut, rumbo y proyecciones',
    idea: 'Una dirección y una distancia bastan para ubicar un punto: el seno del azimut da cuánto avanzas al este y el coseno, cuánto al norte.',
    controles: [
      { id: 'az', et: 'Azimut de A a B', un: '°', min: 0, max: 360, paso: 0.5, ini: 125 },
      { id: 'd', et: 'Distancia horizontal', un: 'm', min: 10, max: 500, paso: 1, ini: 120 },
      { id: 'E0', et: 'Este de A', un: 'm', min: 500, max: 5000, paso: 1, ini: 1000 },
      { id: 'N0', et: 'Norte de A', un: 'm', min: 500, max: 5000, paso: 1, ini: 2000 },
      { id: 'dm', et: 'Declinación magnética', un: '°', min: -20, max: 20, paso: 0.5, ini: -8, ayuda: 'Negativa hacia el oeste. Es un ejemplo: consulta la del lugar y la fecha.' },
    ],
    escenarios: [['Noreste', { az: 40 }], ['Sureste', { az: 125 }], ['Suroeste', { az: 215 }], ['Noroeste', { az: 310 }], ['Este franco', { az: 90 }]],
    calcular(p) { const [dE, dN] = M.proy(p.az, p.d); return { dE, dN, rb: M.rumbo(p.az), ca: M.contra(p.az), E: p.E0 + dE, N: p.N0 + dN, br: M.norm(p.az - p.dm) }; },
    resultados: (r, p) => [['Rumbo', r.rb.t, '', { principal: 1 }], ['Este de B', r.E, 'm', { d: 3 }], ['Norte de B', r.N, 'm', { d: 3 }], ['Proyección ΔE', r.dE, 'm', { d: 3 }], ['Proyección ΔN', r.dN, 'm', { d: 3 }], ['Contraazimut (de B a A)', gms(r.ca), ''], ['Lectura de la brújula', gms(r.br), '', { nota: 'azimut magnético' }]],
    viendo: (r, p) => `De A a B se avanza ${N(Math.abs(r.dE))} m al ${r.dE >= 0 ? 'este' : 'oeste'} y ${N(Math.abs(r.dN))} m al ${r.dN >= 0 ? 'norte' : 'sur'}. El azimut se mide desde el norte girando como el reloj.`,
    ojo: 'En topografía ΔE lleva seno y ΔN lleva coseno, porque el azimut se mide desde el norte y no desde el eje x. Y el rumbo nunca pasa de 90°: necesita las letras para saber el cuadrante.',
    modelo: (r, p) => [
      { t: 'Del azimut al rumbo', f: 'NE: <i>Az</i>; SE: 180° − <i>Az</i>; SW: <i>Az</i> − 180°; NW: 360° − <i>Az</i>', s: `<i>Az</i> = ${gms(p.az)}, entonces el rumbo es <b>${r.rb.t}</b>` },
      { t: 'Proyecciones', f: 'Δ<i>E</i> = <i>d</i>·sen <i>Az</i>; Δ<i>N</i> = <i>d</i>·cos <i>Az</i>', s: `Δ<i>E</i> = ${D(p.d, 0)} × ${D(Math.sin(p.az * M.R), 5)} = <b>${D(r.dE, 3)} m</b>; Δ<i>N</i> = ${D(p.d, 0)} × ${D(Math.cos(p.az * M.R), 5)} = <b>${D(r.dN, 3)} m</b>` },
      { t: 'Coordenadas de B', f: '<i>E</i>_B = <i>E</i>_A + Δ<i>E</i>; <i>N</i>_B = <i>N</i>_A + Δ<i>N</i>'.replace(/_([AB])/g, '<sub>$1</sub>'), s: `(${D(r.E, 3)}; ${D(r.N, 3)})` },
      { t: 'Brújula', f: '<i>Az</i> magnético = <i>Az</i> geográfico − declinación', s: `${D(p.az, 1)}° − (${D(p.dm, 1)}°) = <b>${gms(r.br)}</b>` }],
    grafica: (r, p) => ({ titulo: 'Al girar, la distancia se reparte entre el este y el norte', ejeX: { et: 'Azimut', un: '°', min: 0, max: 360, paso: 90 }, ejeY: { et: 'Proyección', un: 'm', min: -p.d * 1.1, max: p.d * 1.1 }, series: [{ nombre: 'ΔE = d·sen Az', color: 3, puntos: M.muestra((a) => M.proy(a, p.d)[0], 0, 360, 120) }, { nombre: 'ΔN = d·cos Az', color: 1, puntos: M.muestra((a) => M.proy(a, p.d)[1], 0, 360, 120) }], puntos: [{ x: p.az, y: r.dE, et: 'ΔE' }, { x: p.az, y: r.dN, et: 'ΔN' }] }),
    reto(z) {
      const t = z.ent(1, 5), a = z.ent(5, 85), d = z.ent(5, 40) * 10;
      if (t === 1) { const [ns, eo] = z.de([['S', 'E'], ['S', 'W'], ['N', 'W']]), r = M.azDeRumbo(ns, a, eo); return { q: `El rumbo de una tubería es ${ns} ${a}° ${eo}. ¿Cuál es su azimut en grados?`, r, tol: 0, abs: 0.05, un: '°', e: `${ns === 'N' ? `360° − ${a}°` : eo === 'E' ? `180° − ${a}°` : `180° + ${a}°`} = ${r}°.` }; }
      if (t === 2) { const x = z.ent(0, 359), r = M.contra(x); return { q: `El azimut de P a Q es ${x}°. ¿Cuál es el azimut de Q a P, en grados?`, r, tol: 0, abs: 0.05, un: '°', e: `Se suma 180° si es menor que 180° y se resta si es mayor: ${r}°.` }; }
      if (t === 3) { const x = z.ent(10, 350), r = M.proy(x, d)[0]; return { q: `Un lado mide ${d} m con azimut ${x}°. ¿Cuánto vale ΔE en metros (con signo)?`, r, abs: 0.05, tol: 0.005, un: 'm', e: `ΔE = ${d}·sen ${x}° = ${D(r, 2)} m.` }; }
      if (t === 4) { const x = z.ent(10, 350), n = z.ent(10, 40) * 100, r = n + M.proy(x, d)[1]; return { q: `A tiene norte ${n} m. B está a ${d} m con azimut ${x}°. ¿Cuál es el norte de B en metros?`, r, tol: 0, abs: 0.1, un: 'm', e: `N = ${n} + ${d}·cos ${x}° = ${D(r, 2)} m.` }; }
      const e = z.ent(2, 20) * 10, n = -z.ent(2, 20) * 10, r = M.azimut([0, 0], [e, n]); return { q: `Entre dos pozos ΔE = ${e} m y ΔN = −${-n} m. ¿Cuál es el azimut del primero al segundo, en grados decimales?`, r, tol: 0, abs: 0.1, un: '°', e: `Está al sureste: 180° − arctan(${e} ÷ ${-n}) = ${D(r, 2)}°.` };
    },
    escena: { cam: { az: 0, pol: 0.72, dist: 9.9, y: -0.1, ancho: 6.6 },
      crear(T, g) {
        const o = T.lote(g), b = T.cilindro(3.1, 3.2, 0.12, '#1F5A52', { rug: 0.8 }); b.position.y = -0.09; g.add(b); const a = T.aro(3.05, 0.03, T.C.bla); a.rotation.x = Math.PI / 2; g.add(a);
        for (let i = 0; i < 72; i++) { const s = Math.sin(i * 5 * M.R), c = Math.cos(i * 5 * M.R), k = i % 18 === 0 ? 0.42 : i % 2 ? 0.12 : 0.22; g.add(T.barra([3 * s, 0, -3 * c], [(3 - k) * s, 0, -(3 - k) * c], i % 18 ? 0.01 : 0.025, T.C.bla)); }
        [['N 0°', 0, -2.3], ['E 90°', 2.2, 0], ['S 180°', 0, 2.35], ['W 270°', -2.2, 0]].forEach(([t, x, z]) => { const e = T.etiqueta(t, { alto: 0.3, color: '#BFE0D8' }); e.position.set(x, 0.12, z); g.add(e); });
        const e = T.equipo('estacion', 0.62); g.add(e); o.e = e; return o;
      },
      actualizar(o, r, p) {
        const T = TOPO.tres, L = 1.1 + 1.5 * Math.sqrt(p.d / 500), [x, n] = M.proy(p.az, L), B = [x, 0.08, -n]; o.empieza(); o.e.cabeza.rotation.y = (90 - p.az) * M.R;
        o.flecha('ab', [0, 0.08, 0], B, T.C.nar, 0.045); o.guiones('de', [0, 0.05, -n], [x, 0.05, -n], T.C.ama, 0.022); o.guiones('dn', [0, 0.05, 0], [0, 0.05, -n], T.C.agua, 0.022);
        const m = Math.max(2, Math.ceil(p.az / 6)), arco = M.muestra((a) => a, 0, p.az, m).map(([a]) => [0.75 * Math.sin(a * M.R), 0.06, -0.75 * Math.cos(a * M.R)]); if (p.az > 0.4) o.cinta('arco', arco, T.C.bla, 0.02);
        const h = (p.az / 2) * M.R; o.letra('az', [1.15 * Math.sin(h), 0.3, -1.15 * Math.cos(h)], `${D(p.az, 1)}°`, { alto: 0.28 }); o.bola('B', B, 0.09, T.C.nar); o.letra('Bt', [B[0], 0.5, B[2]], 'B', { alto: 0.36 }); o.termina();
      } },
    casos: [{ que: 'Azimut del rumbo S 35° E', calc: () => M.azDeRumbo('S', 35, 'E'), ref: 145, tol: 1e-9, fuente: 'A mano: 180 − 35' }, { que: 'ΔE de 100 m con azimut 30°', calc: () => M.proy(30, 100)[0], ref: 50, tol: 1e-9, fuente: 'A mano: sen 30° = 0,5' }, { que: 'Azimut hacia (−1, −1)', calc: () => M.azimut([0, 0], [-1, -1]), ref: 225, tol: 1e-9, fuente: 'A mano' }],
  });
})();
