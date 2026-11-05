import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from '@/lib/router-compat';
import { useNavigate } from '@/lib/router-compat';
import { Loader2, Tv, Globe2, SearchX } from 'lucide-react';
import { searchCatalog, type SearchResults } from '@/lib/search.functions';
import { GENRES } from '@/data/genres';
import { toChannelSlug } from '@/utils/channelSlug';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Scope = 'all' | 'channels' | 'countries';

const SCOPES: Array<{ value: Scope; key: string }> = [
  { value: 'all', key: 'search.filtersAll' },
  { value: 'channels', key: 'search.filtersChannels' },
  { value: 'countries', key: 'search.filtersCountries' },
];

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 250;
const OPEN_SEARCH_EVENT = 'cartotv:open-search';

export const openSearchDialog = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
  }
};

const langFromPath = (pathname: string): string => {
  const first = pathname.split('/').filter(Boolean)[0];
  return first || 'en';
};

/**
 * Unified search dialog: channels + countries in one command palette.
 * Mounted once in the root layout so the shortcut works on every route.
 */
export const SearchDialog = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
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
    const onOpen = () => setOpen(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Reset transient state when the dialog closes.
  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults(null);
      setSearched(false);
      setLoading(false);
      requestIdRef.current += 1;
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
    navigate(watchUrl(countrySlug, channelName));
  };

  const countries = results?.countries ?? [];
  const channels = results?.channels ?? [];
  const hasResults =
    countries.length > 0 || channels.length > 0;
  const trimmed = query.trim();

  return (
    <>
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
            <Button
              key={s.value}
              type="button"
              variant={scope === s.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => changeScope(s.value)}
              aria-pressed={scope === s.value}
              className="h-7 rounded-full px-2.5 text-xs"
            >
              {t(s.key)}
            </Button>
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          <Button
            type="button"
            variant={genre === null ? 'default' : 'outline'}
            size="sm"
            onClick={() => changeGenre(null)}
            aria-pressed={genre === null}
            className="h-7 rounded-full px-2.5 text-xs"
          >
            {t('search.genreAll')}
          </Button>
          {GENRES.map((g) => (
            <Button
              key={g.slug}
              type="button"
              variant={genre === g.slug ? 'default' : 'outline'}
              size="sm"
              onClick={() => changeGenre(g.slug)}
              aria-pressed={genre === g.slug}
              className="h-7 rounded-full px-2.5 text-xs"
            >
              {t(`genrePage.genres.${g.slug}`)}
            </Button>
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
              {(scope === 'all' || scope === 'countries') && countries.length > 0 && (
                <CommandGroup heading={t('search.countries')}>
                  {countries.map((c) => (
                    <CommandItem
                      key={`country-${c.slug}`}
                      value={`country-${c.name}-${c.slug}`}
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
              {(scope === 'all' || scope === 'channels') && channels.length > 0 && (
                <CommandGroup heading={t('search.channels')}>
                  {channels.map((ch) => (
                    <CommandItem
                      key={`channel-${ch.countrySlug}-${toChannelSlug(ch.name)}`}
                      value={`channel-${ch.displayName}-${ch.country}`}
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
                {countries.map((c) => (
                  <a key={`sr-${c.slug}`} href={watchUrl(c.slug)}>{c.name}</a>
                ))}
                {channels.map((ch) => (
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
