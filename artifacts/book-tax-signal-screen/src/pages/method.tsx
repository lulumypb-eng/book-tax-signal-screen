import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { LoadError, PageHeading, SheetSkeleton } from '@/components/screen/states';
import { usePageTitle, useScreenData } from '@/hooks/use-screen-data';
import { COPY, MODEL_ACCURACY, pct, type ScreenData } from '@/lib/screen';
import { cn } from '@/lib/utils';

// AUC axis runs 0.40 to 0.80 so that results just below chance stay visible.
const aucX = (v: number) => ((v - 0.4) / 0.4) * 100;
const capX = (v: number) => (v / 0.3) * 100;

function Comparison({ data }: { data: ScreenData }) {
  const rows = [
    { name: 'This screen', note: `${MODEL_ACCURACY.caught} of ${MODEL_ACCURACY.cases} cases`, auc: MODEL_ACCURACY.auc, cap: MODEL_ACCURACY.capture, own: true },
    ...data.bench.map((b) => ({
      name: b.model,
      note: /dechow/i.test(b.model) ? 'Simple rule, approximate' : 'Simple rule',
      auc: b.auc,
      cap: b.cap,
      own: false,
    })),
  ];
  return (
    <section className="sheet mt-9 p-5 sm:p-8">
      <table className="block w-full text-left md:table" data-testid="table-accuracy">
        <caption className="mb-5 block text-left md:table-caption">
          <span className="block font-serif text-[1.375rem] font-medium tracking-tight">Compared with two simple rules</span>
          <span className="mt-1 block text-[0.9375rem] text-muted-foreground">
            Tested on fiscal 2015–2020. AUC measures how well a ranking puts later cases above other filings: 0.50 is chance, 1.00 is perfect.
          </span>
        </caption>
        <thead className="sr-only md:not-sr-only md:table-header-group">
          <tr className="border-b-2 border-foreground/70 text-[0.9375rem]">
            <th scope="col" className="w-[28%] pb-2 font-semibold">Ranking</th>
            <th scope="col" className="w-[36%] pb-2 pr-10 font-semibold">AUC</th>
            <th scope="col" className="w-[36%] pb-2 font-semibold">Share of later cases in top 10%</th>
          </tr>
        </thead>
        <tbody className="block divide-y divide-border md:table-row-group">
          {rows.map((r) => (
            <tr key={r.name} className="block py-4 md:table-row" data-testid={`row-accuracy-${r.name.split(' ')[0].toLowerCase()}`}>
              <th scope="row" className="block font-normal md:table-cell md:py-5 md:pr-6">
                <span className={cn('block text-[1.0625rem] font-semibold leading-snug', r.own && 'text-primary')}>{r.name}</span>
                <span className="block text-sm text-muted-foreground">{r.note}</span>
              </th>
              <td className="block pt-3 md:table-cell md:py-5 md:pr-10">
                <span aria-hidden="true" className="mb-0.5 block text-sm text-muted-foreground md:hidden">AUC</span>
                <span className="flex items-center gap-4">
                  <span className="w-14 font-mono text-[1.0625rem] font-medium tabular-nums">{r.auc.toFixed(r.own ? 2 : 3)}</span>
                  <span aria-hidden="true" className="relative h-6 flex-1">
                    <span className="absolute inset-x-0 top-1/2 h-px bg-foreground/35" />
                    <span className="absolute inset-y-0 w-px bg-foreground" style={{ left: `${aucX(0.5)}%` }} />
                    <span
                      className={cn('absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full', r.own ? 'bg-primary' : 'bg-down')}
                      style={{ left: `${aucX(r.auc)}%` }}
                    />
                  </span>
                </span>
              </td>
              <td className="block pt-3 md:table-cell md:py-5">
                <span aria-hidden="true" className="mb-0.5 block text-sm text-muted-foreground md:hidden">Share of later cases in top 10%</span>
                <span className="flex items-center gap-4">
                  <span className="w-14 font-mono text-[1.0625rem] font-medium tabular-nums">{pct(r.cap)}</span>
                  <span aria-hidden="true" className="h-3.5 flex-1 rounded-sm bg-foreground/[0.07]">
                    <span className={cn('block h-full rounded-sm', r.own ? 'bg-primary' : 'bg-down')} style={{ width: `${capX(r.cap)}%` }} />
                  </span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-muted-foreground">On each AUC line, the upright mark is chance (0.50). The line runs from 0.40 to 0.80; the bars run from 0% to 30%.</p>
      <p className="mt-6 max-w-[72ch] border-t border-border pt-6 text-[1.0625rem]" data-testid="text-accuracy">{COPY.accuracy}</p>
    </section>
  );
}

function OutLink({ href, id, children }: { href: string; id: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 py-1" data-testid={`link-${id}`}>
      {children}
      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

export default function Method() {
  usePageTitle('How well it works');
  const { data, isPending, isError, isFetching, refetch } = useScreenData();

  return (
    <>
      <PageHeading title="How well it works">
        <p>
          Better than the simple rules it was tested against, and far from certain. Use it to decide where to look first, then read the filings.
          {data ? (
            <span className="mt-2 block text-foreground" data-testid="text-company-count">
              <strong className="font-semibold">{data.n.toLocaleString('en-US')}</strong> companies scored.
            </span>
          ) : null}
        </p>
      </PageHeading>

      {isPending ? <SheetSkeleton /> : isError ? <LoadError onRetry={() => void refetch()} busy={isFetching} /> : <Comparison data={data} />}

      <div className="mt-14 grid gap-x-16 gap-y-12 lg:grid-cols-[7fr_5fr]">
        <section>
          <h2 className="font-serif text-[1.625rem] font-medium tracking-tight">How it is built</h2>
          <dl className="mt-4 divide-y divide-border border-t border-border">
            {COPY.method.map((m) => {
              const cut = m.indexOf(':');
              return (
                <div key={m} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[8.5rem_1fr]">
                  <dt className="font-semibold">{m.slice(0, cut)}</dt>
                  <dd className="text-muted-foreground">{m.slice(cut + 1).trim()}</dd>
                </div>
              );
            })}
          </dl>
        </section>
        <section>
          <h2 className="font-serif text-[1.625rem] font-medium tracking-tight">Limits</h2>
          <ul className="mt-4 divide-y divide-border border-t border-border">
            {COPY.limits.map((l) => (
              <li key={l} className="py-4">{l}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-14 border-t-2 border-foreground/70 pt-6">
        <h2 className="font-serif text-[1.625rem] font-medium tracking-tight">Source and contact</h2>
        <p className="mt-3 max-w-[72ch] text-muted-foreground">{COPY.author}</p>
        <ul className="mt-4 flex flex-col gap-x-8 gap-y-1 sm:flex-row sm:flex-wrap">
          <li><OutLink href={COPY.repo} id="repo">Code for this screen</OutLink></li>
          <li><OutLink href={COPY.replicationRepo} id="replication">Replication code for the paper</OutLink></li>
          <li><OutLink href={COPY.linkedin} id="linkedin">Pelumi K. Bello on LinkedIn</OutLink></li>
          <li><a href={`mailto:${COPY.email}`} className="link inline-block py-1" data-testid="link-email">{COPY.email}</a></li>
        </ul>
      </section>
    </>
  );
}
