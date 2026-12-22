/* Motor avanzado: mínimos cuadrados, propagación de errores, transformaciones, geoestadística y redes de drenaje. Se suma a TOPO.motor. */
(function (G) {
  'use strict';
  const M = G.TOPO.motor, R = M.R;
  M.tr = (a) => a[0].map((_, j) => a.map((f) => f[j]));
  M.por = (a, b) => { const t = M.tr(b); return a.map((f) => t.map((c) => f.reduce((s, x, i) => s + x * c[i], 0))); };
  M.CHI95 = [0, 3.841, 5.991, 7.815, 9.488, 11.07, 12.592, 14.067, 15.507]; // percentil 95 de ji-cuadrado según los grados de libertad
  /** Mínimos cuadrados con pesos: A·x = l + v. Devuelve x, v, Q (cofactores), Qv, vᵀPv y grados de libertad. null si faltan datos. */
  M.minimos = (A, l, p) => {
    const At = M.tr(A), N = At.map((f) => At.map((g) => f.reduce((s, x, i) => s + x * p[i] * g[i], 0))), Q = M.inversa(N); if (!Q) return null;
    const u = At.map((f) => f.reduce((s, x, i) => s + x * p[i] * l[i], 0)), x = Q.map((f) => f.reduce((s, q, i) => s + q * u[i], 0)), v = A.map((f, i) => f.reduce((s, a, j) => s + a * x[j], 0) - l[i]);
    const qv = A.map((f, i) => 1 / p[i] - f.reduce((s, a, j) => s + a * f.reduce((t, b, k) => t + b * Q[j][k], 0), 0));
    return { N, Q, x, v, qv, vpv: v.reduce((s, q, i) => s + q * q * p[i], 0), gl: A.length - x.length };
  };
  /** Elipse de una matriz de covarianza 2 × 2 en (Este, Norte): semiejes y azimut del mayor. */
  M.elipse = (e2, n2, en) => { const m = (e2 + n2) / 2, d = Math.hypot((e2 - n2) / 2, en); return { a: Math.sqrt(Math.max(0, m + d)), b: Math.sqrt(Math.max(0, m - d)), az: ((Math.atan2(2 * en, n2 - e2) / 2 / R) + 180) % 180 }; };
  /** Helmert 2D por mínimos cuadrados: E = a·x − b·y + c; N = b·x + a·y + d. */
  M.helmert = (P, Q) => { const g = (q, j) => q.reduce((s, p) => s + p[j], 0) / q.length, x0 = g(P, 0), y0 = g(P, 1), A = [], l = []; P.forEach(([x, y], i) => { A.push([x - x0, -(y - y0), 1, 0], [y - y0, x - x0, 0, 1]); l.push(...Q[i]); }); const r = M.minimos(A, l, l.map(() => 1)); if (!r) return null; const [a, b, c, d] = r.x; return { ...r, a, b, c: c - a * x0 + b * y0, d: d - b * x0 - a * y0, k: Math.hypot(a, b), giro: Math.atan2(b, a) / R, f: ([x, y]) => [a * (x - x0) - b * (y - y0) + c, b * (x - x0) + a * (y - y0) + d] }; };
  M.afin = (P, Q) => { const g = (j) => P.reduce((s, p) => s + p[j], 0) / P.length, x0 = g(0), y0 = g(1), A = P.map(([x, y]) => [x - x0, y - y0, 1]), r = [0, 1].map((j) => M.minimos(A, Q.map((q) => q[j]), Q.map(() => 1))); if (!r[0]) return null; return { v: P.flatMap((_, i) => [r[0].v[i], r[1].v[i]]), gl: 2 * P.length - 6, vpv: r[0].vpv + r[1].vpv, f: ([x, y]) => r.map((q) => q.x[0] * (x - x0) + q.x[1] * (y - y0) + q.x[2]) }; };
  /** Variograma esférico. */
  M.esferico = (h, pep, mes, alc) => (h <= 0 ? 0 : h >= alc ? mes : pep + (mes - pep) * (1.5 * (h / alc) - 0.5 * (h / alc) ** 3));
  /** Kriging ordinario: prepara la matriz una vez y devuelve f(x, y) → { z, s, w }. pts = [[x, y, z], …]. */
  M.kriging = (pts, pep, mes, alc) => { const n = pts.length, g = (a, b) => M.esferico(Math.hypot(a[0] - b[0], a[1] - b[1]), pep, mes, alc), I = M.inversa([...pts.map((a) => [...pts.map((b) => g(a, b)), 1]), [...pts.map(() => 1), 0]]); return (x, y) => { const b = [...pts.map((p) => g(p, [x, y])), 1], w = I.map((f) => f.reduce((s, q, i) => s + q * b[i], 0)); return { z: pts.reduce((s, p, i) => s + p[2] * w[i], 0), s: Math.sqrt(Math.max(0, w.reduce((s, q, i) => s + q * b[i], 0))), w: w.slice(0, n) }; }; };
  M.idw = (pts, p) => (x, y) => { let s = 0, t = 0; for (const q of pts) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < 1e-9) return q[2]; const w = d ** -p; s += w * q[2]; t += w; } return s / t; };
  M.thiessen = (pts) => (x, y) => pts.reduce((a, q) => { const d = Math.hypot(q[0] - x, q[1] - y); return d < a[0] ? [d, q[2]] : a; }, [Infinity, 0])[1];
  /** Error de validación cruzada: se quita cada punto y se estima con los demás. */
  M.cruzada = (pts, f) => Math.sqrt(pts.reduce((s, p, i) => s + (f(pts.filter((_, j) => j !== i))(p[0], p[1]) - p[2]) ** 2, 0) / pts.length);
  /** Orden de Strahler de las celdas de cauce, número de segmentos y longitud por orden. */
  M.strahler = (z, dir, es, celda) => {
    const o = z.map((f) => f.map(() => 0)), cel = [], ent = z.map((f) => f.map(() => [])), N = {}, L = {}; z.forEach((f, r) => f.forEach((h, c) => { if (es(r, c)) cel.push([h, r, c]); })); cel.sort((a, b) => b[0] - a[0]);
    for (const [, r, c] of cel) { const e = ent[r][c], m = Math.max(0, ...e), w = !e.length ? 1 : e.filter((x) => x === m).length > 1 ? m + 1 : m; o[r][c] = w; if (!e.includes(w)) N[w] = (N[w] || 0) + 1; const k = dir[r][c]; if (k >= 0) { const [a, b] = M.VEC[k]; if (es(r + a, c + b)) { ent[r + a][c + b].push(w); L[w] = (L[w] || 0) + celda * (a && b ? Math.SQRT2 : 1); } } }
    return { o, N, L, max: Math.max(0, ...Object.keys(N).map(Number)) };
  };
  /** Lluvia efectiva del SCS, mm. */
  M.scs = (P, CN) => { const S = 25400 / CN - 254, Ia = 0.2 * S; return { S, Ia, Pe: P > Ia ? (P - Ia) ** 2 / (P + 0.8 * S) : 0 }; };
  M.kirpich = (L, S) => 0.01947 * L ** 0.77 * S ** -0.385; // L en m, S en m/m, resultado en minutos
  M.kappa = (a, b, c, d) => { const n = a + b + c + d, po = (a + d) / n, pe = ((a + b) * (a + c) + (c + d) * (b + d)) / (n * n); return pe >= 1 ? 1 : (po - pe) / (1 - pe); };
})(typeof window !== 'undefined' ? window : globalThis);
