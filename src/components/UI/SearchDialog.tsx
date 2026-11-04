import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from '@/lib/router-compat';
import { Loader2, Tv, Globe2, SearchX } from 'lucide-react';
import { searchCatalog, type SearchResults } from '@/lib/search.functions';
import { GENRES } from '@/data/genres';
import { toChannelSlug } from '@/utils/channelSlug';
import { toSlug } from '@/utils/countrySlug';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';

type Scope = 'all' | 'channels' | 'countries';

const SCOPES: Array<{ value: Scope; key: string }> = [
  { value: 'all', key: 'search.filtersAll' },
  { value: 'channels', key: 'search.filtersChannels' },
  { value: 'countries', key: 'search.filtersCountries' },
];

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 250;

const langFromPath = (pathname: string): string => {
  const first = pathname.split('/').filter(Boolean)[0];
  return first || 'en';
};

/**
 * Unified search dialog: channels + countries in one command palette.
 * Opens on the trigger button or with ⌘K / Ctrl+K anywhere it is mounted.
 */
export const SearchDialog = ({ trigger }: { trigger?: ReactNode }) => {
  const { t } = useTranslation();
  const location = useLocation();
  const langPrefix = langFromPath(location.pathname);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [genre, setGenre] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searched, setSearched] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  // Global keyboard shortcut.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Reset transient state when the dialog closes.
  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults(null);
      setSearched(false);
      setLoading(false);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    }
  }, [open]);

  const runSearch = useCallback(
    async (rawQuery: string, currentScope: Scope, currentGenre: string | null) => {
      const q = rawQuery.trim();
      if (q.length < MIN_QUERY_LENGTH) {
        setResults(null);
        setSearched(false);
        setLoading(false);
        return;
      }
      const requestId = ++requestIdRef.current;
      setLoading(true);
      try {
        const data = await searchCatalog({
          data: {
            query: q,
            scope: currentScope === 'all' ? undefined : currentScope,
            genre: currentGenre ?? undefined,
          },
        });
        if (requestId === requestIdRef.current) {
          setResults(data);
          setSearched(true);
        }
      } catch {
        if (requestId === requestIdRef.current) {
          setResults({ countries: [], channels: [] });
          setSearched(true);
        }
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    },
    [],
  );

  const onQueryChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void runSearch(value, scope, genre);
    }, DEBOUNCE_MS);
  };

  const changeScope = (next: Scope) => {
    setScope(next);
    void runSearch(query, next, genre);
  };

  const changeGenre = (next: string | null) => {
    setGenre(next);
    void runSearch(query, scope, next);
  };

  const watchUrl = (countrySlug: string, channelName?: string) =>
    channelName
      ? `/${langPrefix}/watch/${countrySlug}/${toChannelSlug(channelName)}`
      : `/${langPrefix}/watch/${countrySlug}`;

  const go = (countrySlug: string, channelName?: string) => {
    setOpen(false);
    window.location.assign(watchUrl(countrySlug, channelName));
  };

  const hasResults =
    !!results && (results.countries.length > 0 || results.channels.length > 0);
  const trimmed = query.trim();

  return (
    <>
      {trigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('search.open')}
          className="contents"
        >
          {trigger}
        </button>
      )}

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        aria-label={t('search.open')}
      >
        <CommandInput
          value={query}
          onValueChange={onQueryChange}
          placeholder={t('search.placeholder')}
        />

        {/* Filters: scope + genre chips */}
        <div className="flex flex-wrap items-center gap-1.5 border-b px-3 py-2">
          {SCOPES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => changeScope(s.value)}
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs transition-colors',
                scope === s.value
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-border text-muted-foreground hover:bg-secondary',
              )}
            >
              {t(s.key)}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          <button
            type="button"
            onClick={() => changeGenre(null)}
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-xs transition-colors',
              genre === null
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border text-muted-foreground hover:bg-secondary',
            )}
          >
            {t('search.genreAll')}
          </button>
          {GENRES.map((g) => (
            <button
              key={g.slug}
              type="button"
              onClick={() => changeGenre(g.slug)}
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs transition-colors',
                genre === g.slug
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-border text-muted-foreground hover:bg-secondary',
              )}
            >
              {t(`genrePage.genres.${g.slug}`)}
            </button>
          ))}
        </div>

        <CommandList className="max-h-[360px]">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('search.loading')}
            </div>
          )}

          {!loading && !searched && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              {trimmed.length > 0 && trimmed.length < MIN_QUERY_LENGTH
                ? t('search.minChars')
                : t('search.hint')}
            </div>
          )}

          {!loading && searched && !hasResults && (
            <CommandEmpty className="flex flex-col items-center gap-2 py-8 text-sm text-muted-foreground">
              <SearchX className="h-6 w-6 opacity-40" />
              {t('search.empty')}
            </CommandEmpty>
          )}

          {!loading && hasResults && (
            <>
              {(scope === 'all' || scope === 'countries') && results!.countries.length > 0 && (
                <CommandGroup heading={t('search.countries')}>
                  {results!.countries.map((c) => (
                    <CommandItem
                      key={`country-${c.slug}`}
                      value={`country-${c.slug}`}
                      onSelect={() => go(c.slug)}
                      className="gap-3"
                    >
                      <Globe2 className="h-4 w-4 text-primary shrink-0" />
                      {c.flag && (
                        <img
                          src={c.flag}
                          alt=""
                          loading="lazy"
                          className="h-4 w-6 rounded object-cover"
                        />
                      )}
                      <span className="truncate">{c.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {(scope === 'all' || scope === 'channels') && results!.channels.length > 0 && (
                <CommandGroup heading={t('search.channels')}>
                  {results!.channels.map((ch) => (
                    <CommandItem
                      key={`channel-${ch.countrySlug}-${toChannelSlug(ch.name)}`}
                      value={`channel-${ch.countrySlug}-${toChannelSlug(ch.name)}`}
                      onSelect={() => go(ch.countrySlug, ch.name)}
                      className="gap-3"
                    >
                      <Tv className="h-4 w-4 text-accent shrink-0" />
                      <span className="truncate">{ch.displayName}</span>
                      {ch.countryFlag && (
                        <img
                          src={ch.countryFlag}
                          alt=""
                          loading="lazy"
                          className="ml-auto h-4 w-6 shrink-0 rounded object-cover"
                        />
                      )}
                      <span className="text-xs text-muted-foreground shrink-0 hidden sm:inline">
                        {ch.country}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              <div className="sr-only">
                {results!.countries.map((c) => (
                  <a key={`sr-${c.slug}`} href={watchUrl(c.slug)}>{c.name}</a>
                ))}
                {results!.channels.map((ch) => (
                  <a
                    key={`sr-ch-${ch.countrySlug}-${toChannelSlug(ch.name)}`}
                    href={watchUrl(ch.countrySlug, ch.name)}
                  >
                    {ch.displayName}
                  </a>
                ))}
              </div>
            </>
          )}
        </CommandList>

        <div className="border-t px-3 py-2 text-[11px] text-muted-foreground">
          {t('search.shortcut')}
        </div>
      </CommandDialog>
    </>
  );
};
