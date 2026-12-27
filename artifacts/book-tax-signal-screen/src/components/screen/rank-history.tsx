import { COPY, HISTORY_YEARS, ord } from '@/lib/screen';
import { cn } from '@/lib/utils';

export function RankHistory({ h, current }: { h: Record<string, number>; current: number }) {
  const pts = HISTORY_YEARS.map((y, i) => ({ y, x: ((i + 0.5) / HISTORY_YEARS.length) * 100, v: h[y] ?? null }));

  return (
    <section data-testid="section-history">
      <h3 className="font-serif text-[1.375rem] font-medium tracking-tight">Rank history</h3>
      <p className="mt-1 text-sm text-muted-foreground">Percentile within size band, by fiscal year. Dashed line marks the 90th percentile.</p>

      <div aria-hidden="true" className="mt-5 flex">
        <div className="relative h-52 w-9 shrink-0 font-mono text-[0.8125rem] text-muted-foreground">
          {[0, 50, 90].map((n) => (
            <span key={n} className="absolute translate-y-1/2" style={{ bottom: `${n * 0.86}%` }}>
              {n}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52">
            {/* The plot uses the lower 86% so a value label always fits above a point. */}
            <div className="absolute inset-x-0 bottom-0 h-[86%] border-b border-foreground/70">
              <div className="absolute inset-x-0 top-0 h-[10%] bg-primary/[0.08]" />
              <div className="absolute inset-x-0 top-[10%] border-t-[1.5px] border-dashed border-primary" />
              <div className="absolute inset-x-0 top-1/2 border-t border-border" />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {pts.slice(1).map((p, i) => {
                  const a = pts[i];
                  return a.v == null || p.v == null ? null : (
                    <line
                      key={p.y}
                      x1={a.x}
                      y1={100 - a.v}
                      x2={p.x}
                      y2={100 - p.v}
                      stroke="hsl(var(--foreground))"
                      strokeWidth={1.75}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                })}
              </svg>
              {pts.map((p) =>
                p.v == null ? (
                  <span key={p.y} className="absolute bottom-2 -translate-x-1/2 text-sm text-muted-foreground" style={{ left: `${p.x}%` }}>
                    n/a
                  </span>
                ) : (
                  <span key={p.y} className="absolute" style={{ left: `${p.x}%`, bottom: `${p.v}%` }}>
                    <span
                      className={cn(
                        'absolute -left-[5.5px] -top-[5.5px] h-[11px] w-[11px] rounded-full border-2',
                        p.y === current ? 'border-primary bg-primary' : 'border-foreground bg-card',
                      )}
                    />
                    <span
                      className={cn(
                        'absolute bottom-2 -translate-x-1/2 rounded bg-card/85 px-1 font-mono text-sm leading-tight tabular-nums',
                        p.y === current && 'font-semibold text-primary',
                      )}
                    >
                      {p.v}
                    </span>
                  </span>
                ),
              )}
            </div>
          </div>
          <div className="grid grid-cols-6 pt-2 text-center font-mono text-[0.8125rem] text-muted-foreground">
            {pts.map((p) => (
              <span key={p.y} className={cn(p.y === current && 'font-semibold text-primary')}>
                {p.y}
              </span>
            ))}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <caption>Percentile within size band by fiscal year</caption>
        <tbody>
          {pts.map((p) => (
            <tr key={p.y}>
              <th scope="row">{p.y}</th>
              <td>{p.v == null ? 'n/a' : ord(p.v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 max-w-[62ch] text-[0.9375rem] text-muted-foreground">{COPY.historyNote}</p>
    </section>
  );
}
