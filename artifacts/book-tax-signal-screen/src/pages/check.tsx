import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { BookTaxCheck, Reasons } from '@/components/screen/findings';
import { PercentileScale } from '@/components/screen/percentile-scale';
import { PageHeading } from '@/components/screen/states';
import { byoModelQuery, screenDataQuery, useByoModel, usePageTitle, useScreenData } from '@/hooks/use-screen-data';
import {
  bandLabels, byoWarnings, COPY, EXAMPLE, ITEMS, parseFigure, scoreFigures,
  type ByoResult, type Figures,
} from '@/lib/screen';
import { cn } from '@/lib/utils';

const UNITS = [
  { id: 'dollars', label: 'Dollars', by: 1 },
  { id: 'thousands', label: 'Thousands', by: 1e3 },
  { id: 'millions', label: 'Millions', by: 1e6 },
] as const;
type UnitId = (typeof UNITS)[number]['id'];

const GROUPS = [
  { title: 'Balance sheet', keys: ['at', 'act', 'che', 'rect', 'invt', 'ppegt', 'lct', 'dlc', 'lt'] },
  { title: 'Income statement', keys: ['sale', 'cogs', 'dp', 'ib', 'pi', 'txt'] },
  { title: 'Taxes payable and paid', keys: ['txp', 'txpd'] },
  { title: 'New financing', keys: ['sstk', 'dltis'] },
].map((g) => ({ title: g.title, items: ITEMS.filter(([k]) => g.keys.includes(k)) }));

const REQUIRED = ['at', 'sale'];
// Phone decimal keypads have no minus sign, so items that can be negative get the full keyboard.
const CAN_BE_NEGATIVE = ['ib', 'pi', 'txt', 'txp'];

interface Entry { fy: string; unit: UnitId; cur: Record<string, string>; prv: Record<string, string> }
interface Outcome { result: ByoResult; warnings: string[]; fy: number; isExample: boolean; from: Entry }
type Errors = Record<string, string>;

const BLANK: Entry = { fy: '2024', unit: 'millions', cur: {}, prv: {} };

const toText = (f: Figures) =>
  Object.fromEntries(
    Object.entries(f).flatMap(([k, v]) => (v == null ? [] : [[k, (v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 6 })]])),
  );

const sameFigures = (a: Figures, b: Figures, keys: string[]) =>
  keys.every((k) => {
    const x = a[k] ?? null;
    const y = b[k] ?? null;
    return x === null || y === null ? x === y : Math.abs(x - y) < 1;
  });

function read(entry: Entry) {
  const errors: Errors = {};
  const by = UNITS.find((u) => u.id === entry.unit)!.by;
  const cur: Figures = {};
  const prv: Figures = {};
  for (const [k, , , thisYearOnly] of ITEMS) {
    const take = (side: 'cur' | 'prv', into: Figures) => {
      const v = parseFigure(entry[side][k] ?? '');
      if (Number.isNaN(v)) errors[`${side}-${k}`] = 'Enter a number, such as 1,250.5 or (300).';
      into[k] = v === null ? null : v * by;
    };
    take('cur', cur);
    if (!thisYearOnly) take('prv', prv);
  }
  if (cur.at === null) errors['cur-at'] = 'Enter this year\u2019s total assets.';
  else if (!errors['cur-at'] && cur.at <= 0) errors['cur-at'] = 'Total assets must be above zero.';
  if (cur.sale === null) errors['cur-sale'] = 'Enter this year\u2019s revenue.';
  const fy = Number(entry.fy);
  if (!/^(19|20)\d\d$/.test(entry.fy.trim())) errors.fy = 'Enter a four-digit year.';
  const hasPrior = Object.values(prv).some((v) => v !== null);
  return { errors, cur, prv: hasPrior ? prv : null, fy };
}

