import type { ReactNode } from 'react';

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="max-w-[44rem]">
      <h1 className="font-serif text-[1.875rem] font-medium leading-[1.12] tracking-[-0.02em] sm:text-[2.625rem]">{title}</h1>
      {children ? <div className="mt-3 text-[1.0625rem] text-muted-foreground">{children}</div> : null}
    </div>
  );
}

export function LoadError({ onRetry, busy }: { onRetry: () => void; busy?: boolean }) {
  return (
    <div role="alert" className="sheet mt-8 max-w-xl p-6 sm:p-8" data-testid="status-load-error">
      <h2 className="font-serif text-xl font-medium">The company data did not load</h2>
      <p className="mt-2 text-muted-foreground">Check your connection, then try again.</p>
      <button type="button" className="btn btn-primary mt-5" onClick={onRetry} data-testid="button-retry">
        {busy ? 'Trying again' : 'Try again'}
      </button>
    </div>
  );
}

export function SheetSkeleton() {
  return (
    <div role="status" className="sheet mt-8 p-5 sm:p-8" data-testid="status-loading">
      <span className="sr-only">Loading company data</span>
      <div className="skeleton h-9 w-2/3 max-w-sm" />
      <div className="skeleton mt-4 h-5 w-full max-w-xl" />
      <div className="skeleton mt-10 h-16 w-40" />
      <div className="skeleton mt-6 h-14 w-full" />
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="skeleton h-44" />
        <div className="skeleton h-44" />
      </div>
    </div>
  );
}

export function RowsSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <div role="status" className="sheet mt-6 divide-y divide-border" data-testid="status-loading">
      <span className="sr-only">Loading company data</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-6 px-5 py-5">
          <div className="skeleton h-5 flex-1" />
          <div className="skeleton h-5 w-24" />
        </div>
      ))}
    </div>
  );
}
