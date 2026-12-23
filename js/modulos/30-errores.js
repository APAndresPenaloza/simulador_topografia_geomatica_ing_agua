/* U1. Errores de medición, precisión relativa y unidades de ángulo. */
(function () {
  const { motor: M } = TOPO, { N, D, gms, frac } = M;
  // Desvíos normales fijos: con los mismos datos salen siempre las mismas mediciones.
  const Z = [0.53, -1.21, 0.84, -0.37, 1.46, -0.92, 0.18, -1.63, 1.05, -0.12];
  const prec = (L, e) => (Math.abs(e) < 1e-9 ? Infinity : L / Math.abs(e)), unoEn = (n) => (n === Infinity ? 'sin error' : `1:${D(n, 0)}`);
  const medir = (p) => {
    const lect = Array.from({ length: p.n }, (_, i) => p.L + p.sis / 100 + (p.acc / 100) * Z[i]), prom = lect.reduce((a, b) => a + b, 0) / p.n;
    const s = Math.sqrt(lect.reduce((a, b) => a + (b - prom) ** 2, 0) / (p.n - 1)), ep = s / Math.sqrt(p.n), err = prom - p.L;
    return { lect, prom, s, ep, err, dev: lect.map((x) => (x - prom) * 100), N1: prec(p.L, err), gon: (p.ang * 400) / 360, rad: p.ang * M.R };
  };
  TOPO.errores = { medir, prec };

  TOPO.modulo({
    id: 'errores', grupo: 's1', unidad: 'U1', orden: 2, corto: 'Errores y precisión', titulo: 'Errores de medición, precisión y unidades',
    idea: 'Ninguna medida es exacta. El error accidental hace que las lecturas se dispersen; el sistemático las corre todas hacia el mismo lado. Promediar quita el primero, no el segundo.',
    controles: [
      { id: 'L', et: 'Distancia real', un: 'm', min: 10, max: 1000, log: 1, ini: 117.42, ayuda: 'En campo no se conoce: aquí sí, para ver el error.' },
      { id: 'n', et: 'Número de mediciones', min: 3, max: 10, paso: 1, ini: 5 },
      { id: 'sis', et: 'Error sistemático', un: 'cm', min: -10, max: 10, paso: 0.5, ini: 2, ayuda: 'Por ejemplo, una cinta mal calibrada o dilatada por el calor.' },
      { id: 'acc', et: 'Dispersión accidental', un: 'cm', min: 0, max: 5, paso: 0.1, ini: 1.2, ayuda: 'Pulso, lectura, tensión de la cinta.' },
      { id: 'ang', et: 'Ángulo para convertir', un: '°', min: 0, max: 360, paso: 0.01, ini: 61.7 },
    ],
    escenarios: [['Cinta bien calibrada', { L: 117.42, n: 5, sis: 0, acc: 1.2 }], ['Cinta dilatada por el sol', { L: 117.42, n: 5, sis: 3.5, acc: 0.6 }], ['Medidor descuidado', { L: 117.42, n: 5, sis: 0, acc: 4.5 }], ['Lote grande, diez lecturas', { L: 640, n: 10, sis: -2, acc: 2 }]],
    calcular: medir,
    resultados: (r, p) => [['Valor más probable (promedio)', r.prom, 'm', { principal: 1, d: 3 }], ['Desviación estándar', r.s * 100, 'cm', { d: 2 }], ['Error del promedio', r.ep * 100, 'cm', { d: 2, nota: 's ÷ √n' }], ['Error verdadero del promedio', r.err * 100, 'cm', { d: 2, nota: 'promedio menos valor real' }], ['Precisión relativa', unoEn(r.N1), '', { principal: 1 }], ['Ángulo en grados centesimales', r.gon, 'gon', { d: 4 }], ['Ángulo en radianes', r.rad, 'rad', { d: 5 }], ['Ángulo en grados, minutos y segundos', gms(p.ang), '']],
    revision: (r, p) => [
      { ok: r.s * 100 <= 1.5, t: r.s * 100 <= 1.5 ? 'Las lecturas son precisas: casi no se dispersan.' : 'Las lecturas se dispersan mucho: falta precisión.', f: 'Precisión es qué tan juntas quedan las lecturas entre sí.' },
      { ok: Math.abs(r.err) * 100 <= 1, t: Math.abs(r.err) * 100 <= 1 ? 'El promedio queda cerca del valor real: la medición es exacta.' : `El promedio se aleja ${D(Math.abs(r.err) * 100, 1)} cm del valor real: falta exactitud.`, f: 'Exactitud es qué tan cerca del valor real queda el resultado.' },
      { ok: r.N1 >= 5000, t: r.N1 === Infinity ? 'El promedio coincide con el valor real.' : r.N1 >= 5000 ? `${unoEn(r.N1)} cumple una tolerancia usual de 1:5.000.` : `${unoEn(r.N1)} no alcanza una tolerancia usual de 1:5.000.`, f: 'La tolerancia exigida la fija el proyecto o la norma.' },
      { ok: null, t: p.sis ? `El error sistemático de ${D(p.sis, 1)} cm se suma a todas las lecturas: promediar no lo quita, hay que corregirlo.` : 'No hay error sistemático: lo que queda es accidental y se reduce al promediar.' },
    ],
    viendo: (r, p) => `Las bolitas azules marcan dónde terminó la cinta en cada una de las ${p.n} mediciones, alrededor del punto real. Las diferencias están ampliadas para que se vean: el promedio queda a ${D(r.err * 100, 1)} cm del valor real.`,
    ojo: 'Medir muchas veces reduce el error accidental, pero no el sistemático: si la cinta está mal calibrada, todas las lecturas se corren igual. Ese error se corrige, no se promedia.',
    modelo: (r, p) => [
      { t: 'Valor más probable', f: `<i>x̄</i> = ${frac('Σ<i>x</i>ᵢ', '<i>n</i>')}`, s: `${r.lect.map((x) => D(x, 3)).join(' + ')} = ${D(r.lect.reduce((a, b) => a + b, 0), 3)}; ÷ ${p.n} = <b>${D(r.prom, 3)} m</b>` },
      { t: 'Desviación estándar', f: `<i>s</i> = √(${frac('Σ(<i>x</i>ᵢ − <i>x̄</i>)²', '<i>n</i> − 1')})`, s: `<i>s</i> = <b>${D(r.s * 100, 2)} cm</b>` },
      { t: 'Error del promedio', f: `<i>e</i> = ${frac('<i>s</i>', '√<i>n</i>')}`, s: `${D(r.s * 100, 2)} ÷ √${p.n} = <b>${D(r.ep * 100, 2)} cm</b>` },
      { t: 'Precisión relativa', f: '1 : <i>L</i> ÷ |error|', s: Math.abs(r.err) < 1e-9 ? 'No hay error con el valor real.' : `${N(p.L, 6)} m ÷ ${N(Math.abs(r.err), 3)} m = <b>${unoEn(r.N1)}</b>` },
      { t: 'Unidades de ángulo', f: `<i>g</i> = ${frac('400', '360')} × grados;  rad = ${frac('π', '180')} × grados`, s: `${D(p.ang, 2)}° = <b>${D(r.gon, 4)} gon</b> = ${D(r.rad, 5)} rad = ${gms(p.ang)}` }],
    grafica: (r, p) => ({ titulo: 'Cada medición y el valor real', ejeX: { et: 'Medición', min: 1, max: Math.max(2, p.n), paso: 1 }, ejeY: { et: 'Distancia medida', un: 'm', min: Math.min(...r.lect, p.L) - 0.02, max: Math.max(...r.lect, p.L) + 0.02 }, series: [{ nombre: 'Lecturas', color: 1, puntos: r.lect.map((x, i) => [i + 1, x]) }], refs: [{ y: p.L, et: 'valor real', izq: 1 }, { y: r.prom, et: 'promedio' }] }),
    reto(z) {
      const t = z.ent(1, 6);
      if (t === 1) { const L = z.ent(80, 900) + z.ent(0, 9) / 10, e = z.paso(1, 9, 0.5), r = L / (e / 100); return { q: `Una distancia de ${D(L, 1)} m se midió con un error de ${D(e, 1)} cm. Si la precisión se expresa como 1:N, ¿cuánto vale N?`, r, tol: 0.01, un: '', e: `N = ${D(L, 1)} m ÷ ${D(e / 100, 3)} m = ${D(r, 0)}.` }; }
      if (t === 2) { const B = z.ent(50, 300) + z.ent(100, 999) / 1000, l = Array.from({ length: 5 }, () => B + z.ent(-40, 40) / 1000), r = l.reduce((a, b) => a + b, 0) / 5; return { q: `Se midió cinco veces la distancia entre dos estacas: ${l.map((x) => D(x, 3) + ' m').join('; ')}. ¿Cuál es el valor más probable?`, r, tol: 0, abs: 0.001, un: 'm', e: `El promedio: suma ÷ 5 = ${D(r, 4)} m.` }; }
      if (t === 3) { const g = z.ent(10, 350) + z.ent(0, 9) / 10, r = (g * 400) / 360; return { q: `Convierta ${D(g, 1)}° (sexagesimales) a grados centesimales (gon), sabiendo que 360° = 400 gon.`, r, tol: 0.001, un: 'gon', e: `${D(g, 1)} × 400 ÷ 360 = ${D(r, 4)} gon.` }; }
      if (t === 4) { const g = z.ent(1, 12), m = z.ent(0, 59), s = z.ent(0, 59), r = g + m / 60 + s / 3600; return { q: `La latitud de un punto de muestreo es ${g}° ${String(m).padStart(2, '0')}′ ${String(s).padStart(2, '0')}″ N. ¿Cuál es en grados decimales?`, r, tol: 0, abs: 0.0001, un: '°', e: `${g} + ${m} ÷ 60 + ${s} ÷ 3.600 = ${D(r, 4)}°.` }; }
      if (t === 5) { const s = z.paso(0.8, 4, 0.2), n = z.ent(4, 10), r = s / Math.sqrt(n); return { q: `Una distancia se midió ${n} veces y la desviación estándar de las lecturas fue ${D(s, 1)} cm. ¿Cuál es el error del promedio, en centímetros?`, r, tol: 0.01, un: 'cm', e: `${D(s, 1)} ÷ √${n} = ${D(r, 2)} cm. Por eso medir más veces mejora el promedio.` }; }
      const L = z.ent(4, 30) * 50, k = z.de([3000, 5000, 10000]), r = (L / k) * 100; return { q: `Un levantamiento de ${D(L, 0)} m debe cumplir una precisión de 1:${D(k, 0)}. ¿Cuál es el error máximo permitido, en centímetros?`, r, tol: 0.005, un: 'cm', e: `${D(L, 0)} m ÷ ${D(k, 0)} = ${D(L / k, 4)} m = ${D(r, 2)} cm.` };
    },
    escena: { cam: { az: 0.42, pol: 1.08, dist: 9.4, y: 0.7, ancho: 6.8 },
      crear(T, g) { return T.lote(g); },
      actualizar(o, r, p) {
        const T = TOPO.tres, xa = -2.6, xb = 2.2, k = 0.85 / Math.max(0.5, ...r.lect.map((x) => Math.abs(x - p.L) * 100)), X = (L) => xb + (L - p.L) * 100 * k, xp = X(r.prom); o.empieza();
        o.placa('suelo', [[-3.4, -1.3], [3.4, -1.3], [3.4, 1.3], [-3.4, 1.3]], 0, T.C.pas);
        o.barra('A', [xa, 0, 0], [xa, 0.75, 0], T.C.bla, 0.035); o.barra('B', [xb, 0, 0], [xb, 0.75, 0], T.C.ver, 0.035); o.letra('tA', [xa, 1.0, 0], 'A', { alto: 0.3 }); o.letra('tB', [xb, 1.02, 0], 'B real', { alto: 0.27, color: T.C.ver });
        o.barra('cinta', [xa, 0.05, 0.3], [xp, 0.05, 0.3], T.C.ama, 0.022);
        r.lect.forEach((L, i) => o.bola('m' + i, [X(L), 0.1, -0.75 + (1.5 * i) / Math.max(1, p.n - 1)], 0.075, T.C.agua));
        o.barra('pr', [xp, 0, -1.05], [xp, 0.5, -1.05], T.C.nar, 0.03); o.letra('tp', [xp, 0.72, -1.05], 'promedio', { alto: 0.24, color: T.C.nar }); o.letra('amp', [-0.2, 0.32, 1.05], 'Diferencias ampliadas para que se vean', { alto: 0.2, color: T.C.bla });
        o.termina();
      } },
    casos: [
      { que: 'Promedio de 117,40; 117,43 y 117,46 m', calc: () => [117.4, 117.43, 117.46].reduce((a, b) => a + b, 0) / 3, ref: 117.43, tol: 1e-9, fuente: 'A mano' },
      { que: 'Precisión de 300 m con 6 cm de error (N)', calc: () => prec(300, 0.06), ref: 5000, tol: 1e-6, fuente: 'A mano: 300 ÷ 0,06' },
      { que: '90° en grados centesimales', calc: () => medir({ L: 100, n: 3, sis: 0, acc: 0, ang: 90 }).gon, ref: 100, tol: 1e-9, fuente: 'Definición: 400 gon = 360°' },
    ],
  });
})();