function matchesExample(cur: Figures, prv: Figures | null, fy: number) {
  const keys = ITEMS.map(([k]) => k);
  const priorKeys = ITEMS.filter((i) => !i[3]).map(([k]) => k);
  return fy === EXAMPLE.fy && prv !== null && sameFigures(cur, EXAMPLE.cur, keys) && sameFigures(prv, EXAMPLE.prv, priorKeys);
}

export default function Check() {
  usePageTitle('Check your own numbers');
  const client = useQueryClient();
  const { data } = useScreenData();
  useByoModel(); // starts the download while the reader types

  const [entry, setEntry] = useState<Entry>(BLANK);
  const [errors, setErrors] = useState<Errors>({});
  const [undo, setUndo] = useState<{ said: string; entry: Entry } | null>(null);
  const [status, setStatus] = useState<'idle' | 'working' | 'failed'>('idle');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!outcome) return;
    resultHeading.current?.focus({ preventScroll: true });
    resultHeading.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [outcome]);

  const filled = [...Object.values(entry.cur), ...Object.values(entry.prv)].filter((v) => v.trim()).length;
  const stale = outcome !== null && outcome.from !== entry;
  const errorCount = Object.keys(errors).length;

  const change = (next: Entry, key?: string) => {
    setEntry(next);
    setUndo(null);
    if (key && errors[key]) setErrors(({ [key]: _gone, ...rest }) => rest);
  };

  const replaceAll = (next: Entry, said: string) => {
    setUndo({ said, entry });
    setEntry(next);
    setErrors({});
    setStatus('idle');
    setOutcome(null);
  };

  // Flag an unreadable figure as soon as the reader leaves the field.
  const checkFigure = (side: 'cur' | 'prv', k: string) => {
    if (Number.isNaN(parseFigure(entry[side][k] ?? '')))
      setErrors((e) => ({ ...e, [`${side}-${k}`]: 'Enter a number, such as 1,250.5 or (300).' }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'working') return;
    const r = read(entry);
    setErrors(r.errors);
    if (Object.keys(r.errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setStatus('working');
    try {
      const [model, screen] = await Promise.all([client.fetchQuery(byoModelQuery), client.fetchQuery(screenDataQuery)]);
      const result = scoreFigures(r.cur, r.prv, r.fy, model, screen.dec_edges);
      setOutcome({ result, warnings: byoWarnings(r.cur, r.prv), fy: r.fy, isExample: matchesExample(r.cur, r.prv, r.fy), from: entry });
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  const figure = (side: 'cur' | 'prv', k: string, label: string) => {
    const id = `${side}-${k}`;
    const err = errors[id];
    const required = side === 'cur' && REQUIRED.includes(k);
    return (
      <div>
        <label htmlFor={id} className="mb-1 block text-sm text-muted-foreground md:sr-only">
          <span className="sr-only">{label}, </span>
          {side === 'cur' ? 'This year' : 'Last year'}
        </label>
        <input
          id={id}
          type="text"
          inputMode={CAN_BE_NEGATIVE.includes(k) ? 'text' : 'decimal'}
          autoComplete="off"
          value={entry[side][k] ?? ''}
          onChange={(e) => change({ ...entry, [side]: { ...entry[side], [k]: e.target.value } }, id)}
          onBlur={() => checkFigure(side, k)}
          aria-invalid={err ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={err ? `${id}-error` : undefined}
          className="field text-right font-mono tabular-nums"
          data-testid={`input-${id}`}
        />
        {err ? (
          <p id={`${id}-error`} className="mt-1 text-sm font-medium leading-snug text-destructive" data-testid={`error-${id}`}>
            {err}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <>
      <PageHeading title="Check your own numbers">
        <p>Enter figures from a company&rsquo;s financial statements to see where they would rank among listed companies of similar size.</p>
      </PageHeading>

      <form ref={form} onSubmit={submit} noValidate autoComplete="off" className="mt-8 grid items-start gap-6 lg:grid-cols-[18rem_1fr] lg:gap-8">
        <div className="space-y-6 lg:sticky lg:top-6">
          <p className="flex gap-3 rounded-md border border-down/40 bg-down/10 p-4 text-[0.9375rem] font-medium leading-snug" data-testid="text-privacy">
            <Lock className="mt-0.5 h-[1.125rem] w-[1.125rem] shrink-0 text-down" aria-hidden="true" />
            {COPY.privacy}
          </p>
          <div>
            <label htmlFor="fy" className="mb-1.5 block font-semibold">Fiscal year</label>
            <input
              id="fy"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={entry.fy}
              onChange={(e) => change({ ...entry, fy: e.target.value }, 'fy')}
              aria-invalid={errors.fy ? true : undefined}
              aria-describedby={errors.fy ? 'fy-error' : undefined}
              className="field max-w-32 font-mono tabular-nums"
              data-testid="input-fiscal-year"
            />
            {errors.fy ? <p id="fy-error" className="mt-1 text-sm font-medium text-destructive">{errors.fy}</p> : null}
          </div>
          <fieldset>
            <legend className="mb-1.5 font-semibold">Figures are in</legend>
            <div className="grid grid-cols-3 rounded-md border border-input bg-card p-1">
              {UNITS.map((u) => (
                <label key={u.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="unit"
                    value={u.id}
                    checked={entry.unit === u.id}
                    onChange={() => change({ ...entry, unit: u.id })}
                    className="peer sr-only"
                    data-testid={`radio-unit-${u.id}`}
                  />
                  <span className="flex min-h-10 items-center justify-center rounded text-[0.9375rem] transition-colors hover:bg-accent peer-checked:bg-foreground peer-checked:font-semibold peer-checked:text-card peer-focus-visible:outline peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                    {u.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn"
                onClick={() => replaceAll({ fy: String(EXAMPLE.fy), unit: 'millions', cur: toText(EXAMPLE.cur), prv: toText(EXAMPLE.prv) }, 'Example loaded.')}
                data-testid="button-load-example"
              >
                Load example
              </button>
              <button type="button" className="btn" onClick={() => replaceAll(BLANK, 'Figures cleared.')} data-testid="button-clear">
                Clear
              </button>
            </div>
            <p role="status" className="mt-2 min-h-6 text-[0.9375rem]">
              {undo ? (
                <>
                  {undo.said}{' '}
                  <button
                    type="button"
                    className="link cursor-pointer"
                    onClick={() => {
                      setEntry(undo.entry);
                      setErrors({});
                      setOutcome(null);
                      setUndo(null);
                    }}
                    data-testid="button-undo"
                  >
                    Undo
                  </button>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="sheet">
          <div className="px-4 pt-5 sm:px-7 sm:pt-6">
            <p className="text-[0.9375rem] text-muted-foreground">
              Total assets and revenue for this year are required. Leave anything else blank if you do not have it. Negative numbers can be written as -300 or (300).
            </p>
          </div>
          {GROUPS.map((g) => (
            <fieldset key={g.title} className="px-4 pt-6 sm:px-7">
              <legend className="sr-only">{g.title}</legend>
              <div aria-hidden="true" className="grid items-end gap-x-4 border-b-2 border-foreground/70 pb-2 md:grid-cols-[1fr_10rem_10rem]">
                <span className="font-serif text-[1.1875rem] font-medium">{g.title}</span>
                <span className="hidden text-right text-sm font-semibold md:block">This year</span>
                <span className="hidden text-right text-sm font-semibold md:block">Last year</span>
              </div>
              <div className="divide-y divide-border">
                {g.items.map(([k, label, hint, thisYearOnly]) => (
                  <div
                    key={k}
                    className="grid grid-cols-2 items-start gap-x-4 gap-y-2 py-3 transition-colors focus-within:bg-accent/45 md:grid-cols-[1fr_10rem_10rem] md:py-2"
                    data-testid={`row-item-${k}`}
                  >
                    <p className="col-span-2 leading-snug md:col-span-1 md:py-2">
                      <span className="font-medium">{label}</span>
                      {REQUIRED.includes(k) ? <span className="ml-2 text-sm font-semibold text-primary">Required</span> : null}
                      {hint ? <span className="block text-sm text-muted-foreground">{hint}</span> : null}
                    </p>
                    {figure('cur', k, label)}
                    {thisYearOnly ? null : figure('prv', k, label)}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-b-[0.625rem] border-t border-border bg-secondary/60 px-4 py-5 sm:px-7">
            <button type="submit" className="btn btn-primary min-h-12 px-6 text-[1.0625rem]" aria-disabled={status === 'working'} data-testid="button-estimate">
              {status === 'working' ? 'Estimating' : 'Estimate rank'}
            </button>
            <p role="status" className={cn('text-[0.9375rem]', errorCount || status === 'failed' ? 'font-medium text-destructive' : 'text-muted-foreground')} data-testid="status-form">
              {errorCount
                ? `${errorCount} ${errorCount === 1 ? 'entry needs' : 'entries need'} attention.`
                : status === 'failed'
                  ? 'The scoring model did not load. Check your connection, then try again. Your figures are still here.'
                  : status === 'working'
                    ? 'Working on this device.'
                    : `${filled} ${filled === 1 ? 'figure' : 'figures'} entered.`}
            </p>
          </div>
        </div>
      </form>

      {outcome && data ? (
        <section className="settle sheet mt-10" aria-labelledby="estimate-heading" data-testid="section-estimate">
          <div className="border-b border-border p-5 sm:p-8">
            <h2 id="estimate-heading" ref={resultHeading} tabIndex={-1} className="mb-6 w-fit rounded font-serif text-[1.625rem] font-medium tracking-tight sm:text-[2rem]">
              Estimated rank, fiscal {outcome.fy}
            </h2>
            {stale ? (
              <p role="status" className="mb-6 rounded-md border border-input bg-secondary px-4 py-3 font-medium" data-testid="status-stale">
                The entries above have changed since this estimate. Estimate again to update it.
              </p>
            ) : null}
            <PercentileScale
              sp={outcome.result.sp}
              band={bandLabels(data.dec_edges)[outcome.result.dec - 1]}
              caption="Estimated percentile within its size band by total assets:"
            />
            {outcome.isExample ? (
              <p className="mt-6 max-w-[72ch] border-l-[3px] border-down pl-4" data-testid="text-example-note">
                This example is {EXAMPLE.name}, fiscal {EXAMPLE.fy}. Its published rank from the main model is {EXAMPLE.sp}; the estimate above is {outcome.result.sp}. Half of listed companies land within 7 points of their published rank, so a gap of this size is typical.
              </p>
            ) : null}
            {outcome.warnings.length ? (
              <div className="mt-6 max-w-[72ch] rounded-md bg-secondary px-4 py-3.5" data-testid="list-warnings">
                <h3 className="font-semibold">Before you rely on this</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {outcome.warnings.map((w) => <li key={w}>{w}</li>)}
                </ul>
              </div>
            ) : null}
            <p className="mt-6 max-w-[78ch] text-[0.9375rem] text-muted-foreground" data-testid="text-estimate-error">{COPY.byoError}</p>
          </div>
          <div className="border-b border-border p-5 sm:p-8">
            <Reasons up={outcome.result.up} dn={outcome.result.dn} />
          </div>
          <div className="p-5 sm:p-8">
            <BookTaxCheck bt={outcome.result.bt} fiscalYear={outcome.fy} />
          </div>
        </section>
      ) : (
        <p className="mt-6 max-w-[78ch] text-[0.9375rem] text-muted-foreground lg:ml-[20rem]" data-testid="text-estimate-error">{COPY.byoError}</p>
      )}
    </>
  );
}
