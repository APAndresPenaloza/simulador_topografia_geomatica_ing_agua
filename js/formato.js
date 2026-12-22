/* Números y textos en español: coma decimal y punto de miles. Para cambiar la convención basta con editar DEC y MIL. */
(function (G) {
  'use strict';
  const TOPO = (G.TOPO = G.TOPO || {});
  const DEC = ',', MIL = '.';
  const SUPS = { '-': '⁻', '+': '⁺', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const DSUB = '₀₁₂₃₄₅₆₇₈₉', DSUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  /** num(1234.5, 1) → «1.234,5». */
  function num(x, d = 2) {
    if (x === null || x === undefined || Number.isNaN(x)) return '—';
    if (!isFinite(x)) return x > 0 ? '∞' : '−∞';
    const [e, f] = Math.abs(x).toFixed(d).split('.'), cero = Number(Math.abs(x).toFixed(d)) === 0;
    return (x < 0 && !cero ? '−' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, MIL) + (f ? DEC + f : '');
  }
  const sup = (n) => String(n).split('').map((c) => SUPS[c]).join('');
  /** cien(0.00012) → «1,2 × 10⁻⁴». */
  function cien(x, d = 2) {
    if (!x) return '0'; if (!isFinite(x)) return num(x);
    let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e; if (Math.abs(Number(m.toFixed(d))) >= 10) { m /= 10; e++; }
    return `${num(m, d).replace(new RegExp(`(\\${DEC}\\d*?)0+$`), '$1').replace(new RegExp(`\\${DEC}$`), '')} × 10${sup(e)}`;
  }
  /** util(x): las cifras que sirven según el tamaño, sin ceros sobrantes. */
  function util(x, cifras = 3) {
    if (typeof x === 'string') return x;
    if (x === null || x === undefined || !isFinite(x)) return num(x);
    const a = Math.abs(x); if (a < 1e-12) return '0';
    if (a < 1e-3 || a >= 1e7) return cien(x, cifras - 1);
    const d = Math.max(0, cifras - 1 - Math.floor(Math.log10(a))), s = num(x, Math.min(d, 6));
    return s.includes(DEC) ? s.replace(/0+$/, '').replace(new RegExp(`\\${DEC}$`), '') : s;
  }
  /** Lecturas posibles de lo que se escribe: coma o punto decimal, miles, 1,5e-4 y 1,5×10^-4. «1.200» puede ser 1200 o 1,2. */
  function lecturas(t) {
    let s = String(t ?? '').trim().replace(/\s/g, '').replace(/[−–]/g, '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^' + [...m].map((c) => (c === '⁻' ? '-' : c === '⁺' ? '' : DSUP.indexOf(c))).join('')), k = 0;
    const m = s.match(/^(.*?)(?:e|E|[x×*·]10\^?)([+-]?\d+)$/), out = []; if (m) { s = m[1] || '1'; k = Number(m[2]); }
    const pon = (x) => { if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(x)) { const n = Number(x) * 10 ** k; if (!out.includes(n)) out.push(n); } };
    if (s.includes(',') && s.includes('.')) pon(s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''));
    else if (s.includes(',')) { pon(s.replace(',', '.')); if (/^[+-]?[1-9]\d{0,2}(,\d{3})+$/.test(s)) pon(s.replace(/,/g, '')); }
    else { if (/^[+-]?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) pon(s.replace(/\./g, '')); pon(s); }
    return out;
  }
  /** leer(texto, {min, max}): la lectura que cabe en el intervalo; sin intervalo, la de la convención en español. NaN si no es un número. */
  const leer = (t, c) => { const l = lecturas(t), d = c ? l.filter((x) => x >= c.min && x <= c.max) : l; return d.length ? d[0] : l.length ? l[0] : NaN; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** Pasa x₀ y x² a subíndices y superíndices de HTML. */
  const rico = (s) => String(s ?? '').replace(/([A-Za-z₀-₉])–(?=[A-Z])/g, '$1–\u2060').replace(/(\d) (?=%|°C|mg\/|g\b|mL\b|L\b|kJ\b|km\b)/g, '$1\u00a0').replace(/[₀-₉]+/g, (m) => `<sub>${[...m].map((c) => DSUB.indexOf(c)).join('')}</sub>`).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (m) => `<sup>${[...m].map((c) => (c === '⁺' ? '+' : c === '⁻' ? '−' : DSUP.indexOf(c))).join('')}</sup>`);
  const plano = (s) => String(s ?? '').replace(/<\/span><span data-d>/g, ')/(').replace(/<span class="frac"><span data-n>/g, '(').replace(/<\/span><\/span>/g, ')').replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '');
  /** cuantos(1, 'protón', 'protones') → «1 protón». */
  const cuantos = (n, uno, varios) => `${num(n, 0)} ${n === 1 ? uno : varios}`;
  /** Respuesta de un reto con las cifras que pide su tolerancia. */
  const resp = (x) => { if (x.tol !== 0 || !x.abs) return util(x.r, 5); const s = num(x.r, Math.max(0, Math.ceil(-Math.log10(x.abs) - 1e-9))); return s.includes(DEC) ? s.replace(/0+$/, '').replace(new RegExp(`\\${DEC}$`), '') : s; };
  TOPO.formato = { resp, num, util, cien, leer, lecturas, esc, rico, plano, sup, cuantos };
})(typeof window !== 'undefined' ? window : globalThis);
