import {useMemo, useState} from 'react';
import {Check, ExternalLink, Pencil, Plus, Search, Trash2, X} from 'lucide-react';
import type {ShoppingItem, ShoppingPriority} from '../types';
import {
  SHOPPING_PRIORITIES,
  displayShoppingPrice,
  formatPrice,
  getPriorityMeta,
  sanitizeExternalUrl,
} from '../lib/maintenance';
import {Thumbnail} from './Thumbnail';

interface ShoppingViewProps {
  shopping: ShoppingItem[];
  onToggleBought: (item: ShoppingItem) => void;
  onAdd: () => void;
  onEdit: (item: ShoppingItem) => void;
  onDelete: (item: ShoppingItem) => void;
  onEnlargeImage: (src: string, alt: string) => void;
}

type PriorityFilter = 'all' | ShoppingPriority;

export function ShoppingView({
  shopping,
  onToggleBought,
  onAdd,
  onEdit,
  onDelete,
  onEnlargeImage,
}: ShoppingViewProps) {
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [roomFilter, setRoomFilter] = useState('Alla');
  const [tagFilter, setTagFilter] = useState('Alla');
  const [showBought, setShowBought] = useState(true);

  const rooms = useMemo(() => {
    const unique = Array.from(
      new Set(shopping.map((s) => s.room || 'Övrigt')),
    ).sort((a, b) => a.localeCompare(b, 'sv'));
    return ['Alla', ...unique];
  }, [shopping]);

  const tags = useMemo(() => {
    const set = new Set<string>(['#Latex']);
    for (const s of shopping) {
      for (const t of s.tags || []) {
        if (t.trim()) set.add(t);
      }
    }
    return ['Alla', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'sv'))];
  }, [shopping]);

  const isLatexTagActive = tagFilter.toLowerCase() === '#latex';
  const isConsumableTagActive = tagFilter.toLowerCase() === '#förbrukning';

  const counts = useMemo(() => {
    let active1to4 = 0;
    let prio5 = 0;
    let prio6 = 0;
    let bought = 0;
    for (const s of shopping) {
      if (s.bought) {
        bought++;
        continue;
      }
      if (s.priority === 5) prio5++;
      else if (s.priority === 6) prio6++;
      else active1to4++;
    }
    return {active1to4, prio5, prio6, bought};
  }, [shopping]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shopping
      .filter((s) => {
        if (!showBought && s.bought) return false;

        // Hide prio 5 unless 🟣 Framtid or #Latex is selected;
        // hide prio 6 unless ⚪ Förbrukning or #Förbrukning is selected
        if (priorityFilter === 'all') {
          if (s.priority === 5 && !isLatexTagActive) return false;
          if (s.priority === 6 && !isConsumableTagActive) return false;
        } else if (s.priority !== priorityFilter) {
          return false;
        }

        if (roomFilter !== 'Alla' && (s.room || 'Övrigt') !== roomFilter) {
          return false;
        }

        if (tagFilter !== 'Alla') {
          const hasTag = (s.tags || []).some(
            (t) => t.toLowerCase() === tagFilter.toLowerCase(),
          );
          if (!hasTag) return false;
        }

        if (!q) return true;
        const hay = `${s.id} ${s.title} ${s.room} ${s.notes} ${(s.tags || []).join(' ')} ${s.url || ''} ${s.itemId || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (a.bought !== b.bought) return a.bought ? 1 : -1;
        if (a.priority !== b.priority) return a.priority - b.priority;
        return a.title.localeCompare(b.title, 'sv');
      });
  }, [
    shopping,
    query,
    priorityFilter,
    roomFilter,
    tagFilter,
    showBought,
    isLatexTagActive,
    isConsumableTagActive,
  ]);

  const totals = useMemo(() => {
    let sumSek = 0;
    let hasSek = false;
    let otherCurrencyCount = 0;
    for (const s of filtered) {
      if (s.bought) continue;
      if (s.price !== null) {
        hasSek = true;
        sumSek += s.price * Math.max(1, s.qty || 1);
      } else if (s.priceText && s.priceText.trim()) {
        otherCurrencyCount++;
      }
    }
    return {sumSek: hasSek ? sumSek : null, otherCurrencyCount};
  }, [filtered]);

  return (
    <div className="space-y-4">
      {/* Compact Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <button
          type="button"
          onClick={() => setPriorityFilter('all')}
          className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3 text-left transition-colors hover:border-[#2f4266] sm:px-4"
        >
          <span className="block font-mono text-2xl font-semibold leading-none text-sky-400 tabular-nums">
            {counts.active1to4}
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">Aktiva (1–4)</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setPriorityFilter(priorityFilter === 5 ? 'all' : 5)
          }
          className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3 text-left transition-colors hover:border-[#2f4266] sm:px-4"
        >
          <span className="block font-mono text-2xl font-semibold leading-none text-purple-400 tabular-nums">
            {counts.prio5}
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">Framtid (5)</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setPriorityFilter(priorityFilter === 6 ? 'all' : 6)
          }
          className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3 text-left transition-colors hover:border-[#2f4266] sm:px-4"
        >
          <span className="block font-mono text-2xl font-semibold leading-none text-slate-300 tabular-nums">
            {counts.prio6}
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">Förbrukning (6)</span>
        </button>

        <button
          type="button"
          onClick={() => setShowBought((v) => !v)}
          className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3 text-left transition-colors hover:border-[#2f4266] sm:px-4"
        >
          <span className="block font-mono text-2xl font-semibold leading-none text-emerald-400 tabular-nums">
            {counts.bought}
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">
            Köpta {showBought ? '(visas)' : '(dolda)'}
          </span>
        </button>
      </div>

      {/* Search + Quick Add */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Sök inköp, rum, #tagg eller notering…"
            className="h-11 w-full rounded-xl border border-[#1f2d47] bg-[#111a2e] pl-10 pr-10 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400/70 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Rensa sökning"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0ea5e9] px-3.5 text-sm font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8]"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span className="hidden sm:inline">Lägg till köp</span>
          <span className="sm:hidden">Ny</span>
        </button>
      </div>

      {/* Priority Filter Chips */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => setPriorityFilter('all')}
          className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
            priorityFilter === 'all'
              ? 'bg-[#0ea5e9] text-[#04121f]'
              : 'border border-[#1f2d47] bg-[#111a2e] text-slate-300 hover:border-[#2f4266] hover:text-white'
          }`}
        >
          Alla (1–4)
        </button>
        {SHOPPING_PRIORITIES.map((p) => {
          const active = priorityFilter === p.value;
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => setPriorityFilter(p.value)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#0ea5e9] text-[#04121f]'
                  : 'border border-[#1f2d47] bg-[#111a2e] text-slate-300 hover:border-[#2f4266] hover:text-white'
              }`}
            >
              {p.fullLabel}
            </button>
          );
        })}
      </div>

      {/* Room & Custom Tag Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filtrera på rum"
          value={roomFilter}
          onChange={(e) => setRoomFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#1f2d47] bg-[#111a2e] px-2.5 text-xs text-slate-200 focus:border-sky-400/70 focus:outline-none"
        >
          {rooms.map((r) => (
            <option key={r} value={r}>
              {r === 'Alla' ? 'Alla rum' : r}
            </option>
          ))}
        </select>

        <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto">
          {tags.map((tag) => {
            const active = tagFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tag)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-sky-500/20 border border-sky-400/50 text-sky-300'
                    : 'border border-[#1f2d47] bg-[#111a2e] text-slate-400 hover:text-slate-200'
                }`}
              >
                {tag === 'Alla' ? 'Alla taggar' : tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Meta Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
        <span>
          Visar {filtered.length} objekt
          {priorityFilter === 'all' && !isLatexTagActive && counts.prio5 > 0
            ? ` · ${counts.prio5} i 🟣 Framtid dolda`
            : ''}
        </span>
        {totals.sumSek !== null && (
          <span className="font-medium text-slate-300">
            Summa kvar: {formatPrice(totals.sumSek)}
            {totals.otherCurrencyCount > 0
              ? ` (+ ${totals.otherCurrencyCount} i annan valuta)`
              : ''}
          </span>
        )}
      </div>

      {/* Shopping Items List */}
      {filtered.length > 0 ? (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const prio = getPriorityMeta(item.priority);
            const safeUrl = sanitizeExternalUrl(item.url);
            const priceDisplay = displayShoppingPrice(item);

            return (
              <article
                key={item.id}
                className={`flex items-start gap-3 rounded-xl border border-[#1f2d47] bg-[#111a2e] p-3.5 transition-colors hover:border-[#2e4166] ${
                  item.bought ? 'opacity-65' : ''
                }`}
              >
                <Thumbnail
                  id={item.id}
                  image={item.image}
                  name={item.title}
                  room={item.room}
                  tags={item.tags}
                  onEnlarge={onEnlargeImage}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
                    <span className={`font-medium ${prio.textClass}`}>
                      {prio.fullLabel}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-slate-400">{item.room || 'Övrigt'}</span>
                    {item.qty > 1 && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-medium text-slate-200">{item.qty} st</span>
                      </>
                    )}
                    {priceDisplay && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono font-medium text-slate-200">
                          {priceDisplay}
                        </span>
                      </>
                    )}
                    {item.itemId && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-[11px] text-sky-400">
                          {item.itemId}
                        </span>
                      </>
                    )}
                  </div>

                  <h3
                    className={`mt-1 text-[0.95rem] font-semibold leading-snug ${
                      item.bought ? 'text-slate-400 line-through' : 'text-slate-100'
                    }`}
                  >
                    {item.title}
                  </h3>

                  {item.tags && item.tags.length > 0 && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-sky-300/85">
                      {item.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setTagFilter(tag)}
                          className="hover:underline"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}

                  {item.notes && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-300/85">
                      {item.notes}
                    </p>
                  )}

                  {safeUrl && (
                    <div className="mt-2">
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-2.5 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-[#1f2f4e] hover:text-sky-200"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Öppna länk
                      </a>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-center gap-0.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => onToggleBought(item)}
                    aria-label={
                      item.bought
                        ? `Avmarkera ${item.title} som köpt`
                        : `Markera ${item.title} som köpt`
                    }
                    title={item.bought ? 'Markera som oköpt' : 'Markera som köpt'}
                    className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/[0.04]"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                        item.bought
                          ? 'border-emerald-500 bg-emerald-500 text-[#052e16]'
                          : 'border-[#334668] text-transparent hover:border-emerald-400'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    aria-label={`Redigera ${item.title}`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    aria-label={`Ta bort ${item.title}`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-5 py-10 text-center">
          <p className="text-sm font-medium text-slate-200">
            {shopping.length === 0
              ? 'Inköpslistan är tom ännu.'
              : 'Inga köp matchade filtret.'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {shopping.length === 0
              ? 'Lägg till något att köpa eller importera shopping-data via JSON.'
              : priorityFilter === 'all' && counts.prio5 > 0
                ? 'Tips: prio 5 visas när du väljer 🟣 Framtid eller taggen #Latex.'
                : 'Justera sökning, rum eller prioritet.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            {(query || priorityFilter !== 'all' || roomFilter !== 'Alla' || tagFilter !== 'Alla') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPriorityFilter('all');
                  setRoomFilter('Alla');
                  setTagFilter('Alla');
                }}
                className="rounded-lg border border-[#2a3b5c] bg-[#17233b] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#1e2d4a]"
              >
                Rensa filter
              </button>
            )}
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0ea5e9] px-4 py-2 text-xs font-semibold text-[#04121f] hover:bg-[#38bdf8]"
            >
              <Plus className="h-3.5 w-3.5" />
              Lägg till köp
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
