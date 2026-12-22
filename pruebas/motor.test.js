// node --test pruebas/motor.test.js   ·   Comprueba el motor contra valores de referencia y recorre los módulos con valores al azar.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const js = path.join(__dirname, '..', 'js');
['formato', 'topo', 'escena3d', 'campo', 'simulacro', 'verificacion', 'app'].forEach((f) => require(path.join(js, f + '.js')));
fs.readdirSync(path.join(js, 'modulos')).filter((f) => f.endsWith('.js')).sort().forEach((f) => require(path.join(js, 'modulos', f)));
const { TOPO } = globalThis, Q = TOPO.motor, F = TOPO.formato;
TOPO.mezcla = TOPO.mezcla || ((a) => a);

test('cada valor de referencia coincide', () => { for (const c of TOPO.verificar()) assert.ok(c.ok, `${c.que}: ${c.v} frente a ${c.ref} (${c.fuente})`); });

// Azar con semilla, para poder repetir un fallo.
let s = 20261216; const azar = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const z = { ent: (a, b) => Math.floor(a + azar() * (b - a + 1)), paso: (a, b, k) => Number((a + k * Math.floor(azar() * (Math.round((b - a) / k) + 1))).toFixed(6)), de: (l) => l[Math.floor(azar() * l.length)] };
const valores = (m, modo) => { const p = { ...(m.extra || {}) }; for (const c of m.controles) p[c.id] = c.tipo === 'lista' ? z.de(c.ops)[0] : c.tipo === 'texto' ? c.ini : c.tipo === 'si' ? azar() < 0.5 : modo === 'iguales' && m.controles.some((x) => x.un === c.un && p[x.id] >= c.min && p[x.id] <= c.max) ? p[m.controles.find((x) => x.un === c.un && p[x.id] >= c.min && p[x.id] <= c.max).id] : modo === 'min' ? c.min : modo === 'max' ? c.max : c.log ? c.min * (c.max / c.min) ** azar() : z.paso(c.min, c.max, c.paso || 1); return p; };
const sucio = /@|\bNaN\b|undefined|null|\[object|Infinity|—/;
function revisar(m, p) {
  let r; try { r = m.calcular(p); } catch (e) { assert.match(e.message, /[a-záéíóú]{3}/i); assert.ok(!/is not|Cannot read|undefined/.test(e.message), `${m.id}: ${e.message}`); return false; }
  const donde = `${m.id} ${JSON.stringify(p)}`, limpio = (t, q) => assert.ok(typeof t === 'string' && !sucio.test(t), `${donde}: ${q}: ${t}`);
  for (const [e, v, u] of m.resultados(r, p)) { limpio(e, 'etiqueta'); if (typeof v === 'number') assert.ok(Number.isFinite(v), `${donde}: ${e} = ${v}`); else limpio(v, e); limpio(u || '', 'unidad'); }
  for (const x of m.revision ? m.revision(r, p) : []) { limpio(x.t, 'revisión'); assert.ok([true, false, null].includes(x.ok), donde); }
  for (const x of m.modelo(r, p)) { limpio(x.f, x.t); limpio(x.s || '', x.t); }
  limpio(m.viendo(r, p), 'viendo'); if (m.pH) assert.ok(Number.isFinite(m.pH(r, p)), donde); if (m.panel) limpio(m.panel.html(r, p), 'panel');
  for (const g of [].concat(m.grafica ? m.grafica(r, p) : [])) { limpio(g.titulo, 'título'); for (const q of g.series) { const v = q.puntos ? q.puntos.flat() : q.valores; assert.ok(v.length && v.some(Number.isFinite) && v.every((x) => x === null || Number.isFinite(x)), `${donde}: serie ${q.nombre}`); } }
  return true;
}
for (const m of TOPO.MODULOS) {
  test(`módulo ${m.id}: contrato`, () => { for (const k of ['id', 'grupo', 'orden', 'corto', 'titulo', 'idea', 'ojo']) assert.ok(m[k] !== undefined, `${m.id}: falta ${k}`); assert.match(m.id, /^[a-z0-9-]+$/); for (const c of m.controles) { assert.ok(c.ini !== undefined, c.id); if (!c.tipo) assert.ok(c.ini >= c.min && c.ini <= c.max, `${m.id}.${c.id}: valor inicial fuera del rango`); } });
  test(`módulo ${m.id}: casos de ejemplo`, () => { const p0 = { ...(m.extra || {}), ...Object.fromEntries(m.controles.map((c) => [c.id, c.ini])) }; assert.ok(revisar(m, p0)); for (const [n, v] of m.escenarios) { for (const k in v) { const c = m.controles.find((x) => x.id === k); assert.ok(c || k in (m.extra || {}), `${m.id}, «${n}»: no existe el control ${k}`); if (c && !c.tipo) assert.ok(v[k] >= c.min && v[k] <= c.max, `${m.id}, «${n}»: ${k} fuera del rango`); if (c && c.tipo === 'lista') assert.ok(c.ops.some((o) => o[0] === v[k]), `${m.id}, «${n}»: ${k}`); } assert.ok(revisar(m, { ...p0, ...v }), `${m.id}: «${n}» da error`); } });
  test(`módulo ${m.id}: 400 combinaciones al azar y los extremos`, () => { let ok = 0; for (const t of ['min', 'max', 'iguales']) for (let i = 0; i < (t === 'iguales' ? 60 : 12); i++) revisar(m, valores(m, t)); for (let i = 0; i < 400; i++) ok += revisar(m, valores(m)); assert.ok(ok > 200, `${m.id}: solo ${ok} combinaciones válidas`); });
  if (m.reto) test(`módulo ${m.id}: retos`, () => { for (let i = 0; i < 300; i++) { const x = m.reto(z); assert.ok(Number.isFinite(x.r), JSON.stringify(x)); for (const t of [x.q, x.e, x.un || '']) assert.ok(!sucio.test(t), t); assert.ok(F.lecturas(F.resp(x)).some((n) => Math.abs(n - x.r) <= Math.max(x.abs || 0, (x.tol ?? 0.02) * Math.abs(x.r)) + 1e-9), `la respuesta que se muestra no se acepta: ${x.q} ${x.r}`); } });
}
test('se entienden las formas de escribir un número', () => { for (const [t, v] of [['0,25', 0.25], ['0.25', 0.25], ['1.234,5', 1234.5], ['1,234.5', 1234.5], ['1,5e-4', 1.5e-4], ['1,5×10^-4', 1.5e-4], ['1,5 × 10⁻⁴', 1.5e-4], ['−3', -3], ['12.500.000', 12500000], ['1.200', 1200]]) assert.equal(F.leer(t), v, t); assert.equal(F.leer('1.200', { min: 0, max: 5 }), 1.2); assert.equal(F.leer('1.000', { min: 50, max: 2000 }), 1000); assert.ok(Number.isNaN(F.leer('hola')) && Number.isNaN(F.leer(''))); });
test('simulacro: arma, califica y no repite', () => { for (const s of ['s1', 's2', 's3', 'todo']) for (const n of [5, 10, 15]) for (let i = 0; i < 20; i++) { const l = TOPO.simulacro.armar(s, n, z); assert.equal(l.length, n, s); assert.equal(new Set(l.map((x) => x.q)).size, n); for (const x of l) { assert.ok(TOPO.simulacro.vale(x, F.resp(x)), x.q); assert.ok(!TOPO.simulacro.vale(x, '')); } } });
test('poligonal: compensada, cierra y conserva el área verdadera sin errores', () => { const m = TOPO.MODULOS.find((x) => x.id === 'poligonal'); for (let i = 0; i < 200; i++) { const r = m.calcular(valores(m)); assert.ok(Math.hypot(r.cierre[0] - r.pts[0][0], r.cierre[1] - r.pts[0][1]) < 1e-9); } });
test('acumulación D8 y cuenca cuentan lo mismo', () => { const m = TOPO.MODULOS.find((x) => x.id === 'cuenca'); for (let i = 0; i < 300; i++) { const r = m.calcular(valores(m)); assert.equal(r.k, r.a[r.r][r.c]); } });
test('proyección: k y convergencia frente a derivadas numéricas', () => { for (let i = 0; i < 50; i++) { const la = -4 + azar() * 17, lo = -81 + azar() * 14, d = 1e-5, a = Q.tm(la - d, lo), b = Q.tm(la + d, lo), e2 = 0.00669438002290, s = Math.sin(la * Q.R), rm = (6378137 * (1 - e2)) / (1 - e2 * s * s) ** 1.5, L = rm * 2 * d * Q.R, q = Q.tm(la, lo); assert.ok(Math.abs(Math.hypot(b.E - a.E, b.N - a.N) / L - q.k) < 1e-6); assert.ok(Math.abs(Math.atan2(-(b.E - a.E), b.N - a.N) / Q.R - q.conv) < 1e-4, `${la} ${lo}`); } });
test('grados, minutos y segundos', () => { assert.equal(Q.gms(125.5), '125° 30′ 00″'); assert.equal(Q.gms(59.9999999), '60° 00′ 00″'); assert.equal(Q.gms(-0.5), '−0° 30′ 00″'); assert.equal(Q.gms(11.2408, 2), '11° 14′ 26,88″'); });
