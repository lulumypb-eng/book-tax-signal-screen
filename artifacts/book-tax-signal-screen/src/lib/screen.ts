// Domain types, data loading and the exact version 1 wording. UI code should use these, not rewrite them.
import { BYO } from './byo-engine';

/** [feature key, value, peer percentile, contribution] */
export type Reason = [string, number | null, number | null, number];
/** [book-tax gap, its percentile, tax-earnings growth gap, its percentile] */
export type BookTax = [number | null, number | null, number | null, number | null];
export interface Firm {
  c: number; n: string; fy: number; at: number; /** size band 1-10 */ dec: number;
  /** percentile rank within size band */ sp: number; ind: string; sic: number | null;
  h: Record<string, number>; up: Reason[]; dn: Reason[]; bt: BookTax;
}
export interface ScreenData {
  firms: Firm[]; dec_edges: [number, number][]; r2: number;
  bench: { model: string; auc: number; cap: number }[]; n: number;
}

const url = (f: string) => `${import.meta.env.BASE_URL}data/${f}`;
async function getJson<T>(f: string): Promise<T> {
  const r = await fetch(url(f));
  if (!r.ok) throw new Error(`Could not load ${f}`);
  return r.json() as Promise<T>;
}
export const loadScreenData = () => getJson<ScreenData>('firms.json');
/** ~1 MB; load only when the private-figures check is used. It is a download only: nothing is uploaded. */
export const loadByoModel = () => getJson<unknown>('byo-model.json');

export const pct = (v: number) => (v * 100).toFixed(1).replace(/\.0$/, '') + '%';
/** m is in millions of dollars */
export const money = (m: number) => m >= 1000 ? '$' + (m / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }) + 'bn' : '$' + m.toLocaleString(undefined, { maximumFractionDigits: 0 }) + 'm';
export const ord = (n: number) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
export type Level = 'high' | 'elevated' | 'typical';
export const level = (sp: number): { level: Level; label: string } =>
  sp >= 90 ? { level: 'high', label: 'Top 10% of size band' } : sp >= 70 ? { level: 'elevated', label: 'Above typical' } : { level: 'typical', label: 'Typical range' };
export const bandLabels = (edges: [number, number][]) => edges.map(([a, b], i) => i === 9 ? `Over ${money(a)}` : `${money(a)}–${money(b)}`);
export const edgarUrl = (cik: number) => `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${String(cik).padStart(10, '0')}&type=10-K`;
export const HISTORY_YEARS = [2019, 2020, 2021, 2022, 2023, 2024];

export function searchFirms(firms: Firm[], query: string, limit = 12): Firm[] {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '');
  const t = norm(query.trim());
  if (t.length < 2) return [];
  return firms.filter(f => norm(f.n).includes(t))
    .sort((a, b) => (norm(a.n).startsWith(t) ? 0 : 1) - (norm(b.n).startsWith(t) ? 0 : 1) || b.at - a.at)
    .slice(0, limit);
}
export const topInBand = (firms: Firm[], band: number) => firms.filter(f => f.dec === band).sort((a, b) => b.sp - a.sp).slice(0, 10);

