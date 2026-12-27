// Ported verbatim from version 1 (github.com/lulumypb-eng/book-tax-signal-screen, MIT, (c) 2026 Pelumi K. Bello).
// Do not change the maths without re-testing against the published ranks.
export const BYO = (() => {
  const nz = v => (v === null || v === undefined || v === '' || Number.isNaN(v)) ? NaN : +v;
  const sd = (a, b) => { const r = a / (b === 0 ? NaN : b); return Number.isFinite(r) ? r : NaN; };
  const f0 = v => Number.isNaN(v) ? 0 : v;
  // c = current year items, p = prior year items (may be null); values in dollars
  function features(c, p, fyear) {
    const g = k => nz(c[k]), L = k => p ? nz(p[k]) : NaN;
    const cons = !!p;
    const str = fyear >= 2018 ? 0.21 : 0.35, strL = (fyear - 1) >= 2018 ? 0.21 : 0.35;
    const at = g('at'), atL = L('at'), avg = (at + atL) / 2;
    const pti = Number.isNaN(g('pi')) ? g('ib') + g('txt') : g('pi');
    const ptiL = Number.isNaN(L('pi')) ? L('ib') + L('txt') : L('pi');
    const F = {};
    F.roa = sd(g('ib'), at);
    F.d_roa = cons ? F.roa - sd(L('ib'), atL) : NaN;
    F.leverage = sd(g('lt'), at);
    F.size = at > 0 ? Math.log(at) : NaN;
    F.d_rec = cons ? sd(g('rect') - L('rect'), avg) : NaN;
    F.d_inv = cons ? sd(g('invt') - L('invt'), avg) : NaN;
    F.soft_assets = sd(at - f0(g('ppegt')) - f0(g('che')), at);
    const cs = g('sale') - (g('rect') - L('rect'));
    F.d_cash_sales = cons ? sd(cs, L('sale')) - 1 : NaN;
    F.sales_growth = cons ? sd(g('sale'), L('sale')) - 1 : NaN;
    F.wc_accruals = cons ? sd((g('act') - L('act')) - (f0(g('che')) - f0(L('che'))) - (g('lct') - L('lct')) + (f0(g('dlc')) - f0(L('dlc'))), avg) : NaN;
    F.issued_equity = f0(g('sstk')) > 0 ? 1 : 0;
    F.issued_debt = f0(g('dltis')) > 0 ? 1 : 0;
    F.gross_margin = sd(g('sale') - g('cogs'), g('sale'));
    F.etr = pti > 0 ? sd(g('txt'), pti) : NaN;
    F.btd = sd(pti - g('txt') / str, at);
    F.profit_low_tax = (pti > 0 && g('txt') <= 0) ? 1 : 0;
    F.tax_earn_gap = cons ? sd(pti - ptiL, avg) - sd(g('txt') / str - L('txt') / strL, avg) : NaN;
    F.cash_etr = pti > 0 ? sd(g('txpd'), pti) : NaN;
    F.d_tax_payable = cons ? sd(g('txp') - L('txp'), avg) : NaN;
    // Beneish-style indexes
    F.dsri = cons ? sd(sd(g('rect'), g('sale')), sd(L('rect'), L('sale'))) : NaN;
    const gm = sd(g('sale') - g('cogs'), g('sale')), gmL = sd(L('sale') - L('cogs'), L('sale'));
    F.gmi = cons ? sd(gmL, gm) : NaN;
    const aq = 1 - sd(g('act') + f0(g('ppegt')), at), aqL = 1 - sd(L('act') + f0(L('ppegt')), atL);
    F.aqi = cons ? sd(aq, aqL) : NaN;
    F.sgi = cons ? sd(g('sale'), L('sale')) : NaN;
    const dep = sd(g('dp'), g('dp') + g('ppegt')), depL = sd(L('dp'), L('dp') + L('ppegt'));
    F.depi = cons ? sd(depL, dep) : NaN;
    F.lvgi = cons ? sd(sd(g('lt'), at), sd(L('lt'), atL)) : NaN;
    return F;
  }
  function vector(F, M) {
    return M.cols.map(c => {
      let v = F[c]; if (Number.isNaN(v)) return NaN;
      const [lo, hi] = M.bounds[c]; v = Math.min(Math.max(v, lo), hi);
      if (c === 'etr' || c === 'cash_etr') v = Math.min(Math.max(v, 0), 1);
      return v;
    });
  }
  const next = (t, i, x) => { const [Fe, Th, Y, N, Mi] = t; const v = x[Fe[i]]; return Number.isNaN(v) ? Mi[i] : (v < Th[i] ? Y[i] : N[i]); };
  function predict(x, M) {
    let s = M.base;
    for (const t of M.trees) { let i = 0; while (t[0][i] >= 0) i = next(t, i, x); s += t[6][i]; }
    return s;
  }
  // TreeSHAP (Lundberg et al. 2018, Algorithm 2)
  function treeShap(t, x, phi) {
    const [Fe, Th, Y, N, Mi, C, V] = t;
    function extend(m, pz, po, pi) {
      const l = m.length; m.push({ d: pi, z: pz, o: po, w: l === 0 ? 1 : 0 });
      for (let i = l - 1; i >= 0; i--) { m[i + 1].w += po * m[i].w * (i + 1) / (l + 1); m[i].w = pz * m[i].w * (l - i) / (l + 1); }
    }
    function unwind(m, k) {
      const l = m.length - 1, o = m[k].o, z = m[k].z; let n = m[l].w;
      for (let j = l - 1; j >= 0; j--) {
        if (o !== 0) { const tw = m[j].w; m[j].w = n * (l + 1) / ((j + 1) * o); n = tw - m[j].w * z * (l - j) / (l + 1); }
        else m[j].w = m[j].w * (l + 1) / (z * (l - j));
      }
      for (let j = k; j < l; j++) { m[j].d = m[j + 1].d; m[j].z = m[j + 1].z; m[j].o = m[j + 1].o; }
      m.pop();
    }
    function unwoundSum(m, k) {
      const l = m.length - 1, o = m[k].o, z = m[k].z; let n = m[l].w, tot = 0;
      for (let j = l - 1; j >= 0; j--) {
        if (o !== 0) { const tw = n * (l + 1) / ((j + 1) * o); tot += tw; n = m[j].w - tw * z * (l - j) / (l + 1); }
        else tot += m[j].w * (l + 1) / (z * (l - j));
      }
      return tot;
    }
    function rec(j, m0, pz, po, pi) {
      const m = m0.map(e => ({ ...e })); extend(m, pz, po, pi);
      if (Fe[j] < 0) { for (let i = 1; i < m.length; i++) phi[m[i].d] += unwoundSum(m, i) * (m[i].o - m[i].z) * V[j]; return; }
      const h = next(t, j, x), c = h === Y[j] ? N[j] : Y[j];
      // with missing routed elsewhere, cold child is the other branch of the split
      const cold = (Number.isNaN(x[Fe[j]]) ? (Mi[j] === Y[j] ? N[j] : Y[j]) : c);
      let iz = 1, io = 1, k = -1;
      for (let i = 1; i < m.length; i++) if (m[i].d === Fe[j]) { k = i; break; }
      if (k >= 0) { iz = m[k].z; io = m[k].o; unwind(m, k); }
      rec(h, m, iz * C[h] / C[j], io, Fe[j]);
      rec(cold, m, iz * C[cold] / C[j], 0, Fe[j]);
    }
    rec(0, [], 1, 1, -1);
  }
  function shap(x, M) { const phi = new Array(M.cols.length).fill(0); for (const t of M.trees) treeShap(t, x, phi); return phi; }
  const qpct = (q, v) => { if (Number.isNaN(v)) return null; let lo = 0, hi = q.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (q[mid] < v) lo = mid + 1; else hi = mid; } return Math.round(lo / (q.length - 1) * 100); };
  function score(c, p, fyear, M, decEdges) {
    const F = features(c, p, fyear), x = vector(F, M), s = predict(x, M), phi = shap(x, M);
    const atm = nz(c.at) / 1e6;
    let dec = decEdges.findIndex(([a, b], i) => i === 9 || atm <= (b + decEdges[i + 1][0]) / 2);
    const ref = M.ref[dec]; let lo = 0, hi = ref.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (ref[mid] < s) lo = mid + 1; else hi = mid; }
    const sp = Math.min(99, Math.round(lo / ref.length * 100));
    const item = j => { const k = M.cols[j], v = x[j]; return [k, Number.isNaN(v) ? null : +v.toFixed(4), M.pct[k] ? qpct(M.pct[k], v) : null, +phi[j].toFixed(3)]; };
    const idx = M.cols.map((_, j) => j).filter(j => M.cols[j] !== 'size');
    const up = idx.filter(j => phi[j] > 0).sort((a, b) => phi[b] - phi[a]).slice(0, 3).map(item);
    const dn = idx.filter(j => phi[j] < 0).sort((a, b) => phi[a] - phi[b]).slice(0, 1).map(item);
    const btd = F.btd, gap = F.tax_earn_gap;
    const bt = [Number.isNaN(btd) ? null : +btd.toFixed(4), qpct(M.btq, btd), Number.isNaN(gap) ? null : +gap.toFixed(4), qpct(M.gapq, gap)];
    return { sp, dec: dec + 1, at: Math.round(atm * 10) / 10, up, dn, bt, x, s, phi, F };
  }
  return { features, vector, predict, shap, score };
})();

