import { ChevronRight } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { MiniScale } from '@/components/screen/percentile-scale';
import { LoadError, PageHeading, RowsSkeleton } from '@/components/screen/states';
import { usePageTitle, useScreenData } from '@/hooks/use-screen-data';
import { bandLabels, describeReason, money, ord, topInBand } from '@/lib/screen';

export default function Highest() {
  usePageTitle('Highest ranked');
  const { data, isPending, isError, isFetching, refetch } = useScreenData();
  const [, navigate] = useLocation();
  // The band lives in the address so Back returns to the same list.
  const asked = Number(new URLSearchParams(useSearch()).get('band'));
  const last = data?.dec_edges.length ?? 10;
  const band = Number.isInteger(asked) && asked >= 1 && asked <= last ? asked : last;

  return (
    <>
      <PageHeading title="The ten highest ranked in each size band">
        <p>Companies are ranked only against others of similar total assets. Pick a band, then open a company to see what drove its rank.</p>
      </PageHeading>

      {isPending ? (
        <RowsSkeleton />
      ) : isError ? (
        <LoadError onRetry={() => void refetch()} busy={isFetching} />
      ) : (
        <>
          <fieldset className="mt-8">
            <legend className="mb-2.5 font-semibold">Total assets</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {bandLabels(data.dec_edges).map((label, i) => (
                <label key={label} className="cursor-pointer">
                  <input
                    type="radio"
                    name="band"
                    value={i + 1}
                    checked={band === i + 1}
                    onChange={() => navigate(`/highest?band=${i + 1}`, { replace: true })}
                    className="peer sr-only"
                    data-testid={`radio-band-${i + 1}`}
                  />
                  <span className="flex min-h-11 items-center justify-center rounded-md border border-input bg-card px-2 text-center text-[0.9375rem] tabular-nums transition-colors hover:border-foreground hover:bg-accent peer-checked:border-primary peer-checked:bg-primary peer-checked:font-semibold peer-checked:text-primary-foreground peer-focus-visible:outline peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <ol key={band} className="settle sheet mt-7 divide-y divide-border overflow-hidden" aria-label="Highest ranked companies" data-testid="list-highest">
            {topInBand(data.firms, band).map((f) => {
              const reason = f.up[0] ? describeReason(f.up[0]) : null;
              return (
                <li key={f.c}>
                  <Link
                    href={`/company/${f.c}`}
                    data-testid={`link-company-${f.c}`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-4 py-4 transition-colors hover:bg-accent focus-visible:-outline-offset-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem_1.25rem]"
                  >
                    <span className="min-w-0">
                      <span className="block font-serif text-[1.125rem] font-medium leading-snug">{f.n}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {f.ind}, {money(f.at)} total assets, fiscal {f.fy}
                      </span>
                    </span>
                    <span className="col-span-2 row-start-2 text-[0.9375rem] leading-snug md:col-span-1 md:row-start-auto">
                      {reason ? (
                        <>
                          <span className="block text-sm text-muted-foreground">Main reason</span>
                          {reason.what}
                        </>
                      ) : null}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-mono font-medium tabular-nums">
                        {ord(f.sp)}
                        <span className="sr-only"> percentile</span>
                      </span>
                      <span className="hidden flex-1 md:block">
                        <MiniScale sp={f.sp} />
                      </span>
                    </span>
                    <ChevronRight
                      className="hidden h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary md:block"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </>
  );
}