const T: Record<string, [(v: number) => string, string]> = {
  gross_margin:[v=>`Gross margin of ${pct(v)}`, 'Unusually high or low margins were common among companies later charged; margins can be inflated by booking revenue early or deferring costs.'],
  soft_assets:[v=>`${pct(v)} of assets are “soft” (not cash or property)`, 'Receivables, inventory, intangibles and other judgment-based assets give management more room to adjust reported values.'],
  d_rec:[v=>`Receivables changed by ${pct(v)} of assets during the year`, 'Receivables growing faster than the business can signal sales booked before cash is collected.'],
  d_inv:[v=>`Inventory changed by ${pct(v)} of assets during the year`, 'Rapid inventory build-ups can hide unsold or overvalued stock.'],
  leverage:[v=>`Liabilities equal ${pct(v)} of assets`, 'Debt covenants and financing needs raise the pressure to report strong results.'],
  btd:[v=>`Book–tax gap of ${pct(v)} of assets`, 'Compares reported pre-tax profit with the profit implied by the tax expense. A large gap means book profit is out of line with taxes.'],
  tax_earn_gap:[v=>`Tax–earnings growth gap of ${pct(v)} of assets`, 'Book profit grew by a different amount than tax expense implies. In the underlying paper, this gap separated charged companies from others.'],
  etr:[v=>`Effective tax rate of ${pct(v)}`, 'Tax expense as a share of pre-tax profit, compared with what is typical.'],
  cash_etr:[v=>`Cash taxes paid equal ${pct(v)} of pre-tax profit`, 'Cash taxes are harder to adjust than book tax expense, so a mismatch with reported profit is informative.'],
  d_tax_payable:[v=>`Taxes payable changed by ${pct(v)} of assets`, 'Shifts in taxes owed relative to the size of the company.'],
  issued_equity:[v=>v ? 'Issued new shares during the year' : 'Did not issue new shares', 'Companies raising capital have a stronger incentive to present good results.'],
  issued_debt:[v=>v ? 'Issued long-term debt during the year' : 'Did not issue long-term debt', 'Companies raising capital have a stronger incentive to present good results.'],
  sales_growth:[v=>`Sales changed by ${pct(v)}`, 'Fast growth is linked to pressure to keep up the pace.'],
  d_cash_sales:[v=>`Cash sales changed by ${pct(v)}`, 'Sales actually collected in cash, compared with reported sales growth.'],
  roa:[v=>`Return on assets of ${pct(v)}`, 'Profitability relative to the asset base.'],
  d_roa:[v=>`Return on assets changed by ${(v*100).toFixed(1)} points`, 'A sharp change in profitability from one year to the next.'],
  wc_accruals:[v=>`Working-capital accruals of ${pct(v)} of assets`, 'Profit recorded without matching cash, the classic accrual warning sign.'],
  dsri:[v=>`Receivables-to-sales ratio is ${v.toFixed(2)}× last year's`, 'Beneish index: receivables rising faster than sales can mean revenue booked early.'],
  gmi:[v=>`Gross margin index of ${v.toFixed(2)} (last year's margin ÷ this year's)`, 'Beneish index: a value above 1 means margins fell, which raises the pressure to manage results.'],
  aqi:[v=>`Asset quality index of ${v.toFixed(2)}`, 'Beneish index: growth in assets other than current assets and property, such as capitalized costs, compared with last year.'],
  sgi:[v=>`Sales growth index of ${v.toFixed(2)}`, 'Beneish index: sales this year divided by sales last year. Fast growth adds pressure to keep it up.'],
  depi:[v=>`Depreciation index of ${v.toFixed(2)}`, 'Beneish index: a value above 1 means the depreciation rate fell, which raises reported profit.'],
  lvgi:[v=>`Leverage index of ${v.toFixed(2)}`, 'Beneish index: liabilities-to-assets compared with last year. Rising leverage can tighten debt covenants.'],
  profit_low_tax:[v=>v ? 'Profitable but reported no tax expense' : 'Reported tax expense in line with profit', 'Profit with no tax charge can mean losses carried forward, or profit that the tax return does not show.'],
};

export function describeReason([k, v, p]: Reason): { what: string; why: string } | null {
  const t = T[k]; if (!t) return null;
  const what = v == null ? t[0](0).replace(/ of 0%| 0%/, '') + ' (not reported)' : t[0](v);
  return { what, why: t[1] + (p == null ? '' : ` Higher than ${Math.min(p, 99)}% of companies.`) };
}

