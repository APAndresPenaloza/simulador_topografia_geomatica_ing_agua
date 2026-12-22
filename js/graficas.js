/* Gráficas en SVG sin dependencias: líneas y barras, con cursor, punto actual, bandas y valores de referencia.
   TOPO.grafica(contenedor, spec) dibuja y se ajusta al ancho. */
(function (G) {
  'use strict';
  const TOPO = (G.TOPO = G.TOPO || {});
  const NS = 'http://www.w3.org/2000/svg';
  const F = () => TOPO.formato;
  const el = (n, a = {}, t) => { const e = document.createElementNS(NS, n); for (const k in a) if (a[k] !== undefined) e.setAttribute(k, a[k]); if (t !== undefined) textoSVG(e, t); return e; };
  // Convierte ₂ y ²⁺ en subíndices y superíndices de verdad.
  function textoSVG(e, t) {
    let dy = 0;
    for (const m of String(t).matchAll(/([₀-₉]+)|([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)|([^₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)/g)) {
      const s = document.createElementNS(NS, 'tspan'), obj = m[1] ? 0.25 : m[2] ? -0.38 : 0;
      s.textContent = m[1] ? [...m[1]].map((c) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).join('') : m[2] ? [...m[2]].map((c) => (c === '⁺' ? '+' : c === '⁻' ? '−' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join('') : m[3];
      if (obj) s.setAttribute('font-size', '0.74em');
      if (obj !== dy) s.setAttribute('dy', ((obj - dy) * (obj ? 1 : 0.74)).toFixed(3) + 'em');
      dy = obj; e.appendChild(s);
    }
  }
  function marcas(a, b, n, fijo) {
    const r = (b - a) / Math.max(1, n), p = 10 ** Math.floor(Math.log10(r)), k = r / p, paso = fijo || p * (k < 1.5 ? 1 : k < 3.2 ? 2 : k < 7 ? 5 : 10), out = [];
    for (let x = Math.ceil(a / paso - 1e-9) * paso; x <= b + paso * 1e-9; x += paso) out.push(Math.abs(x) < paso * 1e-9 ? 0 : x);
    return { v: out, d: Math.max(0, -Math.floor(Math.log10(paso) + 1e-9)) };
  }
  const interp = (p, x) => { if (!p.length || x < p[0][0] - 1e-9 || x > p[p.length - 1][0] + 1e-9) return null; let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const [a, u] = p[i - 1], [b, v] = p[i] || p[i - 1]; if (u === null || v === null) return null; return b === a ? v : u + ((v - u) * (x - a)) / (b - a); };

  function grafica(cont, spec) {
    cont._spec = spec;
    if (!cont._ro) { cont._ro = new ResizeObserver(() => { if (Math.abs((cont._w || 0) - cont.clientWidth) > 1) pintar(cont); }); cont._ro.observe(cont); }
    pintar(cont);
  }
  function pintar(cont) {
    const S = cont._spec, W = (cont._w = cont.clientWidth); if (!S || !W) return;
    cont.replaceChildren();
    const varias = S.series.filter((s) => s.nombre).length > 1;
    if (varias) {
      const l = document.createElement('div'); l.className = 'gr-leyenda';
      S.series.filter((s) => s.nombre).forEach((s) => { const i = document.createElement('span'); i.innerHTML = `<i class="c${s.color || 1}${s.guion ? ' guion' : ''}"></i><em>${F().rico(s.nombre)}</em>`; l.appendChild(i); });
      cont.appendChild(l);
    }
    const H = S.alto || Math.max(230, Math.min(330, W * 0.46)), svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': F().plano(S.titulo || '') });
    cont.appendChild(svg);
    const caja = document.createElement('div'); caja.className = 'gr-nota'; caja.hidden = true; cont.appendChild(caja);
    (S.tipo === 'barras' ? barras : lineas)(S, svg, W, H, caja);
  }

  function ejes(S, svg, W, H, y0, y1, ml, mr, mt, mb) {
    const ny = marcas(y0, y1, H > 260 ? 5 : 4), Y = (v) => mt + (H - mt - mb) * (1 - (v - y0) / (y1 - y0));
    ny.v.forEach((v) => { svg.appendChild(el('line', { x1: ml, x2: W - mr, y1: Y(v), y2: Y(v), class: v === 0 ? 'gr-eje' : 'gr-malla' })); svg.appendChild(el('text', { x: ml - 7, y: Y(v) + 4, 'text-anchor': 'end', class: 'gr-marca' }, F().num(v, ny.d))); });
    if (S.ejeY) svg.appendChild(el('text', { x: 2, y: 12, class: 'gr-titulo-eje' }, S.ejeY.et + (S.ejeY.un ? `, ${S.ejeY.un}` : '')));
    return Y;
  }
  const margenIzq = (y0, y1) => { const m = marcas(y0, y1, 5); return 13 + Math.max(...m.v.map((v) => F().num(v, m.d).length)) * 7.2; };

  function lineas(S, svg, W, H, caja) {
    const xs = S.series.flatMap((s) => s.puntos.map((p) => p[0])), ys = S.series.flatMap((s) => s.puntos.map((p) => p[1])).concat((S.refs || []).filter((r) => r.y !== undefined && !r.fuera).map((r) => r.y), (S.puntos || []).map((p) => p.y)).filter(Number.isFinite);
    let x0 = S.ejeX.min ?? Math.min(...xs), x1 = S.ejeX.max ?? Math.max(...xs); if (!(x1 > x0)) x1 = x0 + 1;
    let y0 = S.ejeY.min ?? Math.min(0, ...ys), y1 = S.ejeY.max ?? Math.max(...ys) * 1.08; if (!(y1 > y0)) y1 = y0 + 1;
    const ml = margenIzq(y0, y1), mr = 14, mt = 24, mb = 42, X = (v) => ml + ((W - ml - mr) * (v - x0)) / (x1 - x0), Y0 = (g) => ejes(S, g, W, H, y0, y1, ml, mr, mt, mb);
    const cl = 'r' + Math.random().toString(36).slice(2, 8), def = el('clipPath', { id: cl }); def.appendChild(el('rect', { x: ml, y: mt - 6, width: W - ml - mr, height: H - mt - mb + 12 })); svg.appendChild(def);
    const fondo = el('g', { 'clip-path': `url(#${cl})` }); svg.appendChild(fondo);
    const Y = Y0(svg);
    (S.bandas || []).forEach((b) => {
      const a = b.x0 !== undefined ? { x: X(Math.max(x0, b.x0)), width: Math.max(0, X(Math.min(x1, b.x1)) - X(Math.max(x0, b.x0))), y: mt, height: H - mt - mb } : { x: ml, width: W - ml - mr, y: Y(Math.min(y1, b.y1)), height: Math.max(0, Y(Math.max(y0, b.y0)) - Y(Math.min(y1, b.y1))) };
      fondo.appendChild(el('rect', { ...a, class: 'gr-banda ' + (b.tono || 'ok') }));
      if (b.et && a.width > b.et.length * 5.6) svg.appendChild(el('text', { x: b.izq ? a.x + 6 : a.x + a.width / 2, y: (b.x0 !== undefined ? mt + 13 : a.y + 14), 'text-anchor': b.izq ? 'start' : 'middle', class: 'gr-etq' }, b.et));
    });
    const mx = marcas(x0, x1, Math.max(3, Math.min(8, Math.floor(W / 85))), S.ejeX.paso);
    mx.v.forEach((v) => { svg.appendChild(el('line', { x1: X(v), x2: X(v), y1: H - mb, y2: H - mb + 4, class: 'gr-eje' })); svg.appendChild(el('text', { x: X(v), y: H - mb + 18, 'text-anchor': 'middle', class: 'gr-marca' }, F().num(v, mx.d))); });
    svg.appendChild(el('text', { x: (ml + W - mr) / 2, y: H - 5, 'text-anchor': 'middle', class: 'gr-titulo-eje' }, S.ejeX.et + (S.ejeX.un ? `, ${S.ejeX.un}` : '')));
    const datos = el('g', { 'clip-path': `url(#${cl})` }); svg.appendChild(datos);
    (S.refs || []).forEach((r) => {
      if (r.y !== undefined) { if (r.y < y0 || r.y > y1) return; datos.appendChild(el('line', { x1: ml, x2: W - mr, y1: Y(r.y), y2: Y(r.y), class: 'gr-ref' })); svg.appendChild(el('text', { x: r.izq ? ml + 6 : W - mr - 2, y: Y(r.y) - 5, 'text-anchor': r.izq ? 'start' : 'end', class: 'gr-etq' }, r.et)); }
      else { if (r.x < x0 || r.x > x1) return; datos.appendChild(el('line', { x1: X(r.x), x2: X(r.x), y1: mt, y2: H - mb, class: 'gr-ref' })); const der = X(r.x) > W * 0.62; svg.appendChild(el('text', { x: X(r.x) + (der ? -5 : 5), y: r.alto !== undefined ? mt + (H - mt - mb) * r.alto : mt + 11 + 14 * (r.fila || 0), 'text-anchor': der ? 'end' : 'start', class: 'gr-etq' }, r.et)); }
    });
    S.series.forEach((s) => {
      const p = s.puntos.filter((q) => Number.isFinite(q[1])), corte = new Set(); if (!p.length) return; { let j = 0; s.puntos.forEach((q) => { if (Number.isFinite(q[1])) j++; else corte.add(j); }); } // un null corta la línea
      const d = p.map((q, i) => (i && !corte.has(i) ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), q[1]))).toFixed(1)).join('');
      if (s.area) datos.appendChild(el('path', { d: d + `L${X(p[p.length - 1][0])} ${Y(Math.max(y0, 0))}L${X(p[0][0])} ${Y(Math.max(y0, 0))}Z`, class: `gr-area c${s.color || 1}` }));
      datos.appendChild(el('path', { d, class: `gr-linea c${s.color || 1}${s.guion ? ' guion' : ''}` }));
    });
    (S.puntos || []).forEach((q) => {
      if (!(q.x >= x0 - 1e-9 && q.x <= x1 + 1e-9) || !Number.isFinite(q.y)) return;
      const cy = Y(Math.max(y0, Math.min(y1, q.y)));
      svg.appendChild(el('circle', { cx: X(q.x), cy, r: 6, class: 'gr-punto' + (q.hueco ? ' hueco' : q.fijo ? ' fijo' : '') }));
      if (q.et) { const der = X(q.x) > W * 0.6, arriba = cy > mt + 30; svg.appendChild(el('text', { x: X(q.x) + (der ? -10 : 10), y: cy + (arriba ? -9 : 20), 'text-anchor': der ? 'end' : 'start', class: 'gr-actual' }, q.et)); }
    });
    if (S.param) return; // curva que no es función de x: no hay una sola lectura por x
    // Cursor: lee todas las series en la misma x.
    const guia = el('line', { y1: mt, y2: H - mb, class: 'gr-guia', visibility: 'hidden' }), zona = el('rect', { x: ml, y: mt, width: W - ml - mr, height: H - mt - mb, fill: 'transparent' });
    svg.append(guia, zona);
    const mover = (ev) => {
      const r = svg.getBoundingClientRect(), px = Math.max(ml, Math.min(W - mr, ev.clientX - r.left)), x = x0 + ((px - ml) / (W - ml - mr)) * (x1 - x0);
      guia.setAttribute('x1', px); guia.setAttribute('x2', px); guia.setAttribute('visibility', 'visible');
      caja.innerHTML = `<b>${F().rico(S.ejeX.et)} ${F().util(x)} ${F().rico(S.ejeX.un || '')}</b>` + S.series.map((s) => { const v = s.nombre ? interp(s.puntos, x) : null; return v === null ? '' : `<span><i class="c${s.color || 1}"></i><em>${F().rico(s.corto || s.nombre)}: ${F().rico(F().util(v))}</em></span>`; }).join('');
      caja.hidden = false; const w = caja.offsetWidth; caja.style.left = Math.max(0, Math.min(W - w, px > W / 2 ? px - w - 12 : px + 12)) + 'px'; caja.style.top = svg.offsetTop + mt + 6 + 'px';
    };
    const salir = () => { caja.hidden = true; guia.setAttribute('visibility', 'hidden'); };
    zona.addEventListener('pointermove', mover); zona.addEventListener('pointerdown', mover); zona.addEventListener('pointerleave', salir);
  }

  function barras(S, svg, W, H, caja) {
    const n = S.cats.length, tot = S.cats.map((_, i) => S.series.reduce((a, s) => (S.apilado ? a + Math.max(0, s.valores[i] || 0) : Math.max(a, s.valores[i] || 0)), 0));
    const y0 = S.ejeY.min ?? Math.min(0, ...S.series.flatMap((s) => s.valores)), y1 = S.ejeY.max ?? (Math.max(...tot, ...(S.refs || []).map((r) => r.y)) * 1.14 || 1);
    // Si los nombres no caben uno al lado del otro, se inclinan.
    const ml = margenIzq(y0, y1), mr = 10, mt = 24, paso = (W - ml - mr) / n, largo = Math.max(...S.cats.map((c) => F().plano(c).length)) * 7, gira = largo > paso - 4, mb = gira ? Math.min(92, 22 + largo * 0.66) : 40, Y = ejes(S, svg, W, H, y0, y1, ml, mr, mt, mb), m = S.apilado ? 1 : S.series.length;
    const an = Math.min(S.apilado ? 64 : 26, (paso * 0.74) / m), cifras = [];
    S.cats.forEach((c, i) => {
      const cx = ml + paso * (i + 0.5); let base = 0;
      svg.appendChild(el('text', gira ? { transform: `translate(${cx + 4} ${H - mb + 14}) rotate(-40)`, 'text-anchor': 'end', class: 'gr-cat' } : { x: cx, y: H - mb + 18, 'text-anchor': 'middle', class: 'gr-cat' }, c));
      S.series.forEach((s, j) => {
        const v = s.valores[i]; if (!Number.isFinite(v)) return;
        const x = S.apilado ? cx - an / 2 : cx - (an * m + 2 * (m - 1)) / 2 + j * (an + 2), a = Y(S.apilado ? base + v : Math.max(v, 0)), b = Y(S.apilado ? base : Math.min(v, 0)); base += S.apilado ? v : 0;
        const h = Math.max(0, b - a - (S.apilado ? 2 : 0)), r = Math.min(4, h, an / 2);
        const g = el('path', { d: `M${x} ${b - (S.apilado ? 2 : 0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${an - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`, class: `gr-barra c${(s.colores && s.colores[i]) || s.color || 1}`, tabindex: 0 });
        svg.appendChild(g);
        if (!S.apilado && an > 13 && v) cifras.push(el('text', { x: x + an / 2, y: a - 5, 'text-anchor': 'middle', class: 'gr-cifra' }, F().util(v)));
        const ver = () => { caja.innerHTML = `<b>${F().rico(c)}</b><span><i class="c${(s.colores && s.colores[i]) || s.color || 1}"></i><em>${F().rico(s.nombre)}: ${F().rico(F().util(v))} ${F().rico(S.ejeY.un || '')}</em></span>`; caja.hidden = false; caja.style.left = Math.max(0, Math.min(W - caja.offsetWidth, cx - caja.offsetWidth / 2)) + 'px'; caja.style.top = Math.max(0, svg.offsetTop + a - caja.offsetHeight - 8) + 'px'; };
        g.addEventListener('pointerenter', ver); g.addEventListener('focus', ver); g.addEventListener('pointerleave', () => { caja.hidden = true; }); g.addEventListener('blur', () => { caja.hidden = true; });
      });
    });
    (S.refs || []).forEach((r) => { svg.appendChild(el('line', { x1: ml, x2: W - mr, y1: Y(r.y), y2: Y(r.y), class: 'gr-ref' })); svg.appendChild(el('text', { x: W - mr - 2, y: Y(r.y) - 5, 'text-anchor': 'end', class: 'gr-etq' }, r.et)); });
    svg.append(...cifras);
  }
  /** Filas para «Ver datos», copiar y CSV. */
  grafica.tabla = (S) => {
    if (S.param) return [[S.ejeX.et, S.ejeY.et]].concat(S.series[0].puntos.filter((_, i) => i % 8 === 0));
    if (S.tipo === 'barras') return [[''].concat(S.series.map((s) => s.nombre + (S.ejeY.un ? ` (${S.ejeY.un})` : '')))].concat(S.cats.map((c, i) => [c, ...S.series.map((s) => s.valores[i])]));
    const p = S.series.reduce((a, s) => (s.puntos.length > a.length ? s.puntos : a), []), k = Math.max(1, Math.ceil(p.length / 24));
    return [[S.ejeX.et + (S.ejeX.un ? ` (${S.ejeX.un})` : ''), ...S.series.filter((s) => s.nombre).map((s) => s.nombre)]].concat(p.filter((_, i) => i % k === 0 || i === p.length - 1).map(([x]) => [x, ...S.series.filter((s) => s.nombre).map((s) => interp(s.puntos, x))]));
  };
  TOPO.grafica = grafica;
})(typeof window !== 'undefined' ? window : globalThis);
