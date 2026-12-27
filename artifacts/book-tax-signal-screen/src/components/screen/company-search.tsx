import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Search } from 'lucide-react';
import { COPY, money, searchFirms, type Firm } from '@/lib/screen';
import { cn } from '@/lib/utils';

export function CompanySearch({ firms, onSelect }: { firms: Firm[] | undefined; onSelect: (f: Firm) => void }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const matches = useMemo(() => (firms ? searchFirms(firms, query) : []), [firms, query]);
  const ready = !!firms && query.trim().length >= 2;
  const showList = open && ready && matches.length > 0;
  const showEmpty = open && ready && matches.length === 0;

  useEffect(() => {
    if (showList) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, showList]);

  const choose = (f: Firm) => {
    onSelect(f);
    setQuery('');
    setOpen(false);
    setActive(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (open && ready) setOpen(false);
      else setQuery('');
      return;
    }
    if (!matches.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => (a + step + matches.length) % matches.length);
    } else if (e.key === 'Enter' && showList && !e.nativeEvent.isComposing) {
      e.preventDefault();
      choose(matches[active]);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="mb-1.5 block font-semibold">
        Company name
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${id}-${matches[active].c}` : undefined}
          aria-describedby={`${id}-hint`}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Type at least two letters"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="field min-h-[3.25rem] pl-11 text-[1.0625rem] placeholder:text-muted-foreground"
          data-testid="input-company-search"
        />
      </div>
      <p id={`${id}-hint`} className="mt-2 text-sm text-muted-foreground">
        {COPY.coverage}
      </p>
      <p role="status" className="sr-only">
        {showList ? `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}. Use the arrow keys to choose.` : showEmpty ? COPY.noMatch : ''}
      </p>

      <ul
        id={`${id}-list`}
        ref={list}
        role="listbox"
        aria-label="Matching companies"
        hidden={!showList}
        className="absolute inset-x-0 top-[5.25rem] z-30 max-h-[min(26rem,60dvh)] overflow-y-auto overscroll-contain rounded-md border border-popover-border bg-popover p-1.5 shadow-[0_18px_40px_-18px_hsl(197_48%_13%/0.45)]"
      >
        {matches.map((f, i) => (
          <li
            key={f.c}
            id={`${id}-${f.c}`}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => active !== i && setActive(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(f)}
            data-testid={`option-company-${f.c}`}
            className={cn(
              'flex cursor-pointer items-baseline justify-between gap-4 rounded px-3 py-2.5',
              i === active && 'bg-accent shadow-[inset_3px_0_0_hsl(var(--primary))]',
            )}
          >
            <span className="min-w-0">
              <span className="block font-semibold leading-snug">{f.n}</span>
              <span className="block text-sm text-muted-foreground">{f.ind}</span>
            </span>
            <span className="shrink-0 font-mono text-sm tabular-nums text-muted-foreground">
              <span className="sr-only">Total assets </span>
              {money(f.at)}
            </span>
          </li>
        ))}
      </ul>
      {showEmpty ? (
        <p
          className="absolute inset-x-0 top-[5.25rem] z-30 rounded-md border border-popover-border bg-popover px-4 py-3.5 shadow-[0_18px_40px_-18px_hsl(197_48%_13%/0.45)]"
          data-testid="text-no-match"
        >
          {COPY.noMatch}
        </p>
      ) : null}
    </div>
  );
}
