/* Página del simulador: módulos, controles, resultados, gráficas, retos, verificación e informe.
   Un módulo se agrega con TOPO.modulo({...}) en js/modulos y su etiqueta <script> en index.html. */
(function (G) {
  'use strict';
  const TOPO = (G.TOPO = G.TOPO || {}), F = TOPO.formato, { rico, esc, util, num } = F;
  TOPO.MODULOS = [];
  TOPO.modulo = (m) => { TOPO.MODULOS = TOPO.MODULOS.filter((x) => x.id !== m.id).concat([m]); (m.casos || []).forEach((c) => TOPO.CASOS.push({ grupo: 'modulo', ...c })); };
  if (typeof document === 'undefined') return; // en node solo se registran los módulos
  const $ = (id) => document.getElementById(id), CLAVE = 'topo-lab-1' + location.pathname.replace(/index\.html$/, ''); // aparte por página: dos laboratorios en el mismo sitio no se mezclan
  const GRUPOS = [['s1', 'Seguimiento 1'], ['s2', 'Seguimiento 2'], ['s3', 'Seguimiento 3'], ['comp', 'Complementarios (fuera del programa)']];
  const embebido = (() => { try { return G.self !== G.top; } catch (e) { return true; } })();
  let M = null, p = {}, r = null, hay3d = false, pend = 0, guardado = {}, spec = [], retoAct = null;
  try { guardado = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { /* sin almacenamiento */ }
  const guardar = () => { guardado.id = M ? M.id : guardado.id; guardado.p = { ...guardado.p, ...(M ? { [M.id]: p } : {}) }; try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) { /* sin almacenamiento */ } };
  const ini = (m) => Object.fromEntries(m.controles.map((c) => [c.id, c.ini]));
  const limpio = (m, q) => { const o = ini(m); for (const c of m.controles) if (q && q[c.id] !== undefined) { const v = q[c.id]; if (c.tipo === 'lista') { if (c.ops.some((x) => String(x[0]) === String(v))) o[c.id] = c.ops.find((x) => String(x[0]) === String(v))[0]; } else if (c.tipo === 'texto') o[c.id] = String(v).slice(0, 200); else if (c.tipo === 'si') o[c.id] = v === true || v === 'true' || v === '1'; else { const n = Number(v); if (isFinite(n)) o[c.id] = Math.min(c.max, Math.max(c.min, n)); } } for (const k in q || {}) if (!(k in o) && m.extra && k in m.extra) o[k] = q[k]; return { ...(m.extra || {}), ...o }; };

  // ---------------------------------------------------------------- Arranque y navegación
  TOPO.abrir = () => {
    const P = TOPO.PROYECTO || {}; TOPO.MODULOS.sort((a, b) => a.orden - b.orden);
    document.title = P.titulo; $('marca').textContent = $('marca-movil').textContent = P.titulo; $('curso').textContent = [P.curso, P.institucion].filter(Boolean).join(', ');
    const grupos = GRUPOS.map(([g, t]) => [t, TOPO.MODULOS.filter((m) => m.grupo === g)]).filter((x) => x[1].length);
    $('lista').innerHTML = grupos.map(([t, ms]) => `<h2>${t}</h2><ul>${ms.map((m) => `<li><a href="#${m.id}" data-id="${m.id}"><span>${m.unidad || ''}</span><div>${rico(m.corto)}${m.av ? '<i class="av" title="Avanzado"></i><b class="oculto"> (avanzado)</b>' : ''}</div></a></li>`).join('')}</ul>`).join('') + '<ul class="extra"><li><a href="#simulacro" data-id="simulacro"><span></span>Simulacro de examen</a></li>' + (P.examen ? `<li><a href="${P.examen}" target="_blank" rel="noopener"><span></span>Examen por seguimientos ↗</a></li>` : '') + '<li><a href="#verificacion" data-id="verificacion"><span></span>Verificación</a></li></ul>';
    $('elegir').innerHTML = grupos.map(([t, ms]) => `<optgroup label="${t}">${ms.map((m) => `<option value="${m.id}">${m.unidad ? m.unidad + '. ' : ''}${esc(F.plano(m.corto))}${m.av ? ' (avanzado)' : ''}</option>`).join('')}</optgroup>`).join('') + '<option value="simulacro">Simulacro de examen</option>' + (P.examen ? '<option value="examen">Examen por seguimientos ↗</option>' : '') + '<option value="verificacion">Verificación del motor</option>';
    $('elegir').onchange = (e) => { if (e.target.value === 'examen') { G.open(P.examen, '_blank', 'noopener'); marcar(decodeURIComponent(location.hash.slice(1)).split(';')[0]); return; } location.hash = e.target.value; };
    $('saltar').onclick = (e) => { e.preventDefault(); $('ficha').focus(); };
    hay3d = TOPO.tres.iniciar($('escena')); $('sin3d').hidden = hay3d;
    document.querySelectorAll('[data-cam]').forEach((b) => { b.onclick = () => ({ mas: () => TOPO.tres.acercar(0.85), menos: () => TOPO.tres.acercar(1.18), centro: TOPO.tres.centrar }[b.dataset.cam]()); });
    eventos(); pie(P); G.addEventListener('hashchange', ruta); G.addEventListener('beforeprint', armarInforme); ruta();
  };
  function ruta() {
    const [id, ...kv] = decodeURIComponent(location.hash.slice(1)).split(';'), q = kv.length ? Object.fromEntries(kv.map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; })) : null;
    if (id === 'verificacion') return verificacion();
    if (id === 'simulacro') { otra('simulacro'); TOPO.simulacro.abrir($('simulacro'), azar()); return; }
    const m = TOPO.MODULOS.find((x) => x.id === id) || TOPO.MODULOS.find((x) => x.id === (guardado.id || (TOPO.PROYECTO || {}).inicio)) || TOPO.MODULOS[0];
    if (m) mostrar(m, q);
  }
  const marcar = (id) => { document.querySelectorAll('#lista a').forEach((a) => (a.dataset.id === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))); $('elegir').value = id; };
  const otra = (id) => { marcar(id); ['modulo', 'verificacion', 'simulacro'].forEach((x) => { $(x).hidden = x !== id; }); G.scrollTo(0, 0); };
  function mostrar(m, q) {
    const otro = M !== m; M = m; p = limpio(m, q || (guardado.p || {})[m.id]); marcar(m.id); $('verificacion').hidden = $('simulacro').hidden = true; $('modulo').hidden = false; document.body.classList.toggle('sin-escena', !hay3d || !m.escena);
    $('unidad').textContent = m.unidad ? `Unidad ${m.unidad.replace('U', '')}${m.av ? ', avanzado' : ''}` : m.grupo === 'comp' ? 'Tema complementario, fuera del programa' : ''; $('titulo').innerHTML = rico(m.titulo); $('idea').innerHTML = rico(m.idea);
    $('casos').innerHTML = (m.escenarios || []).map(([n], i) => `<button type="button" data-caso="${i}">${rico(n)}</button>`).join('');
    $('ojo').innerHTML = m.ojo ? `<h2>Error común</h2><p>${rico(m.ojo)}</p>` : ''; retoAct = null; $('reto').innerHTML = '';
    pintarControles(); calcular(true); if (m.reto) nuevoReto();
    if (otro) { G.scrollTo(0, 0); $('ficha').scrollTop = 0; }
  }

  // ---------------------------------------------------------------- Controles
  const aPos = (c, v) => (c.log ? (Math.log(v / c.min) / Math.log(c.max / c.min)) * 1000 : v), dePos = (c, v) => (c.log ? Number((c.min * (c.max / c.min) ** (v / 1000)).toPrecision(3)) : v);
  const dec = (c) => (c.log ? null : Math.max(0, (String(c.paso || 1).split('.')[1] || '').length)), ver = (c, v) => (c.log ? util(v) : num(v, dec(c)));
  function pintarControles() {
    $('controles').innerHTML = M.controles.filter((c) => !c.si || c.si(p)).map((c) => {
      const id = 'c-' + c.id, et = `<label for="${id}">${rico(c.et)}</label>`, ay = c.ayuda ? `<small>${rico(c.ayuda)}</small>` : '';
      if (c.tipo === 'lista') return `<div class="ctl">${et}<select id="${id}" data-c="${c.id}">${c.ops.map(([v, t]) => `<option value="${esc(v)}"${v === p[c.id] ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${ay}</div>`;
      if (c.tipo === 'texto') return `<div class="ctl">${et}<input type="text" id="${id}" data-c="${c.id}" value="${esc(p[c.id])}" spellcheck="false" autocapitalize="off">${ay}</div>`;
      if (c.tipo === 'si') return `<div class="ctl si"><input type="checkbox" id="${id}" data-c="${c.id}"${p[c.id] ? ' checked' : ''}><label for="${id}">${rico(c.et)}</label>${ay}</div>`;
      const a = c.log ? 'min="0" max="1000" step="1"' : `min="${c.min}" max="${c.max}" step="${c.paso || 1}"`;
      return `<div class="ctl num">${et}<span class="valor"><input type="text" inputmode="decimal" id="${id}" data-n="${c.id}" value="${ver(c, p[c.id])}"><span>${rico(c.un || '')}</span></span><input type="range" aria-label="${esc(F.plano(c.et))}" data-r="${c.id}" ${a} value="${aPos(c, p[c.id])}" style="--k:${pct(c)}%">${ay}</div>`;
    }).join('');
  }
  const pct = (c) => { const v = aPos(c, p[c.id]); return c.log ? v / 10 : ((v - c.min) / (c.max - c.min)) * 100; };
  function reflejar() { for (const c of M.controles) { const n = document.querySelector(`[data-n="${c.id}"]`), s = document.querySelector(`[data-r="${c.id}"]`); if (n && document.activeElement !== n) n.value = ver(c, p[c.id]); if (s) { s.value = aPos(c, p[c.id]); s.style.setProperty('--k', pct(c) + '%'); s.setAttribute('aria-valuetext', `${ver(c, p[c.id])} ${F.plano(c.un || '')}`); } } }
  function eventos() {
    const f = $('controles'), ctl = (id) => M.controles.find((c) => c.id === id); f.onsubmit = (e) => e.preventDefault();
    f.addEventListener('input', (e) => {
      const d = e.target.dataset; if (d.r) { const c = ctl(d.r); p[d.r] = dePos(c, Number(e.target.value)); }
      else if (d.n) { const c = ctl(d.n), v = F.leer(e.target.value, c); if (!isFinite(v)) return; p[d.n] = Math.min(c.max, Math.max(c.min, v)); }
      else return; cambio();
    });
    f.addEventListener('change', (e) => {
      const d = e.target.dataset; if (d.n) { reflejarUno(d.n); return; } if (!d.c) return; const c = ctl(d.c);
      p[d.c] = c.tipo === 'si' ? e.target.checked : c.tipo === 'lista' ? c.ops.find((x) => String(x[0]) === e.target.value)[0] : e.target.value; if (c.al) Object.assign(p, c.al(p) || {}); pintarControles(); calcular(true); const n = $('c-' + d.c); if (n) n.focus();
    });
    const reflejarUno = (id) => { const n = document.querySelector(`[data-n="${id}"]`); n.value = ver(ctl(id), p[id]); };
    $('casos').onclick = (e) => { const b = e.target.closest('[data-caso]'); if (!b) return; p = limpio(M, { ...ini(M), ...M.escenarios[b.dataset.caso][1] }); pintarControles(); calcular(true); };
    $('panel').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b || !M.panel) return; const k = b.dataset.p, v = b.dataset.v, n = M.panel.al(k, v, p, r); if (n) Object.assign(p, n); calcular(); const x = document.querySelector(`#panel [data-p="${k}"][data-v="${v}"]`); if (x) x.focus(); });
    $('panel').addEventListener('change', (e) => { const i = e.target.closest('input[data-p], select[data-p]'); if (!i || !M.panel) return; const k = i.dataset.p, n = M.panel.al(k, i.value, p, r); if (n) Object.assign(p, n); calcular(); });
    $('acciones').onclick = (e) => { const b = e.target.closest('button'); if (b) ({ copiar, enlace, csv, imprimir: () => G.print(), reiniciar: () => { p = limpio(M, null); pintarControles(); calcular(true); } }[b.dataset.a])(); };
    $('reto').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.nivel) { guardado.nivel = b.dataset.nivel; guardar(); nuevoReto(); const x = document.querySelector(`[data-nivel="${b.dataset.nivel}"]`); if (x) x.focus(); } else if (b.dataset.a === 'otro') nuevoReto(); else calificar(); });
    $('reto').addEventListener('submit', (e) => { e.preventDefault(); calificar(); });
  }
  const cambio = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; calcular(); }); };

  // ---------------------------------------------------------------- Cálculo y salida
  const valor = (v, o = {}) => (typeof v === 'string' ? rico(v) : o.d !== undefined ? num(v, o.d) : rico(util(v, o.cifras)));
  function calcular(nuevo) {
    try { r = M.calcular(p); $('error').hidden = true; } catch (e) { $('error').textContent = e.message; $('error').hidden = false; if (!r || nuevo) { r = null; } return; }
    reflejar(); $('panel').innerHTML = M.panel ? M.panel.html(r, p) : '';
    const rs = M.resultados(r, p), pr = rs.filter((x) => (x[3] || {}).principal), ot = rs.filter((x) => !(x[3] || {}).principal);
    $('resultados').innerHTML = `<h2>Resultados</h2>` + (pr.length ? `<div class="lecturas">${pr.map(([e, v, u, o]) => `<p><span>${rico(e)}</span><b>${valor(v, o)}</b> ${rico(u || '')}</p>`).join('')}</div>` : '') + (ot.length ? `<dl>${ot.map(([e, v, u, o]) => `<div><dt>${rico(e)}${o && o.nota ? `<small>${rico(o.nota)}</small>` : ''}</dt><dd>${valor(v, o)} <span>${rico(u || '')}</span></dd></div>`).join('')}</dl>` : '');
    const rv = M.revision ? M.revision(r, p) : [];
    $('revision').innerHTML = rv.length ? `<h2>Revisión</h2><ul class="rev">${rv.map((x) => `<li class="${x.ok === null ? 'nd' : x.ok ? 'ok' : 'mal'}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${x.ok === null ? 'M5 10h10' : x.ok ? 'M4 10.5l4 4 8-9' : 'M5 5l10 10M15 5L5 15'}"/></svg><span><b class="oculto">${x.ok === null ? 'Dato' : x.ok ? 'Cumple' : 'No cumple'}: </b>${rico(x.t)}${x.f ? `<small>${rico(x.f)}</small>` : ''}</span></li>`).join('')}</ul>` : '';
    $('viendo').innerHTML = rico(M.viendo(r, p));
    $('modelo').innerHTML = `<h2>Procedimiento</h2>` + M.modelo(r, p).map((x) => `<div class="ec"><h3>${rico(x.t)}</h3><div class="gen">${flecha(rico(x.f))}</div>${x.s ? `<div class="sus">${flecha(rico(x.s))}</div>` : ''}</div>`).join('');
    const g = M.grafica ? [].concat(M.grafica(r, p)).filter(Boolean) : []; spec = g;
    if ($('graficas').children.length !== g.length) $('graficas').innerHTML = g.map(() => '<figure><figcaption></figcaption><div class="gr"></div><details><summary>Ver datos</summary><div class="tabla"></div></details></figure>').join('');
    g.forEach((s, i) => { const f = $('graficas').children[i]; f.querySelector('figcaption').innerHTML = rico(s.titulo); TOPO.grafica(f.querySelector('.gr'), s); const d = f.querySelector('details'); const t = () => { if (d.open) d.querySelector('.tabla').innerHTML = tabla(TOPO.grafica.tabla(spec[i])); }; d.ontoggle = t; t(); });
    if (hay3d && M.escena) { if (nuevo) TOPO.tres.mostrar(M.id, M.escena, r, p); else TOPO.tres.actualizar(r, p); }
    if (!$('acciones').children.length) $('acciones').innerHTML = [['copiar', 'Copiar resultados'], ...(embebido ? [] : [['enlace', 'Copiar enlace con estos valores'], ['csv', 'Descargar CSV'], ['imprimir', 'Imprimir informe']]), ['reiniciar', 'Restablecer']].map(([a, t]) => `<button type="button" data-a="${a}">${t}</button>`).join('');
    guardar();
  }
  const flecha = (t) => t.replace(/[→⇌←]/g, (c) => `<span class="fl">${c}</span>`);
  const tabla = (t) => `<table><thead><tr>${t[0].map((c) => `<th>${rico(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map((f) => `<tr>${f.map((c) => `<td>${typeof c === 'number' ? rico(util(c)) : c === null ? '—' : rico(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  // ---------------------------------------------------------------- Retos
  const azar = () => { const z = { ent: (a, b) => Math.floor(a + Math.random() * (b - a + 1)), paso: (a, b, k) => Number((a + k * Math.floor(Math.random() * (Math.round((b - a) / k) + 1))).toFixed(6)), de: (l) => l[Math.floor(Math.random() * l.length)] }; return z; };
  function nuevoReto() {
    const nv = guardado.nivel || 'a'; retoAct = TOPO.retoDe(M, azar(), nv); $('reto').innerHTML = `<div class="reto-t"><h2>Reto</h2>${M.av ? '' : `<div class="nivel" role="group" aria-label="Nivel del reto">${[['b', 'Básico'], ['a', 'Avanzado']].map(([k, t]) => `<button type="button" data-nivel="${k}" aria-pressed="${k === nv}">${t}</button>`).join('')}</div>`}</div><p>${rico(retoAct.q)}</p><form class="resp"><label class="oculto" for="resp">Tu respuesta</label><input type="text" id="resp" inputmode="decimal" placeholder="Tu respuesta" autocomplete="off"><span>${rico(retoAct.un || '')}</span><button type="submit" class="btn" data-a="ver">Comprobar</button><button type="button" class="btn sec" data-a="otro">Otro reto</button></form><div id="veredicto" role="status"></div>`;
  }
  function calificar() {
    const v = F.lecturas($('resp').value), x = retoAct; if (!v.length) { $('veredicto').innerHTML = '<p>Escribe un número, por ejemplo 0,25 o 1,5e-4.</p>'; return; }
    const ok = v.some((n) => Math.abs(n - x.r) <= Math.max(x.abs || 0, (x.tol ?? 0.02) * Math.abs(x.r)) + 1e-9);
    $('veredicto').innerHTML = `<p class="${ok ? 'bien' : 'mal'}"><b>${ok ? 'Correcto.' : `No coincide. La respuesta es ${rico(F.resp(x))} ${rico(x.un || '')}.`}</b></p><p>${rico(x.e)}</p>`;
  }

  // ---------------------------------------------------------------- Copiar, CSV, enlace, informe
  const aviso = (t) => { const a = $('aviso'); a.textContent = t; a.hidden = false; clearTimeout(a._t); a._t = setTimeout(() => { a.hidden = true; }, 2600); };
  const filas = () => { const o = [[F.plano(M.titulo)], ['Entradas']]; M.controles.filter((c) => !c.si || c.si(p)).forEach((c) => o.push([F.plano(c.et), c.tipo === 'lista' ? c.ops.find((x) => x[0] === p[c.id])[1] : c.tipo === 'si' ? (p[c.id] ? 'sí' : 'no') : c.tipo === 'texto' ? p[c.id] : ver(c, p[c.id]), F.plano(c.un || '')])); o.push(['Resultados']); M.resultados(r, p).forEach(([e, v, u, k]) => o.push([F.plano(e), F.plano(typeof v === 'string' ? v : (k || {}).d !== undefined ? num(v, k.d) : util(v)), F.plano(u || '')])); spec.forEach((s) => { o.push([F.plano(s.titulo)]); TOPO.grafica.tabla(s).forEach((f) => o.push(f.map((c) => (typeof c === 'number' ? String(Number(c.toPrecision(6))).replace('.', ',') : F.plano(c ?? ''))))); }); return o; };
  const alPortapapeles = (t, ok) => { const alt = () => { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let b = false; try { b = document.execCommand('copy'); } catch (e) { b = false; } a.remove(); aviso(b ? ok : 'El navegador no dejó copiar.'); }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => aviso(ok), alt); else alt(); };
  const copiar = () => alPortapapeles(filas().map((f) => f.join('\t')).join('\n'), 'Copiado: pégalo en una hoja de cálculo.');
  const enlaceDe = () => location.href.split('#')[0] + '#' + M.id + M.controles.filter((c) => !c.si || c.si(p)).map((c) => `;${c.id}=${encodeURIComponent(p[c.id])}`).join('');
  const enlace = () => alPortapapeles(enlaceDe(), 'Enlace copiado: abre el módulo con estos valores.');
  function csv() { const t = '\ufeff' + filas().map((f) => f.map((c) => (/[;"\n]/.test(c) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(';')).join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = `${M.id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  function armarInforme() {
    if (!M || !r) return; const P = TOPO.PROYECTO, img = hay3d && M.escena ? TOPO.tres.capturar() : null, g = [...document.querySelectorAll('#graficas figure')].map((f) => `<figure><figcaption>${f.querySelector('figcaption').innerHTML}</figcaption><div class="gr">${f.querySelector('.gr').innerHTML}</div></figure>`).join('');
    $('informe').innerHTML = `<h1>${rico(M.titulo)}</h1><p>${esc([P.titulo, P.curso, P.institucion, (P.autores || []).join(', '), new Date().toLocaleString('es-CO')].filter(Boolean).join('. '))}${P.enlace ? `. ${esc(P.enlace)}#${M.id}` : ''}</p>${img ? `<img src="${img}" alt="Escena 3D">` : ''}<p>${$('viendo').innerHTML}</p><h2>Entradas</h2><table>${M.controles.filter((c) => !c.si || c.si(p)).map((c) => `<tr><td>${rico(c.et)}</td><td>${c.tipo === 'lista' ? esc(c.ops.find((x) => x[0] === p[c.id])[1]) : c.tipo === 'si' ? (p[c.id] ? 'sí' : 'no') : c.tipo === 'texto' ? esc(p[c.id]) : ver(c, p[c.id])} ${rico(c.un || '')}</td></tr>`).join('')}</table>${$('resultados').innerHTML}${$('revision').innerHTML}${$('modelo').innerHTML}${g}`;
  }

  // ---------------------------------------------------------------- Verificación y pie
  function verificacion() {
    otra('verificacion'); const v = $('verificacion'), R = TOPO.verificar(), ok = R.filter((x) => x.ok).length, T = { modulo: 'Resultados de los módulos' }; v.hidden = false;
    v.innerHTML = `<h1>${ok === R.length ? `Las ${R.length} comprobaciones coinciden` : `${R.length - ok} de ${R.length} comprobaciones no coinciden`}</h1><p>Cada vez que se abre esta página, el motor repite estos cálculos y los compara con valores que no salen de él: cuentas a mano y los programas PROJ (coordenadas), Shapely (áreas) y NumPy (matrices).</p>` + Object.keys(T).map((g) => { const l = R.filter((x) => x.grupo === g); return l.length ? `<h2>${T[g]}</h2><div class="tabla"><table class="verif"><thead><tr><th>Qué se comprueba</th><th>Simulador</th><th>Referencia</th><th>Fuente</th></tr></thead><tbody>${l.map((x) => `<tr class="${x.ok ? 'ok' : 'mal'}"><td>${rico(x.que)}</td><td>${valor(x.v, { cifras: 4 })}</td><td>${valor(x.ref, { cifras: 4 })}${x.tol ? ` <small>± ${rico(util(x.tol))}</small>` : ''}</td><td>${rico(x.fuente)}</td></tr>`).join('')}</tbody></table></div>` : ''; }).join('');
    G.scrollTo(0, 0);
  }
  function pie(P) {
    const a = (P.autores || []).join(', '), d = (P.docentes || []).join(', ');
    $('pie').innerHTML = [[a && `Autores: ${esc(a)}.`, d && `Docentes: ${esc(d)}.`, (a || d) && P.periodo && esc(P.periodo) + '.'].filter(Boolean).join(' '), 'Herramienta de estudio: compara cada resultado con tu procedimiento en el cuaderno.'].filter(Boolean).map((x) => `<p>${x}</p>`).join('');
  }
  // Acceso para pruebas y documentación.
  TOPO.lab = { estado: () => ({ id: M && M.id, p: { ...p }, r }), azar, poner: (q) => { p = limpio(M, { ...p, ...q }); pintarControles(); calcular(true); }, ir: (id) => { location.hash = id; }, tres: () => hay3d && !!(M && M.escena), informe: armarInforme };
})(typeof window !== 'undefined' ? window : globalThis);
