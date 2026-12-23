/* U4. Nivelación trigonométrica con estación total. */
(function () {
  const { motor: M } = TOPO, { N, D, gms, frac } = M;
  TOPO.modulo({
    id: 'trigonometrica', grupo: 's2', unidad: 'U4', orden: 7, corto: 'Estación total', titulo: 'Estación total: distancia y desnivel',
    idea: 'La estación mide una distancia inclinada y un ángulo. El coseno da la distancia horizontal, que va al plano, y el seno da la subida.',
    controles: [
      { id: 'DI', et: 'Distancia inclinada', un: 'm', min: 10, max: 3000, log: 1, ini: 150 }, { id: 'a', et: 'Ángulo de elevación', un: '°', min: -35, max: 35, paso: 0.1, ini: 12, ayuda: 'Desde la horizontal. Es 90° menos el ángulo cenital.' },
      { id: 'hi', et: 'Altura del instrumento', un: 'm', min: 1, max: 2, paso: 0.01, ini: 1.55 }, { id: 'hp', et: 'Altura del prisma', un: 'm', min: 0.5, max: 4, paso: 0.01, ini: 1.8 }, { id: 'c', et: 'Cota de la estación', un: 'm', min: 0, max: 500, paso: 0.1, ini: 40 }, { id: 'cr', et: 'Corregir curvatura y refracción', tipo: 'si', ini: true },
    ],
    escenarios: [['Tanque elevado en una loma', { DI: 150, a: 12 }], ['Bocatoma aguas abajo', { DI: 320, a: -8.5, c: 120 }], ['Visual larga', { DI: 2500, a: 2 }], ['Casi horizontal', { DI: 90, a: 0.3 }]],
    calcular(p) { const DH = p.DI * Math.cos(p.a * M.R), dv = p.DI * Math.sin(p.a * M.R), cyr = M.cyr(DH), des = dv + p.hi - p.hp + (p.cr ? cyr : 0); return { DH, dv, cyr, des, cota: p.c + des, pen: (100 * des) / DH, cen: 90 - p.a }; },
    resultados: (r, p) => [['Distancia horizontal', r.DH, 'm', { principal: 1, d: 3 }], ['Desnivel del terreno', r.des, 'm', { principal: 1, d: 3 }], ['Cota del punto', r.cota, 'm', { d: 3 }], ['Pendiente del terreno', r.pen, '%', { d: 2 }], ['Ángulo cenital', gms(r.cen), ''], ['Curvatura y refracción', r.cyr * 1000, 'mm', { d: 1, nota: p.cr ? 'ya sumada' : 'sin sumar' }]],
    revision: (r, p) => [{ ok: p.cr || r.cyr < 0.005, t: p.cr ? 'La curvatura de la Tierra está corregida.' : r.cyr < 0.005 ? 'A esta distancia la curvatura no alcanza a 5 mm.' : `Falta corregir ${N(r.cyr * 1000)} mm por curvatura y refracción.`, f: 'Con coeficiente de refracción 0,14, un valor medio: cambia con el clima.' }],
    viendo: (r, p) => `El prisma está ${N(Math.abs(r.dv))} m ${r.dv >= 0 ? 'por encima' : 'por debajo'} del instrumento. Para llegar al suelo se suma la altura del instrumento y se resta la del prisma.`,
    ojo: 'En el plano va la distancia horizontal, no la inclinada. Y muchas estaciones muestran el ángulo cenital, que se mide desde arriba: con ese, la horizontal lleva seno y la subida coseno.',
    modelo: (r, p) => [
      { t: 'Distancia horizontal', f: '<i>DH</i> = <i>DI</i>·cos α', s: `${N(p.DI, 5)} × cos ${D(p.a, 1)}° = <b>${D(r.DH, 3)} m</b>` }, { t: 'Diferencia de altura al prisma', f: '<i>V</i> = <i>DI</i>·sen α', s: `${N(p.DI, 5)} × sen ${D(p.a, 1)}° = ${D(r.dv, 3)} m` },
      ...(p.cr ? [{ t: 'Curvatura y refracción', f: `<i>C</i> = ${frac('(1 − 0,14)·<i>DH</i>²', '2<i>R</i>')}`, s: `0,86 × ${N(r.DH)}² ÷ (2 × 6.371.000) = ${D(r.cyr, 4)} m` }] : []),
      { t: 'Desnivel entre los puntos del suelo', f: `Δ<i>h</i> = <i>V</i> + <i>h</i> instrumento − <i>h</i> prisma${p.cr ? ' + <i>C</i>' : ''}`, s: `${D(r.dv, 3)} + ${D(p.hi, 2)} − ${D(p.hp, 2)}${p.cr ? ` + ${D(r.cyr, 4)}` : ''} = <b>${D(r.des, 3)} m</b>` }],
    grafica: (r) => { const m = Math.max(600, r.DH * 1.25); return { titulo: 'El efecto de la curvatura crece con el cuadrado de la distancia', ejeX: { et: 'Distancia horizontal', un: 'm', min: 0, max: m }, ejeY: { et: 'Corrección', un: 'mm', min: 0, max: M.cyr(m) * 1050 }, series: [{ nombre: 'Curvatura y refracción', color: 2, puntos: M.muestra((x) => M.cyr(x) * 1000, 0, m, 80) }], puntos: [{ x: r.DH, y: r.cyr * 1000, et: `${N(r.cyr * 1000)} mm` }] }; },
    reto(z) {
      const t = z.ent(1, 5), d = z.ent(5, 60) * 10, a = z.ent(2, 25);
      if (t === 1) { const r = d * Math.cos(a * M.R); return { q: `La distancia inclinada es ${d} m y el ángulo de elevación ${a}°. ¿Cuál es la distancia horizontal, en metros?`, r, tol: 0.001, un: 'm', e: `${d} × cos ${a}° = ${D(r, 2)} m.` }; }
      if (t === 2) { const r = d * Math.cos((90 - a) * M.R); return { q: `La distancia inclinada es ${d} m y el ángulo cenital ${90 - a}°. ¿Cuánto más alto que el instrumento está el prisma, en metros?`, r, tol: 0.005, abs: 0.02, un: 'm', e: `${d} × cos ${90 - a}° = ${D(r, 2)} m.` }; }
      if (t === 3) { const h = z.paso(1.4, 1.7, 0.05), p = z.paso(1.8, 2.6, 0.1), r = d * Math.sin(a * M.R) + h - p; return { q: `Con ${d} m inclinados, elevación de ${a}°, instrumento a ${D(h, 2)} m y prisma a ${D(p, 2)} m, ¿cuál es el desnivel del terreno, en metros? (Sin curvatura.)`, r, tol: 0.005, abs: 0.02, un: 'm', e: `${d}·sen ${a}° + ${D(h, 2)} − ${D(p, 2)} = ${D(r, 2)} m.` }; }
      if (t === 4) { const L = z.ent(4, 40) * 10, h = z.paso(0.5, 12, 0.5), r = (100 * h) / L; return { q: `Una conducción baja ${D(h, 1)} m en ${L} m horizontales. ¿Cuál es su pendiente en porcentaje?`, r, tol: 0.01, abs: 0.01, un: '%', e: `100 × ${D(h, 1)} ÷ ${L} = ${N(r)} %.` }; }
      const k = z.de([1, 2, 3]), r = M.cyr(k * 1000) * 1000; return { q: `Con refracción 0,14 y radio terrestre de 6.371 km, ¿cuántos milímetros suman curvatura y refracción en ${k} km?`, r, tol: 0.02, un: 'mm', e: `0,86 × ${k}.000² ÷ (2 × 6.371.000) = ${N(r / 1000)} m = ${N(r)} mm.` };
    },
    escena: { cam: { az: 0.12, pol: 1.3, dist: 9.2, y: 1.35, ancho: 7 },
      crear(T, g) { const o = T.lote(g); o.e = T.equipo('estacion', 0.95); g.add(o.e); const p = (o.p = new THREE.Group()), j = T.cilindro(0.025, 0.025, 1, '#F6F3EA'), k = T.cilindro(0.15, 0.15, 0.09, '#E8542E'), l = T.cilindro(0.1, 0.1, 0.1, '#D8F1FF', { met: 0.6, rug: 0.1 }); k.rotation.z = l.rotation.z = Math.PI / 2; o.j = j; o.k = [k, l]; p.add(j, k, l); g.add(p); return o; },
      actualizar(o, r, p) {
        const T = TOPO.tres, ho = 5, ve = ho * Math.tan(p.a * M.R), hi = 0.95, hp = 0.95 * (p.hp / p.hi), y0 = Math.max(0.3, -(ve + hi - hp) + 0.3), xa = -2.6, xb = 2.4, yi = y0 + hi, yp = yi + ve, ys = yp - hp; o.empieza();
        const s = M.muestra((x) => { const t = M.lim((x - xa) / (xb - xa), 0, 1); return y0 + (ys - y0) * (t * t * (3 - 2 * t)); }, -3.4, 3.2, 44); o.bloque('t', s, -0.3, -0.8, 0.8, '#6FA765'); o.e.position.set(xa, y0, 0); o.e.tubo.rotation.z = -Math.PI / 2 + p.a * M.R; o.p.position.set(xb, ys, 0); o.j.scale.y = hp; o.j.position.y = hp / 2; o.k.forEach((m) => { m.position.y = hp; });
        o.barra('v', [xa, yi, 0], [xb, yp, 0], T.C.nar, 0.022, 0.8); o.guiones('h', [xa, yi, 0.02], [xb, yi, 0.02], T.C.agua, 0.018, 22); if (Math.abs(ve) > 0.08) { o.guiones('d', [xb, yi, 0.02], [xb, yp, 0.02], T.C.ama, 0.02, 8); o.letra('dt', [xb + 0.62, (yi + yp) / 2, 0.1], `${N(r.dv)} m`, { alto: 0.27, color: T.C.ama }); }
        o.letra('di', [-0.5, (yi + yp) / 2 + (ve >= 0 ? 0.45 : 0.5), 0.1], `DI ${N(p.DI)} m`, { alto: 0.29, color: '#FFC39A' }); o.letra('dh', [0.4, yi - (ve >= 0 ? 0.27 : -0.3), 0.1], `DH ${N(r.DH)} m`, { alto: 0.29, color: '#BFE9FF' }); o.termina();
      } },
    casos: [{ que: 'Distancia horizontal de 200 m inclinados a 60°', calc: () => TOPO.MODULOS.find((m) => m.id === 'trigonometrica').calcular({ DI: 200, a: 60, hi: 1, hp: 1, c: 0, cr: false }).DH, ref: 100, tol: 1e-9, fuente: 'A mano: cos 60° = 0,5' }, { que: 'Curvatura y refracción en 1 km (m)', calc: () => M.cyr(1000), ref: 0.0675, tol: 1e-4, fuente: 'Fórmula de campo 0,0675·K²' }],
  });
})();
