/* Motor topográfico: funciones puras, sin pantalla. Distancias en metros y ángulos en grados decimales, salvo que se diga otra cosa.
   Coordenadas planas como [Este, Norte]. */
(function (G) {
  'use strict';
  const TOPO = (G.TOPO = G.TOPO || {}), M = (TOPO.motor = {}), F = TOPO.formato, R = Math.PI / 180;
  M.R = R; M.RT = 6371000; // radio medio de la Tierra, m
  M.N = (x, c = 4) => F.util(x, c); M.D = (x, d = 2) => F.num(x, d); M.S = (x, d = 3) => (x > 0 ? '+' : '') + F.num(x, d);
  M.frac = (a, b) => `<span class="frac"><span data-n>${a}</span><span data-d>${b}</span></span>`;
  M.muestra = (f, a, b, n = 100) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, f(x)]; });
  const lim = (x, a, b) => Math.max(a, Math.min(b, x)); M.lim = lim;

  // ------------------------------------------------------------ Direcciones
  M.norm = (a) => { const x = ((a % 360) + 360) % 360; return x >= 360 - 1e-12 ? 0 : x; };
  /** gms(125.5) → «125° 30′ 00″». */
  M.gms = (a, d = 0) => { const s = a < 0 ? '−' : ''; let t = Number((Math.abs(a) * 3600).toFixed(d)); const g = Math.floor(t / 3600 + 1e-9); t -= g * 3600; const m = Math.floor(t / 60 + 1e-9), q = Math.max(0, t - m * 60); return `${s}${g}° ${String(m).padStart(2, '0')}′ ${F.num(q, d).padStart(d ? 3 + d : 2, '0')}″`; };
  /** Rumbo de un azimut: { a: ángulo agudo, ns, eo, t: texto }. */
  M.rumbo = (az) => {
    const x = M.norm(az), e = (v) => Math.abs(x - v) < 1e-9;
    if (e(0) || e(180)) return { a: 0, ns: e(0) ? 'N' : 'S', eo: '', t: e(0) ? 'Norte franco' : 'Sur franco' };
    if (e(90) || e(270)) return { a: 90, ns: 'N', eo: e(90) ? 'E' : 'W', t: e(90) ? 'Este franco' : 'Oeste franco' };
    const ns = x < 90 || x > 270 ? 'N' : 'S', eo = x < 180 ? 'E' : 'W', a = x < 90 ? x : x < 180 ? 180 - x : x < 270 ? x - 180 : 360 - x;
    return { a, ns, eo, t: `${ns} ${M.gms(a)} ${eo}` };
  };
  M.azDeRumbo = (ns, a, eo) => (ns === 'N' ? (eo === 'E' ? a : M.norm(360 - a)) : eo === 'E' ? 180 - a : 180 + a);
  M.contra = (az) => M.norm(az + 180);
  M.proy = (az, d) => [d * Math.sin(az * R), d * Math.cos(az * R)];
  M.azimut = (a, b) => M.norm(Math.atan2(b[0] - a[0], b[1] - a[1]) / R);
  M.dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // ------------------------------------------------------------ Áreas y poligonal
  M.area = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  M.perimetro = (p) => p.reduce((s, a, i) => s + M.dist(a, p[(i + 1) % p.length]), 0);
  /** Poligonal cerrada recorrida en sentido horario, con ángulos internos. ang[i] es el del vértice i; dist[i] va de i a i+1; az0 es el azimut del primer lado. */
  M.poligonal = ({ ang, dist, az0, p0 = [0, 0] }) => {
    const n = ang.length, teor = (n - 2) * 180, suma = ang.reduce((a, b) => a + b, 0), eAng = suma - teor, cAng = -eAng / n, angC = ang.map((a) => a + cAng);
    const az = [M.norm(az0)]; for (let i = 1; i < n; i++) az.push(M.norm(az[i - 1] + 180 - angC[i]));
    const pr = az.map((a, i) => M.proy(a, dist[i])), L = dist.reduce((a, b) => a + b, 0), eE = pr.reduce((s, q) => s + q[0], 0), eN = pr.reduce((s, q) => s + q[1], 0), e = Math.hypot(eE, eN);
    const cor = dist.map((d) => [(-eE * d) / L, (-eN * d) / L]), prC = pr.map((q, i) => [q[0] + cor[i][0], q[1] + cor[i][1]]), pts = [p0], crudo = [p0];
    for (let i = 0; i < n; i++) { pts.push([pts[i][0] + prC[i][0], pts[i][1] + prC[i][1]]); crudo.push([crudo[i][0] + pr[i][0], crudo[i][1] + pr[i][1]]); }
    return { n, teor, suma, eAng, cAng, angC, az, pr, L, eE, eN, e, prec: e > 1e-9 ? L / e : Infinity, cor, prC, pts: pts.slice(0, n), cierre: pts[n], crudo, area: M.area(pts.slice(0, n)) };
  };

  // ------------------------------------------------------------ Altimetría
  /** Nivelación compuesta: lect = [[V+, V−], …]. Devuelve la cota de cada punto y la altura del instrumento en cada armada. */
  M.nivelar = (cota0, lect) => { const c = [cota0], hi = []; lect.forEach(([m, v], i) => { hi.push(c[i] + m); c.push(c[i] + m - v); }); return { cotas: c, hi, dif: c[c.length - 1] - cota0 }; };
  /** Efecto conjunto de curvatura y refracción, en metros; k es el coeficiente de refracción. */
  M.cyr = (d, k = 0.14) => ((1 - k) * d * d) / (2 * M.RT);
  /** Volumen entre secciones por áreas medias. */
  M.volMedias = (areas, L) => areas.slice(1).reduce((s, a, i) => s + ((a + areas[i]) / 2) * (Array.isArray(L) ? L[i] : L), 0);
  M.zanja = (b, z, h) => (h > 0 ? (b + z * h) * h : 0);

  // ------------------------------------------------------------ Proyección Transversa de Mercator (serie de Krüger, elipsoide GRS80)
  M.GRS80 = { a: 6378137, f: 1 / 298.257222101 };
  M.ORIGEN = { lat0: 4, lon0: -73, k0: 0.9992, FE: 5000000, FN: 2000000 }; // MAGNA-SIRGAS / Origen Nacional (EPSG:9376)
  M.tm = (lat, lon, o = M.ORIGEN) => {
    const { a, f } = M.GRS80, n = f / (2 - f), A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64), al = [n / 2 - (2 / 3) * n ** 2 + (5 / 16) * n ** 3, (13 / 48) * n ** 2 - (3 / 5) * n ** 3, (61 / 240) * n ** 3], q = (2 * Math.sqrt(n)) / (1 + n);
    const t = (la) => { const s = Math.sin(la * R); return Math.sinh(Math.atanh(s) - q * Math.atanh(q * s)); };
    const xi0 = Math.atan(t(o.lat0)), m0 = A * (xi0 + al.reduce((s, x, j) => s + x * Math.sin(2 * (j + 1) * xi0), 0));
    const T = t(lat), dl = (lon - o.lon0) * R, xi = Math.atan2(T, Math.cos(dl)), et = Math.atanh(Math.sin(dl) / Math.sqrt(1 + T * T));
    let X = xi, Y = et, s = 1, u = 0; al.forEach((x, i) => { const j = 2 * (i + 1); X += x * Math.sin(j * xi) * Math.cosh(j * et); Y += x * Math.cos(j * xi) * Math.sinh(j * et); s += j * x * Math.cos(j * xi) * Math.cosh(j * et); u += j * x * Math.sin(j * xi) * Math.sinh(j * et); });
    const k = ((o.k0 * A) / a) * Math.sqrt(((1 + (((1 - n) / (1 + n)) * Math.tan(lat * R)) ** 2) * (s * s + u * u)) / (T * T + Math.cos(dl) ** 2)), rt = Math.sqrt(1 + T * T), tl = Math.tan(dl);
    return { E: o.FE + o.k0 * A * Y, N: o.FN + o.k0 * (A * X - m0), k, conv: Math.atan2(u * rt + s * T * tl, s * rt - u * T * tl) / R };
  };

  // ------------------------------------------------------------ GNSS
  M.inversa = (m) => { const n = m.length, a = m.map((f, i) => [...f, ...f.map((_, j) => (i === j ? 1 : 0))]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; if (Math.abs(a[p][c]) < 1e-9) return null; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c]; a[c] = a[c].map((x) => x / d); for (let r = 0; r < n; r++) if (r !== c) { const k = a[r][c]; a[r] = a[r].map((x, j) => x - k * a[c][j]); } } return a.map((f) => f.slice(n)); };
  /** DOP con satélites [[azimut, elevación], …]. null si la geometría no permite resolver. */
  M.dop = (s) => { if (s.length < 4) return null; const A = s.map(([az, el]) => [Math.cos(el * R) * Math.sin(az * R), Math.cos(el * R) * Math.cos(az * R), Math.sin(el * R), 1]), Q = M.inversa([0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => A.reduce((t, f) => t + f[i] * f[j], 0)))); if (!Q) return null; return { H: Math.sqrt(Q[0][0] + Q[1][1]), V: Math.sqrt(Q[2][2]), P: Math.sqrt(Q[0][0] + Q[1][1] + Q[2][2]), G: Math.sqrt(Q[0][0] + Q[1][1] + Q[2][2] + Q[3][3]) }; };

  // ------------------------------------------------------------ Modelo digital de elevación
  /** Terreno con cauces: cada cauce es [[u, v, cota], …] en un cuadro de lado 1; el terreno sube al alejarse del cauce. */
  M.terreno = (cauces, sube, suave = 0) => { const P = []; cauces.forEach((c) => { for (let i = 1; i < c.length; i++) for (let k = 0; k <= 12; k++) { const t = k / 12; P.push([0, 1, 2].map((j) => c[i - 1][j] + (c[i][j] - c[i - 1][j]) * t)); } }); return (u, v) => Math.min(...P.map((p) => p[2] + sube * (Math.sqrt((u - p[0]) ** 2 + (v - p[1]) ** 2 + suave * suave) - suave))); };
  const VEC = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]]; M.VEC = VEC; M.RUMBOS8 = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  /** Rellena depresiones (inundación por prioridad) dejando una caída mínima hacia el borde. */
  M.rellenar = (z, eps = 1e-3) => { const n = z.length, m = z[0].length, w = z.map((f) => f.map(() => Infinity)), q = []; const pon = (r, c, h) => { w[r][c] = h; q.push([h, r, c]); }; for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) if (!r || !c || r === n - 1 || c === m - 1) pon(r, c, z[r][c]); while (q.length) { let k = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[k][0]) k = i; const [h, r, c] = q.splice(k, 1)[0]; for (const [a, b] of VEC) { const x = r + a, y = c + b; if (w[x] && w[x][y] === Infinity) pon(x, y, Math.max(z[x][y], h + eps)); } } return w; };
  /** Dirección D8: índice 0–7 del vecino con mayor pendiente, o −1 si ningún vecino es más bajo. Fila 0 al norte. */
  M.d8 = (z, celda = 1) => z.map((f, r) => f.map((h, c) => { let g = 0, d = -1; VEC.forEach(([a, b], k) => { const v = z[r + a] && z[r + a][c + b]; if (v === undefined) return; const s = (h - v) / (celda * (a && b ? Math.SQRT2 : 1)); if (s > g + 1e-12) { g = s; d = k; } }); return d; }));
  /** Celdas que drenan por cada celda, contándose a sí misma. */
  M.acumular = (z, dir) => { const a = z.map((f) => f.map(() => 1)), o = []; z.forEach((f, r) => f.forEach((h, c) => o.push([h, r, c]))); o.sort((x, y) => y[0] - x[0]); o.forEach(([, r, c]) => { const k = dir[r][c]; if (k >= 0) a[r + VEC[k][0]][c + VEC[k][1]] += a[r][c]; }); return a; };
  M.cuenca = (dir, r, c) => { const s = dir.map((f) => f.map(() => false)), q = [[r, c]]; s[r][c] = true; while (q.length) { const [a, b] = q.pop(); VEC.forEach(([x, y]) => { const i = a - x, j = b - y; if (dir[i] && dir[i][j] !== undefined && !s[i][j] && dir[i][j] >= 0 && VEC[dir[i][j]][0] === x && VEC[dir[i][j]][1] === y) { s[i][j] = true; q.push([i, j]); } }); } return s; };

  // ------------------------------------------------------------ Embalse, sección y vuelo
  M.areaBajo = (z, celda, h) => z.reduce((s, f) => s + f.reduce((t, x) => t + (x < h ? 1 : 0), 0), 0) * celda * celda;
  M.volBajo = (z, celda, h) => z.reduce((s, f) => s + f.reduce((t, x) => t + Math.max(0, h - x), 0), 0) * celda * celda;
  M.volCono = (A, B, h) => (h / 3) * (A + B + Math.sqrt(A * B));
  /** Sección mojada con profundidades h (incluye las orillas) separadas b: área, perímetro mojado y radio hidráulico. */
  M.seccion = (h, b) => { let A = 0, P = 0; for (let i = 1; i < h.length; i++) { A += ((h[i] + h[i - 1]) / 2) * b; if (h[i] || h[i - 1]) P += Math.hypot(b, h[i] - h[i - 1]); } return { A, P, R: P ? A / P : 0 }; };
  M.manning = (n, S, A, Rh) => (A / n) * Rh ** (2 / 3) * Math.sqrt(S);
  /** Tamaño de píxel en el terreno, m. H en m; sensor y focal en mm; px, píxeles a lo ancho. */
  M.gsd = (H, sensor, focal, px) => (H * sensor) / (focal * px);
})(typeof window !== 'undefined' ? window : globalThis);
