/* Comprobaciones contra valores que no salen de este código. Cada módulo agrega las suyas en «casos». */
(function (G) {
  'use strict';
  const TOPO = (G.TOPO = G.TOPO || {}), Q = TOPO.motor;
  TOPO.CASOS = [];
  TOPO.verificar = () => TOPO.CASOS.map((c) => { let v; try { v = c.calc(); } catch (e) { v = NaN; } return { ...c, v, ok: Math.abs(v - c.ref) <= (c.tol || 0) + 1e-12 }; });
})(typeof window !== 'undefined' ? window : globalThis);
