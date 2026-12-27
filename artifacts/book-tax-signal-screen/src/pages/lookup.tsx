import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link, useLocation, useParams } from 'wouter';
import { CompanySearch } from '@/components/screen/company-search';
import { BookTaxCheck, Reasons } from '@/components/screen/findings';
import { PercentileScale } from '@/components/screen/percentile-scale';
import { RankHistory } from '@/components/screen/rank-history';
import { LoadError, PageHeading, SheetSkeleton } from '@/components/screen/states';
import { usePageTitle, useScreenData } from '@/hooks/use-screen-data';
import { bandLabels, COPY, edgarUrl, money, type Firm } from '@/lib/screen';

const APPLE_CIK = 320193;

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-semibold leading-snug">{children}</dd>
    </div>
  );
}

function CompanySheet({ firm, band }: { firm: Firm; band: string }) {
  return (
    <article className="sheet mt-9" aria-labelledby="company-name" data-testid={`card-company-${firm.c}`}>
      <div className="border-b border-border p-5 sm:p-8">
        <h2 id="company-name" className="font-serif text-[1.625rem] font-medium leading-tight tracking-[-0.015em] sm:text-[2.125rem]" data-testid="text-company-name">
          {firm.n}
        </h2>
        <dl className="mt-4 flex flex-wrap gap-x-9 gap-y-3">
          <Fact label="Fiscal year">{firm.fy}</Fact>
          <Fact label="Total assets">{money(firm.at)}</Fact>
          <Fact label="Industry">{firm.ind || 'n/a'}</Fact>
          <Fact label="SIC code">{firm.sic ?? 'n/a'}</Fact>
          <Fact label="CIK">{firm.c}</Fact>
          <Fact label="Filings">
            <a href={edgarUrl(firm.c)} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1" data-testid="link-edgar">
              10-Ks on SEC EDGAR
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Fact>
        </dl>
      </div>

      <div className="border-b border-border p-5 sm:p-8">
        <PercentileScale sp={firm.sp} band={band} caption="Percentile within its size band by total assets:" />
      </div>

      <div key={firm.c} className="settle">
        <div className="border-b border-border p-5 sm:p-8">
          <Reasons up={firm.up} dn={firm.dn} />
        </div>
        <div className="grid gap-x-14 gap-y-10 p-5 sm:p-8 lg:grid-cols-2">
          <RankHistory h={firm.h} current={firm.fy} />
          <BookTaxCheck bt={firm.bt} fiscalYear={firm.fy} />
        </div>
      </div>
    </article>
  );
}

export default function Lookup() {
  const params = useParams<{ cik?: string }>();
  const [, navigate] = useLocation();
  const { data, isPending, isError, isFetching, refetch } = useScreenData();
  const cik = params.cik === undefined ? APPLE_CIK : Number(params.cik);
  const firm = data?.firms.find((f) => f.c === cik);
  usePageTitle(params.cik !== undefined && firm ? firm.n : 'Company lookup');

  return (
    <>
      <div className="grid items-end gap-x-14 gap-y-7 lg:grid-cols-[1fr_27rem]">
        <PageHeading title="See which companies to look at first, and why">
          <p>Look up a US public company to see how its reported numbers rank against others of similar size.</p>
        </PageHeading>
        <CompanySearch firms={data?.firms} onSelect={(f) => navigate(`/company/${f.c}`)} />
      </div>

      <p role="status" className="sr-only">
        {firm ? `Showing ${firm.n}` : ''}
      </p>

      {isPending ? (
        <SheetSkeleton />
      ) : isError ? (
        <LoadError onRetry={() => void refetch()} busy={isFetching} />
      ) : firm ? (
        <CompanySheet firm={firm} band={bandLabels(data.dec_edges)[firm.dec - 1]} />
      ) : (
        <div className="sheet mt-9 p-6 sm:p-8" data-testid="status-company-missing">
          <h2 className="font-serif text-xl font-medium">No company here with CIK {params.cik}</h2>
          <p className="mt-2 text-muted-foreground">{COPY.noMatch}</p>
          <Link href="/" className="link mt-4 inline-block" data-testid="link-back-lookup">
            Go to company lookup
          </Link>
        </div>
      )}
    </>
  );
}
