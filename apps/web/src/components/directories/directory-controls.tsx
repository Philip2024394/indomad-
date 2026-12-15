import { Search } from 'lucide-react';

/**
 * Search + sort + category-filter bar shared by the Product and Factory
 * directories.
 *
 * All controls are server-rendered <form> elements that submit via GET.
 * No client JS required to filter — matches the existing `?q=`-style
 * behaviour, keeps the page a server component, and leaves history
 * traversal (back/forward) sensible. The server reads searchParams and
 * applies the filter before rendering.
 *
 * The "All categories" / "Featured" neutral options emit no `value`
 * attribute, so when the user leaves them at their defaults the GET
 * submission omits the key entirely — keeps the URL clean (`/factories`
 * rather than `/factories?q=&category=&sort=featured`).
 */
export function DirectoryControls({
  action,
  q,
  category,
  sort,
  categoryOptions,
  sortOptions,
  placeholder,
}: {
  action: string;
  q: string;
  category: string;
  sort: string;
  categoryOptions: ReadonlyArray<{ value: string; label: string }>;
  sortOptions: ReadonlyArray<{ value: string; label: string }>;
  placeholder: string;
}) {
  return (
    <form
      role="search"
      action={action}
      method="get"
      className="flex w-full flex-col gap-2 sm:flex-row sm:items-stretch sm:flex-wrap"
    >
      <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
        />
        <input
          name="q"
          type="search"
          inputMode="search"
          autoComplete="off"
          defaultValue={q}
          placeholder={placeholder}
          aria-label="Search"
          className="h-10 w-full rounded-lg border border-white/15 bg-brand-navy/70 py-2 pl-9 pr-3 text-sm text-white placeholder:text-white/40 focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold"
        />
      </div>
      <select
        name="category"
        defaultValue={category}
        aria-label="Filter by category"
        className="h-10 rounded-lg border border-white/15 bg-brand-navy/70 px-3 py-2 text-sm text-white focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold"
      >
        {categoryOptions.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-brand-navy">
            {opt.label}
          </option>
        ))}
      </select>
      <select
        name="sort"
        defaultValue={sort}
        aria-label="Sort"
        className="h-10 rounded-lg border border-white/15 bg-brand-navy/70 px-3 py-2 text-sm text-white focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold"
      >
        {sortOptions.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-brand-navy">
            {opt.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-gold px-5 text-sm font-bold uppercase tracking-wide text-brand-navy shadow-md transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-brand-navy active:translate-y-px sm:px-6"
      >
        <Search aria-hidden="true" className="h-4 w-4" />
        Apply
      </button>
    </form>
  );
}