export function describeBookTax([b, bp, g, gp]: BookTax, fiscalYear: number) {
  const peer = (p: number | null) => p == null ? '' : ` Higher than ${Math.min(p, 99)}% of companies.`;
  const val = (v: number | null) => v == null ? 'Not available' : `${(v * 100).toFixed(1)}% of assets`;
  return {
    rows: [
      { title: 'Book\u2013tax gap', value: val(b), detail: `Pre-tax book profit minus the taxable income implied by its tax expense at the ${fiscalYear >= 2018 ? 21 : 35}% federal rate.${peer(bp)}` },
      { title: 'Tax\u2013earnings growth gap', value: val(g), detail: `This year's change in book profit minus the change in implied taxable income. Below zero means taxable income grew faster than book profit.${peer(gp)}` },
    ],
    note: 'In the underlying research, companies the SEC later charged tended to show smaller book\u2013tax gaps and taxable income growing faster than book profit: they recorded tax on inflated profit as if it were real. A large gap more often reflects tax planning, credits or past losses. These measures alone did not improve prediction, so read them as context, not a verdict.',
  };
}

// ---------- Check your own numbers (runs entirely in the browser) ----------
export type ItemDef = [key: string, label: string, hint?: string, thisYearOnly?: number];
export const ITEMS: ItemDef[] = [
 ['at','Total assets'],['act','Total current assets'],['che','Cash and cash equivalents'],['rect','Accounts receivable, net'],
 ['invt','Inventory'],['ppegt','Property, plant and equipment, gross','before accumulated depreciation'],['lct','Total current liabilities'],
 ['dlc','Short-term debt and current portion of long-term debt'],['lt','Total liabilities'],['sale','Revenue'],
 ['cogs','Cost of goods sold / cost of revenue'],['dp','Depreciation and amortization'],['ib','Income from continuing operations','after tax'],
 ['pi','Income before income taxes'],['txt','Income tax expense','benefit as a negative number'],['txp','Income taxes payable'],
 ['txpd','Income taxes paid in cash','this year only',1],['sstk','Proceeds from issuing shares','this year only',1],['dltis','Proceeds from issuing long-term debt','this year only',1],
];

export type Figures = Record<string, number | null>;
export const EXAMPLE: { name: string; fy: number; cur: Figures; prv: Figures; sp: number } = {"name": "Neogen Corp", "fy": 2024, "cur": {"at": 3443836000.0, "act": 576937000.0, "che": 129004000.0, "rect": 153384000.0, "invt": 190859000.0, "ppegt": 494562000.0, "lct": 174011000.0, "dlc": 19301000.0, "lt": 1372582000.0, "sale": 894661000.0, "cogs": 473285000.0, "dp": 119483000.0, "ib": -1092044000.0, "pi": -1133110000.0, "txt": -41066000.0, "txpd": 26544000.0, "txp": 5599000.0, "sstk": null, "dltis": 450000000.0}, "prv": {"at": 4548833000.0, "act": 589233000.0, "che": 170611000.0, "rect": 173005000.0, "invt": 189267000.0, "ppegt": 417392000.0, "lct": 154323000.0, "dlc": null, "lt": 1404691000.0, "sale": 924222000.0, "cogs": 460322000.0, "dp": 116717000.0, "ib": -9421000.0, "pi": -14305000.0, "txt": -4884000.0, "txpd": 22303000.0, "txp": 10449000.0, "sstk": null, "dltis": null}, "sp": 61};

export const parseFigure = (s: string): number | null => {
  let t = s.trim().replace(/[$,\s]/g, ''); if (!t) return null;
  const neg = /^\(.*\)$/.test(t); t = t.replace(/[()]/g, '');
  const v = Number(t);
  return Number.isFinite(v) ? (neg ? -v : v) : NaN;
};

export interface ByoResult { sp: number; dec: number; at: number; up: Reason[]; dn: Reason[]; bt: BookTax }
/** cur/prv are in DOLLARS (multiply by the chosen unit first). Pass prv = null if no last-year figure was entered. */
export function scoreFigures(cur: Figures, prv: Figures | null, fiscalYear: number, model: unknown, edges: [number, number][]): ByoResult {
  return BYO.score(cur, prv, fiscalYear, model, edges);
}
export function byoWarnings(cur: Figures, prv: Figures | null): string[] {
  const w: string[] = [];
  if (!prv) w.push('Last year\u2019s figures were not entered, so change-based signals (receivables, inventory, accruals, Beneish indexes) are treated as not reported.');
  if ((cur.at ?? 0) < 1e7) w.push('Total assets are below $10 million, smaller than any company in the reference group. Read the rank with caution.');
  if (cur.lt != null && cur.at != null && cur.lt > cur.at * 3) w.push('Total liabilities are more than three times total assets. Check the units.');
  return w;
}

