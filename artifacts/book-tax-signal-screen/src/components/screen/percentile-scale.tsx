import { useEffect, useState } from 'react';
import { level, ord } from '@/lib/screen';
import { cn } from '@/lib/utils';

const TICKS = Array.from({ length: 101 }, (_, i) => i);
const LABELS = [0, 25, 50, 70, 90];

export function LevelLabel({ sp, className }: { sp: number; className?: string }) {
  const l = level(sp);
  return (
    <span
      data-testid="status-level"
      className={cn(
        'inline-flex w-fit items-center whitespace-nowrap rounded-full border px-3 py-0.5 text-[0.9375rem] font-semibold',
        l.level === 'high' && 'border-primary bg-primary text-primary-foreground',
        l.level === 'elevated' && 'border-primary bg-primary/10 text-primary',
        l.level === 'typical' && 'border-down/60 bg-down/10 text-down',
        className,
      )}
    >
      {l.label}
    </span>
  );
}

/** Reading plus an engraved 0-100 scale. The index line slides when the reading changes. */
export function PercentileScale({ sp, band, caption }: { sp: number; band: string; caption: string }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setAt(sp));
    return () => cancelAnimationFrame(id);
  }, [sp]);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <p className="font-serif text-[4rem] font-medium leading-[0.85] tracking-[-0.04em] sm:text-[5.25rem]" data-testid="text-percentile">
          {ord(sp)}
        </p>
        <div className="space-y-1.5">
          <LevelLabel sp={sp} />
          <p className="leading-snug text-muted-foreground">
            {caption} <span className="whitespace-nowrap font-semibold text-foreground">{band}</span>
          </p>
        </div>
      </div>

      <div className="mt-7 px-2" aria-hidden="true">
        <div className="relative hidden h-6 text-[0.8125rem] text-muted-foreground sm:block">
          <span className="absolute left-0">Typical range</span>
          <span className="absolute left-[70%]">Above typical</span>
          <span className="absolute left-[90%] whitespace-nowrap">Top 10%</span>
        </div>
        <div className="relative h-14 overflow-visible border-b-[1.5px] border-foreground">
          <div className="absolute inset-y-0 left-[70%] w-[20%] bg-primary/[0.06]" />
          <div className="absolute inset-y-0 left-[90%] w-[10%] bg-primary/[0.15]" />
          <svg viewBox="0 0 100 56" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            {TICKS.map((t) => (
              <line
                key={t}
                x1={t}
                x2={t}
                y1={t % 10 === 0 ? 26 : t % 5 === 0 ? 36 : 44}
                y2={56}
                stroke="hsl(var(--foreground))"
                strokeOpacity={t % 5 === 0 ? 0.85 : 0.42}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <div className="needle pointer-events-none absolute inset-0" style={{ transform: `translateX(${at}%)` }}>
            <div className="absolute -bottom-2 -left-[1.5px] -top-1 w-[3px] rounded-full bg-primary" />
            <div className="absolute -left-[7px] -top-2 h-0 w-0 border-x-[7px] border-t-[10px] border-x-transparent border-t-primary" />
          </div>
        </div>
        <div className="relative h-7 pt-2.5 font-mono text-[0.8125rem] text-muted-foreground">
          {LABELS.map((n) => (
            <span key={n} className="absolute -translate-x-1/2" style={{ left: `${n}%` }}>
              {n}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Small version for lists. */
export function MiniScale({ sp }: { sp: number }) {
  return (
    <span aria-hidden="true" className="relative block h-4 w-full border-b border-foreground/60">
      <span className="absolute inset-y-0 left-[90%] w-[10%] bg-primary/20" />
      <span className="absolute inset-0" style={{ transform: `translateX(${sp}%)` }}>
        <span className="absolute inset-y-0 -left-px w-[3px] rounded-full bg-primary" />
      </span>
    </span>
  );
}
