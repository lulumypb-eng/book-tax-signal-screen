import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { COPY } from '@/lib/screen';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Company lookup', id: 'lookup' },
  { href: '/check', label: 'Check your own numbers', id: 'check' },
  { href: '/highest', label: 'Highest ranked', id: 'highest' },
  { href: '/method', label: 'How well it works', id: 'method' },
];

function Mark() {
  return (
    <svg viewBox="0 0 30 24" className="h-6 w-[30px] shrink-0" fill="none" aria-hidden="true">
      <path d="M2 22V12M7.2 22v-5M12.4 22v-5M17.6 22v-5M28 22V12" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M22.8 23V1"
        stroke="hsl(322 55% 76%)"
        strokeWidth="2.8"
        className="transition-transform duration-500 group-hover:-translate-x-[5.2px]"
      />
    </svg>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const main = useRef<HTMLElement>(null);
  const previous = useRef(location);

  // On navigation, start at the top and hand keyboard focus to the new view,
  // unless the reader is still in the search box.
  useEffect(() => {
    if (previous.current === location) return;
    previous.current = location;
    if (document.activeElement?.getAttribute('role') === 'combobox') return;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [location]);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
        className="btn btn-primary absolute left-3 top-3 z-50 -translate-y-24 focus:translate-y-0"
        data-testid="link-skip"
      >
        Skip to content
      </a>
      <header className="on-dark bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-6xl flex-col gap-x-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <Link
            href="/"
            className="group flex w-fit items-center gap-3 rounded py-3.5 font-serif text-lg font-semibold tracking-tight"
            data-testid="link-home"
          >
            <Mark />
            <span>Book–Tax Signal Screen</span>
          </Link>
          <nav aria-label="Main" className="-mx-4 border-t border-sidebar-border sm:mx-0 lg:border-0">
            <ul className="grid grid-cols-4 lg:flex lg:gap-1">
              {NAV.map(({ href, label, id }) => {
                const active = href === '/' ? location === '/' || location.startsWith('/company') : location === href;
                return (
                  <li key={href} className="flex">
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      data-testid={`link-nav-${id}`}
                      className={cn(
                        'relative flex flex-1 items-center justify-center px-1.5 py-2.5 text-center text-[0.8125rem] leading-tight transition-colors sm:text-[0.9375rem] lg:px-3.5 lg:py-5',
                        'after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:origin-bottom after:bg-[hsl(322_55%_76%)] after:transition-transform lg:after:inset-x-3.5',
                        active
                          ? 'font-semibold after:scale-y-100'
                          : 'text-sidebar-foreground/80 after:scale-y-0 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                      )}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <aside aria-label="How to read this screen" className="border-b border-border bg-secondary">
        <p className="mx-auto max-w-6xl px-4 py-2.5 text-[0.875rem] leading-snug sm:px-6" data-testid="text-caveat">
          {COPY.notAllegation} <strong className="font-semibold">{COPY.notAdvice}</strong>
        </p>
      </aside>

      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 outline-none focus-visible:outline-none sm:px-6 sm:pt-11"
      >
        {children}
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 md:grid-cols-[2fr_1fr]">
          <p className="max-w-[72ch]">{COPY.author}</p>
          <p>{COPY.coverage}</p>
        </div>
      </footer>
    </div>
  );
}
