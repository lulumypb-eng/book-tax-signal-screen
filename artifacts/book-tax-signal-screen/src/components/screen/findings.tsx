import { ArrowDown, ArrowUp } from 'lucide-react';
import { describeBookTax, describeReason, type BookTax, type Reason } from '@/lib/screen';
import { cn } from '@/lib/utils';

function ReasonList({ reasons, dir, max }: { reasons: Reason[]; dir: 'up' | 'dn'; max: number }) {
  const up = dir === 'up';
  const Icon = up ? ArrowUp : ArrowDown;
  const items = reasons.flatMap((r) => {
    const d = describeReason(r);
    return d ? [{ key: r[0], weight: Math.abs(r[3]), ...d }] : [];
  });
  return (
    <div data-testid={`list-reasons-${dir}`}>
      <h4 className={cn('flex items-center gap-2 border-b-2 pb-2 font-semibold', up ? 'border-primary text-primary' : 'border-down text-down')}>
        <Icon className="h-[1.125rem] w-[1.125rem]" strokeWidth={2.25} aria-hidden="true" />
        {up ? 'Raised the rank' : 'Lowered the rank'}
      </h4>
      {items.length === 0 ? (
        <p className="py-4 text-muted-foreground">None listed.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((r) => (
            <li key={r.key} className="py-4" data-testid={`text-reason-${dir}-${r.key}`}>
              <p className="text-[1.0625rem] font-semibold leading-snug">{r.what}</p>
              <span aria-hidden="true" className="my-2.5 block h-1 max-w-64 overflow-hidden rounded-full bg-foreground/10">
                <span
                  className={cn('grow-x block h-full rounded-full', up ? 'bg-primary' : 'bg-down')}
                  style={{ transform: `scaleX(${max ? r.weight / max : 0})` }}
                />
              </span>
              <p className="max-w-[62ch] text-[0.9375rem] text-muted-foreground">{r.why}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Reasons({ up, dn }: { up: Reason[]; dn: Reason[] }) {
  const max = Math.max(0, ...[...up, ...dn].map((r) => Math.abs(r[3])));
  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-serif text-[1.375rem] font-medium tracking-tight">Why it ranks here</h3>
        <p className="text-sm text-muted-foreground">A longer bar means a stronger effect.</p>
      </div>
      <div className="mt-5 grid gap-x-12 gap-y-8 md:grid-cols-[7fr_5fr]">
        <ReasonList reasons={up} dir="up" max={max} />
        <ReasonList reasons={dn} dir="dn" max={max} />
      </div>
    </section>
  );
}

export function BookTaxCheck({ bt, fiscalYear }: { bt: BookTax; fiscalYear: number }) {
  const d = describeBookTax(bt, fiscalYear);
  return (
    <section data-testid="section-book-tax">
      <h3 className="font-serif text-[1.375rem] font-medium tracking-tight">Book–tax check</h3>
      <dl className="mt-4 divide-y divide-border border-y border-border">
        {d.rows.map((r) => (
          <div key={r.title} className="py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <dt className="font-semibold">{r.title}</dt>
              <dd className="font-mono text-[1.0625rem] font-medium tabular-nums">{r.value}</dd>
            </div>
            <dd className="mt-1.5 max-w-[62ch] text-[0.9375rem] text-muted-foreground">{r.detail}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-[68ch] text-[0.9375rem]">{d.note}</p>
    </section>
  );
}