// ---------- Fixed wording ----------
export const COPY = {
  notAllegation: 'Screening aid, not an allegation. A high rank means a company\u2019s reported numbers resemble those of companies the SEC later charged with misstating accounts. Most highly ranked companies have done nothing wrong.',
  notAdvice: 'Not investment, audit or legal advice.',
  coverage: 'SEC 10-K filings, fiscal 2009\u20132024. Latest year shown per company is fiscal 2023 or 2024.',
  privacy: 'Your numbers stay on this device. The calculation runs in your browser; nothing is sent or saved.',
  byoError: 'The estimate comes from the simpler model that also writes the reasons, so it can differ from the main model\u2019s rank: for listed companies it lands within 7 percentile points of the published rank in half of cases, and differs by more than 22 points in one case in ten. The model learned from SEC filers, so treat results for private companies with extra care.',
  noMatch: 'No match. This covers companies filing a 10-K for fiscal 2023 or 2024.',
  historyNote: 'Each year is scored by a model trained only on earlier years, so past ranks are what the screen would have shown at the time.',
  accuracy: 'Each year from 2015 to 2020, the model was trained only on earlier years and then asked to rank that year\u2019s filings. The figures compare its ranking with the misstatements the SEC later announced. With only 81 cases in these years, differences of a few points can be luck. It misses many cases and flags many clean companies.',
  method: [
    'Data: SEC Financial Statement Data Sets (XBRL), annual 10-K filings, fiscal 2009\u20132024; companies with at least $10 million in total assets.',
    'Labels: SEC Accounting and Auditing Enforcement Releases, matched to the fiscal years each case says were misstated.',
    'Score: RUSBoost ensemble (300 trees, three random seeds) on 27 reported line items, 19 ratios including tax signals (book\u2013tax gap, effective tax rate, cash taxes paid, tax\u2013earnings growth gap), the Beneish M-score indexes and industry.',
    'Reasons: a separate tree model trained to reproduce the scores from the readable ratios alone (it reproduces 75% of the variation on held-out companies), explained with SHAP values. Reasons describe what drove the score, not proof of anything.',
    'Size: raw scores rise with company size because enforcement cases skew toward large companies, so the rank compares each company only with the tenth of companies closest to it in total assets.',
    'Your own numbers: the same ratios and Beneish indexes are computed in your browser from the figures you enter and scored with the readable tree model. Its output is ranked against that model\u2019s scores for listed companies in the same size band.',
  ],
  limits: [
    'Enforcement cases take years to surface, so recent years have few labels and the model learns mostly from 2009\u20132018 cases.',
    'XBRL data covers the main statements only, not footnotes; some tax items are missing for many companies.',
    'Companies with a past SEC case are part of the training data.',
    'Banks, insurers and funds report differently; ranks for them are less meaningful.',
    'The private-figures estimate uses the readable model and can differ from the main rank.',
  ],
  author: 'A research prototype by Pelumi K. Bello, based on her working paper \u201cDo Tax Signals Improve Machine-Learning Detection of Accounting Fraud?\u201d (2026). Source data: U.S. Securities and Exchange Commission. Code released under the MIT License, \u00a9 2026 Pelumi K. Bello.',
  repo: 'https://github.com/lulumypb-eng/book-tax-signal-screen',
  replicationRepo: 'https://github.com/lulumypb-eng/tax-signals-fraud-replication',
  email: 'bellopelumi@gmail.com',
  linkedin: 'https://www.linkedin.com/in/PelumiBello',
};
/** Model results (tested out of sample, fiscal 2015-2020). Compare with data.bench (simple rules; Dechow is an approximation). */
export const MODEL_ACCURACY = { auc: 0.67, capture: 0.22, caught: 18, cases: 81, trainingCompanyYears: 170 };
