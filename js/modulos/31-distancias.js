/* U2. Medir distancias en campo: pasos, cinta, estación total, ancho de un río y dos puntos vistos desde una estación. */
(function () {
  const { motor: M } = TOPO, { N, D, frac } = M, R = M.R, ALFA = 1.16e-5;
  const METODOS = [['pasos', 'Contar pasos'], ['cinta', 'Cinta de acero con correcciones'], ['estacion', 'Estación total'], ['rio', 'Ancho de un río sin cruzarlo'], ['cosenos', 'Dos puntos vistos desde una estación']];
  /** Distancia horizontal y sus partes según el método. */
  const medir = (p) => {
    if (p.m === 'pasos') return { DH: p.np * p.lp, sub: `${D(p.np, 0)} pasos de ${D(p.lp, 2)} m` };
    if (p.m === 'cinta') {
      const ct = p.Lm * ALFA * (p.T - 20), Lc = p.Lm + ct;
      if (p.h >= Lc) throw new Error('El desnivel no puede ser mayor que la distancia medida sobre el terreno. Baja el desnivel.');
      const DH = Math.sqrt(Lc * Lc - p.h * p.h); return { DH, ct, Lc, cp: DH - Lc, sub: `${D(p.Lm, 3)} m medidos a ${D(p.T, 0)} °C` };
    }
    if (p.m === 'estacion') return { DH: p.DI * Math.cos(p.al * R), V: p.DI * Math.sin(p.al * R), sub: `${N(p.DI, 5)} m inclinados a ${D(p.al, 1)}°` };
    if (p.m === 'rio') return { DH: p.b * Math.tan(p.th * R), sub: `base de ${N(p.b, 4)} m y ángulo de ${D(p.th, 1)}°` };
    const DH = Math.sqrt(p.a * p.a + p.c * p.c - 2 * p.a * p.c * Math.cos(p.E * R)); return { DH, sub: `EA = ${N(p.a, 4)} m, EB = ${N(p.c, 4)} m y ${D(p.E, 1)}° entre ellas` };
  };
  TOPO.distancias = { medir };

  TOPO.modulo({
    id: 'distancias', grupo: 's1', unidad: 'U2', orden: 3.5, corto: 'Medir distancias', titulo: 'Medir distancias: pasos, cinta y estación total',
    idea: 'En el plano siempre va la distancia horizontal. Cada instrumento llega a ella por un camino distinto: contando pasos, corrigiendo la cinta, con el coseno del ángulo o con un triángulo.',
    controles: [
      { id: 'm', et: 'Método', tipo: 'lista', ini: 'cinta', ops: METODOS },
      { id: 'np', et: 'Número de pasos', min: 10, max: 2000, paso: 1, ini: 328, si: (p) => p.m === 'pasos' },
      { id: 'lp', et: 'Largo de su paso', un: 'm', min: 0.5, max: 1, paso: 0.01, ini: 0.81, si: (p) => p.m === 'pasos', ayuda: 'Se calibra caminando una distancia conocida.' },
      { id: 'Lm', et: 'Distancia medida con la cinta', un: 'm', min: 1, max: 100, paso: 0.001, ini: 40.693, si: (p) => p.m === 'cinta' },
      { id: 'T', et: 'Temperatura al medir', un: '°C', min: 0, max: 45, paso: 1, ini: 36, si: (p) => p.m === 'cinta', ayuda: 'La cinta está calibrada a 20 °C.' },
      { id: 'h', et: 'Desnivel entre los extremos', un: 'm', min: 0, max: 10, paso: 0.01, ini: 3.2, si: (p) => p.m === 'cinta' },
      { id: 'DI', et: 'Distancia inclinada', un: 'm', min: 5, max: 2000, log: 1, ini: 109.67, si: (p) => p.m === 'estacion' },
      { id: 'al', et: 'Ángulo de elevación', un: '°', min: -30, max: 30, paso: 0.1, ini: 20, si: (p) => p.m === 'estacion' },
      { id: 'b', et: 'Base caminada por la orilla', un: 'm', min: 5, max: 200, paso: 0.5, ini: 46, si: (p) => p.m === 'rio' },
      { id: 'th', et: 'Ángulo entre la orilla y el árbol', un: '°', min: 10, max: 80, paso: 0.1, ini: 38, si: (p) => p.m === 'rio' },
      { id: 'a', et: 'Distancia EA', un: 'm', min: 10, max: 500, paso: 0.5, ini: 150.5, si: (p) => p.m === 'cosenos' },
      { id: 'c', et: 'Distancia EB', un: 'm', min: 10, max: 500, paso: 0.5, ini: 164, si: (p) => p.m === 'cosenos' },
      { id: 'E', et: 'Ángulo en E entre las visuales', un: '°', min: 5, max: 175, paso: 0.1, ini: 47, si: (p) => p.m === 'cosenos' },
    ],
    escenarios: [['Orilla de un estanque a pasos', { m: 'pasos', np: 328, lp: 0.81 }], ['Cinta al sol sobre un talud', { m: 'cinta', Lm: 40.693, T: 36, h: 3.2 }], ['Estación total en una loma', { m: 'estacion', DI: 109.67, al: 20 }], ['Ancho de un río', { m: 'rio', b: 46, th: 38 }], ['Dos boyas en una laguna', { m: 'cosenos', a: 150.5, c: 164, E: 47 }]],
    calcular: medir,
    resultados: (r, p) => [['Distancia horizontal', r.DH, 'm', { principal: 1, d: 3 }], ...(p.m === 'cinta' ? [['Corrección por temperatura', r.ct * 1000, 'mm', { d: 1, nota: r.ct >= 0 ? 'la cinta se alargó' : 'la cinta se encogió' }], ['Longitud corregida sobre el terreno', r.Lc, 'm', { d: 3 }], ['Corrección por pendiente', r.cp * 1000, 'mm', { d: 1 }]] : []), ...(p.m === 'estacion' ? [['Diferencia de altura al prisma', r.V, 'm', { d: 3 }]] : []), ['Datos', r.sub, '']],
    revision: (r, p) => [
      p.m === 'pasos' ? { ok: null, t: 'Contar pasos sirve para reconocer el terreno, no para un plano: el error puede ser de 2 % o más.' }
        : p.m === 'cinta' ? { ok: Math.abs(p.T - 20) < 1 && p.h < 0.01, t: Math.abs(p.T - 20) < 1 && p.h < 0.01 ? 'A 20 °C y sobre terreno plano no hace falta corregir.' : 'La medida necesita correcciones: temperatura y pendiente.' }
          : p.m === 'estacion' ? { ok: null, t: 'Al plano va la distancia horizontal, no la inclinada.' }
            : p.m === 'rio' ? { ok: p.th >= 20 && p.th <= 70, t: p.th >= 20 && p.th <= 70 ? 'El ángulo es moderado: un error de lectura pesa poco.' : 'Con ángulos muy agudos o muy abiertos, un pequeño error de lectura cambia mucho el ancho.' }
              : { ok: null, t: 'Es la ley de los cosenos: sirve aunque no se pueda caminar entre A y B.' },
    ],
    viendo: (r, p) => ({ pasos: `Cada huella es un paso de ${D(p.lp, 2)} m. ${D(p.np, 0)} pasos dan unos ${D(r.DH, 1)} m.`, cinta: `La cinta va por el terreno inclinado; la línea punteada es la horizontal que va al plano: ${D(r.DH, 3)} m.`, estacion: `La visual naranja es la distancia inclinada; la horizontal, de ${D(r.DH, 3)} m, es la que se dibuja.`, rio: `Desde C se mira el árbol de la otra orilla. El triángulo rectángulo da el ancho sin cruzar el río: ${D(r.DH, 2)} m.`, cosenos: `Desde E se ven las dos boyas. La línea punteada AB no se puede caminar: sale de la ley de los cosenos, ${D(r.DH, 2)} m.` })[p.m],
    ojo: 'La cinta se alarga con el calor: medida a más de 20 °C marca menos de lo real, y la corrección se suma. Y una distancia medida sobre un talud siempre es mayor que la horizontal.',
    modelo: (r, p) => ({
      pasos: [{ t: 'Distancia a pasos', f: '<i>D</i> = número de pasos × largo del paso', s: `${D(p.np, 0)} × ${D(p.lp, 2)} = <b>${D(r.DH, 2)} m</b>` }],
      cinta: [{ t: 'Corrección por temperatura', f: '<i>C</i>ₜ = <i>L</i>·α·(<i>T</i> − 20 °C)', s: `${D(p.Lm, 3)} × 1,16 × 10⁻⁵ × (${D(p.T, 0)} − 20) = ${D(r.ct * 1000, 1)} mm` }, { t: 'Longitud corregida', f: '<i>L</i>ᶜ = <i>L</i> + <i>C</i>ₜ', s: `${D(p.Lm, 3)} ${r.ct < 0 ? '−' : '+'} ${D(Math.abs(r.ct), 4)} = ${D(r.Lc, 4)} m` }, { t: 'Distancia horizontal', f: '<i>DH</i> = √(<i>L</i>ᶜ² − <i>h</i>²)', s: `√(${D(r.Lc, 4)}² − ${D(p.h, 2)}²) = <b>${D(r.DH, 3)} m</b>` }],
      estacion: [{ t: 'Distancia horizontal', f: '<i>DH</i> = <i>DI</i>·cos α', s: `${N(p.DI, 5)} × cos ${D(p.al, 1)}° = <b>${D(r.DH, 3)} m</b>` }, { t: 'Diferencia de altura', f: '<i>V</i> = <i>DI</i>·sen α', s: `${N(p.DI, 5)} × sen ${D(p.al, 1)}° = ${D(r.V, 3)} m` }],
      rio: [{ t: 'Triángulo rectángulo en A', f: 'ancho = base × tan θ', s: `${N(p.b, 4)} × tan ${D(p.th, 1)}° = <b>${D(r.DH, 2)} m</b>` }],
      cosenos: [{ t: 'Ley de los cosenos', f: `<i>AB</i> = √(<i>EA</i>² + <i>EB</i>² − 2·<i>EA</i>·<i>EB</i>·cos <i>E</i>)`, s: `√(${N(p.a, 4)}² + ${N(p.c, 4)}² − 2·${N(p.a, 4)}·${N(p.c, 4)}·cos ${D(p.E, 1)}°) = <b>${D(r.DH, 2)} m</b>` }],
    })[p.m],
    grafica: (r, p) => {
      if (p.m === 'pasos') return { titulo: 'Distancia según el número de pasos', ejeX: { et: 'Pasos', min: 0, max: Math.max(100, p.np * 1.3) }, ejeY: { et: 'Distancia', un: 'm', min: 0, max: Math.max(100, p.np * 1.3) * p.lp }, series: [{ nombre: 'Distancia', color: 1, puntos: M.muestra((x) => x * p.lp, 0, Math.max(100, p.np * 1.3), 20) }], puntos: [{ x: p.np, y: r.DH, et: `${D(r.DH, 1)} m` }] };
      if (p.m === 'cinta') return { titulo: 'La corrección crece con la temperatura', ejeX: { et: 'Temperatura', un: '°C', min: 0, max: 45 }, ejeY: { et: 'Corrección por temperatura', un: 'mm', min: p.Lm * ALFA * -20 * 1000, max: p.Lm * ALFA * 25 * 1000 }, series: [{ nombre: 'Corrección', color: 1, puntos: M.muestra((T) => p.Lm * ALFA * (T - 20) * 1000, 0, 45, 45) }], refs: [{ x: 20, et: 'calibración' }], puntos: [{ x: p.T, y: r.ct * 1000, et: `${D(r.ct * 1000, 1)} mm` }] };
      if (p.m === 'estacion') return { titulo: 'Más inclinada la visual, más corta la horizontal', ejeX: { et: 'Ángulo de elevación', un: '°', min: -30, max: 30 }, ejeY: { et: 'Distancia horizontal', un: 'm', min: p.DI * 0.85, max: p.DI * 1.01 }, series: [{ nombre: 'DH', color: 1, puntos: M.muestra((a) => p.DI * Math.cos(a * R), -30, 30, 60) }], puntos: [{ x: p.al, y: r.DH, et: `${D(r.DH, 2)} m` }] };
      if (p.m === 'rio') return { titulo: 'El ancho depende de la tangente del ángulo', ejeX: { et: 'Ángulo θ', un: '°', min: 10, max: 80 }, ejeY: { et: 'Ancho del río', un: 'm', min: 0, max: Math.max(r.DH * 1.2, p.b * Math.tan(70 * R)) }, series: [{ nombre: 'Ancho', color: 1, puntos: M.muestra((t) => p.b * Math.tan(t * R), 10, 80, 70) }], puntos: [{ x: p.th, y: r.DH, et: `${D(r.DH, 1)} m` }] };
      return { titulo: 'Distancia AB según el ángulo entre las visuales', ejeX: { et: 'Ángulo en E', un: '°', min: 0, max: 180 }, ejeY: { et: 'Distancia AB', un: 'm', min: 0, max: p.a + p.c }, series: [{ nombre: 'AB', color: 1, puntos: M.muestra((e) => Math.sqrt(p.a * p.a + p.c * p.c - 2 * p.a * p.c * Math.cos(e * R)), 0, 180, 90) }], puntos: [{ x: p.E, y: r.DH, et: `${D(r.DH, 1)} m` }] };
    },
    reto(z) {
      const t = z.ent(1, 6);
      if (t === 1) { const lp = z.paso(0.7, 0.9, 0.01), n = z.ent(80, 600), r = n * lp; return { q: `Su paso promedio mide ${D(lp, 2)} m. Al recorrer la orilla de un estanque cuenta ${n} pasos. ¿Qué distancia aproximada recorrió, en metros?`, r, tol: 0.005, un: 'm', e: `${n} × ${D(lp, 2)} = ${D(r, 2)} m.` }; }
      if (t === 2) { const L = z.ent(20, 49) + z.ent(0, 999) / 1000, T = z.ent(28, 40), r = L * (1 + ALFA * (T - 20)); return { q: `Con una cinta de acero calibrada a 20 °C se midió ${D(L, 3)} m a ${T} °C. Con α = 1,16 × 10⁻⁵ /°C, ¿cuál es la longitud corregida, en metros?`, r, tol: 0, abs: 0.0005, un: 'm', e: `C = ${D(L, 3)} × 1,16 × 10⁻⁵ × (${T} − 20) = ${D(L * ALFA * (T - 20) * 1000, 1)} mm. L = ${D(r, 4)} m: la cinta se alargó y marcó de menos.` }; }
      if (t === 3) { const L = z.ent(20, 80) + z.ent(0, 99) / 100, h = z.paso(1, 6, 0.1), r = Math.sqrt(L * L - h * h); return { q: `Sobre un talud se midió una distancia inclinada de ${D(L, 2)} m entre dos puntos con un desnivel de ${D(h, 2)} m. ¿Cuál es la distancia horizontal, en metros?`, r, tol: 0, abs: 0.005, un: 'm', e: `√(${D(L, 2)}² − ${D(h, 2)}²) = ${D(r, 3)} m.` }; }
      if (t === 4) { const DI = z.ent(50, 400) + z.ent(0, 99) / 100, a = z.ent(3, 25), r = DI * Math.cos(a * R); return { q: `Con la estación total se midió una distancia inclinada de ${D(DI, 2)} m con un ángulo de elevación de ${a}°. ¿Cuál es la distancia horizontal, en metros?`, r, tol: 0.001, un: 'm', e: `${D(DI, 2)} × cos ${a}° = ${D(r, 2)} m.` }; }
      if (t === 5) { const b = z.ent(20, 90), th = z.ent(25, 65), r = b * Math.tan(th * R); return { q: `Para medir el ancho de un río, desde un punto A frente a un árbol en la otra orilla se caminan ${b} m por la orilla hasta C. Desde C, el ángulo entre la orilla y el árbol es ${th}°. ¿Cuál es el ancho del río, en metros?`, r, tol: 0.005, un: 'm', e: `En A hay un ángulo recto: ancho = ${b} × tan ${th}° = ${D(r, 2)} m.` }; }
      const a = z.ent(80, 200) + z.de([0, 0.5]), c = z.ent(80, 200) + z.de([0, 0.5]), E = z.ent(25, 110), r = Math.sqrt(a * a + c * c - 2 * a * c * Math.cos(E * R)); return { q: `Desde una estación E se miden las distancias a dos boyas de una laguna: EA = ${D(a, 1)} m y EB = ${D(c, 1)} m, con un ángulo de ${E}° entre las visuales. ¿Cuál es la distancia entre las boyas, en metros?`, r, tol: 0.005, un: 'm', e: `Ley de los cosenos: √(${D(a, 1)}² + ${D(c, 1)}² − 2·${D(a, 1)}·${D(c, 1)}·cos ${E}°) = ${D(r, 2)} m.` };
    },
    escena: { cam: { az: 0.38, pol: 1.05, dist: 9.6, y: 0.8, ancho: 6.8 },
      crear(T, g) { const o = T.lote(g); o.e = T.equipo('estacion', 0.8); g.add(o.e); return o; },
      actualizar(o, r, p) {
        const T = TOPO.tres; o.empieza(); o.e.visible = p.m === 'estacion';
        o.placa('suelo', [[-3.4, -1.6], [3.4, -1.6], [3.4, 1.6], [-3.4, 1.6]], 0, T.C.pas);
        const estaca = (k, x, zz, t, y0 = 0, c = T.C.bla) => { o.barra(k, [x, y0, zz], [x, y0 + 0.6, zz], c, 0.03); o.letra(k + 't', [x, y0 + 0.85, zz], t, { alto: 0.28 }); };
        if (p.m === 'pasos') {
          estaca('A', -2.6, 0, 'A'); estaca('B', 2.6, 0, 'B'); const n = Math.min(16, Math.max(4, Math.round(p.np / 25)));
          for (let i = 0; i < n; i++) { const x = -2.4 + (4.8 * i) / (n - 1), zz = i % 2 ? 0.12 : -0.12; o.barra('pie' + i, [x - 0.09, 0.02, zz], [x + 0.09, 0.02, zz], T.C.bla, 0.05); }
          o.letra('d', [0, 0.45, 0.6], `${D(r.DH, 1)} m`, { alto: 0.3, color: T.C.ama });
        } else if (p.m === 'cinta') {
          const yb = Math.min(1.6, 0.2 + (p.h / Math.max(1, r.Lc)) * 8); estaca('A', -2.6, 0, 'A'); estaca('B', 2.6, 0, 'B', yb);
          o.malla('talud', [[-2.6, 0.001, -0.6], [2.6, yb, -0.6], [2.6, yb, 0.6], [-2.6, 0.001, -0.6], [2.6, yb, 0.6], [-2.6, 0.001, 0.6], [2.6, yb, -0.6], [3.4, yb, -0.6], [3.4, yb, 0.6], [2.6, yb, -0.6], [3.4, yb, 0.6], [2.6, yb, 0.6]], T.C.tie);
          o.barra('cinta', [-2.6, 0.05, 0.3], [2.6, yb + 0.05, 0.3], T.C.ama, 0.022); o.guiones('hz', [-2.6, 0.05, 0.3], [2.6, 0.05, 0.3], T.C.agua, 0.016, 20); o.guiones('vt', [2.6, 0.05, 0.3], [2.6, yb + 0.05, 0.3], T.C.bla, 0.014, 6);
          o.letra('l1', [-0.2, yb / 2 + 0.4, 0.3], `medida ${D(p.Lm, 3)} m`, { alto: 0.26, color: T.C.ama }); o.letra('l2', [0, -0.05, 0.95], `horizontal ${D(r.DH, 3)} m`, { alto: 0.26, color: '#BFE9FF' });
        } else if (p.m === 'estacion') {
          const xa = -2.5, xb = 2.5, yi = 0.8, ve = Math.max(-0.75, Math.min(1.3, (xb - xa) * Math.tan(p.al * R))); o.e.position.set(xa, 0, 0); if (o.e.tubo) o.e.tubo.rotation.z = -Math.PI / 2 + p.al * R;
          const yt = Math.max(0.25, yi + ve); o.barra('B', [xb, 0, 0], [xb, yt, 0], T.C.nar, 0.03); o.letra('Bt', [xb, yt + 0.25, 0], 'prisma', { alto: 0.26 }); o.barra('v', [xa, yi, 0], [xb, yi + ve, 0], T.C.nar, 0.02, 0.8); o.guiones('h', [xa, yi, 0.02], [xb, yi, 0.02], T.C.agua, 0.016, 22);
          o.letra('di', [-0.4, yi + ve / 2 + 0.4, 0.1], `DI ${N(p.DI, 5)} m`, { alto: 0.27, color: '#FFC39A' }); o.letra('dh', [0.4, yi - 0.3, 0.1], `DH ${D(r.DH, 2)} m`, { alto: 0.27, color: '#BFE9FF' });
        } else if (p.m === 'rio') {
          const s = Math.min(4.2 / p.b, 2.6 / r.DH), bx = p.b * s, w = r.DH * s, z0 = 1.3, xa = -2.1;
          o.placa('rio', [[-3.4, z0 - w], [3.4, z0 - w], [3.4, z0 - 0.08], [-3.4, z0 - 0.08]], 0.01, T.C.agua);
          estaca('A', xa, z0, 'A'); estaca('C', xa + bx, z0, 'C'); o.barra('tronco', [xa, 0, z0 - w - 0.12], [xa, 0.55, z0 - w - 0.12], T.C.tie, 0.05); o.bola('copa', [xa, 0.75, z0 - w - 0.12], 0.26, T.C.ver);
          o.barra('base', [xa, 0.04, z0], [xa + bx, 0.04, z0], T.C.ama, 0.022); o.barra('vis', [xa + bx, 0.06, z0], [xa, 0.06, z0 - w - 0.12], T.C.nar, 0.02); o.guiones('ancho', [xa, 0.05, z0], [xa, 0.05, z0 - w - 0.12], T.C.bla, 0.016, 14);
          o.letra('tb', [xa + bx / 2, 0.3, z0 + 0.3], `${N(p.b, 4)} m`, { alto: 0.26, color: T.C.ama }); o.letra('tw', [xa - 0.55, 0.3, z0 - w / 2], `${D(r.DH, 1)} m`, { alto: 0.26, color: T.C.bla }); o.letra('tt', [xa + bx - 0.45, 0.3, z0 - 0.3], `${D(p.th, 1)}°`, { alto: 0.24, color: T.C.nar });
        } else {
          const s = 2.6 / Math.max(p.a, p.c), ex = 0, ez = 1.05, A = [ex + p.a * s * Math.sin((p.E / 2) * R), 0, ez - p.a * s * Math.cos((p.E / 2) * R)], B = [ex - p.c * s * Math.sin((p.E / 2) * R), 0, ez - p.c * s * Math.cos((p.E / 2) * R)];
          estaca('E', ex, ez, 'E'); o.bola('A', [A[0], 0.12, A[2]], 0.12, T.C.agua); o.bola('B', [B[0], 0.12, B[2]], 0.12, T.C.agua); o.letra('At', [A[0], 0.5, A[2]], 'A', { alto: 0.28 }); o.letra('Bt', [B[0], 0.5, B[2]], 'B', { alto: 0.28 });
          o.barra('ea', [ex, 0.05, ez], [A[0], 0.05, A[2]], T.C.ama, 0.02); o.barra('eb', [ex, 0.05, ez], [B[0], 0.05, B[2]], T.C.ama, 0.02); o.guiones('ab', [A[0], 0.06, A[2]], [B[0], 0.06, B[2]], T.C.bla, 0.016, 14);
          o.letra('te', [ex, 0.35, ez - 0.55], `${D(p.E, 1)}°`, { alto: 0.24, color: T.C.nar }); o.letra('tab', [(A[0] + B[0]) / 2 + 0.3, 0.4, (A[2] + B[2]) / 2], `${D(r.DH, 1)} m`, { alto: 0.26, color: T.C.bla });
        }
        o.termina();
      } },
    casos: [
      { que: 'Cinta: 40,693 m a 36 °C (corregida, m)', calc: () => medir({ m: 'cinta', Lm: 40.693, T: 36, h: 0 }).Lc, ref: 40.70055, tol: 1e-5, fuente: 'A mano: 40,693 × (1 + 1,16 × 10⁻⁵ × 16)' },
      { que: 'Ley de los cosenos: 3, 4 y 90°', calc: () => medir({ m: 'cosenos', a: 3, c: 4, E: 90 }).DH, ref: 5, tol: 1e-9, fuente: 'Triángulo 3-4-5' },
      { que: 'Río: base 50 m y 45°', calc: () => medir({ m: 'rio', b: 50, th: 45 }).DH, ref: 50, tol: 1e-9, fuente: 'tan 45° = 1' },
    ],
  });
})();
