import {useMemo, useState} from 'react';
import {ChevronRight, Search, X} from 'lucide-react';
import type {HomeItem, MaintenanceTask} from '../types';
import {getDueInfo, sortItemsById} from '../lib/maintenance';

interface ItemsViewProps {
  items: HomeItem[];
  tasks: MaintenanceTask[];
  onSelectItem: (item: HomeItem) => void;
}

export function ItemsView({items, tasks, onSelectItem}: ItemsViewProps) {
  const [query, setQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState('Alla');

  const rooms = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.room || 'Övrigt'))).sort((a, b) =>
      a.localeCompare(b, 'sv'),
    );
    return ['Alla', ...unique];
  }, [items]);

  const taskStatsByItem = useMemo(() => {
    const map = new Map<string, {total: number; overdue: number}>();
    for (const t of tasks) {
      const prev = map.get(t.itemId) || {total: 0, overdue: 0};
      prev.total++;
      if (getDueInfo(t).status === 'overdue') prev.overdue++;
      map.set(t.itemId, prev);
    }
    return map;
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortItemsById(
      items.filter((i) => {
        if (roomFilter !== 'Alla' && (i.room || 'Övrigt') !== roomFilter) return false;
        if (!q) return true;
        return `${i.id} ${i.name} ${i.model} ${i.notes} ${i.room}`.toLowerCase().includes(q);
      }),
    );
  }, [items, roomFilter, query]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Sök pryl, märke, modell, notering eller #nr…"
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

      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {rooms.map((room) => {
          const active = room === roomFilter;
          return (
            <button
              key={room}
              type="button"
              onClick={() => setRoomFilter(room)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#0ea5e9] text-[#04121f]'
                  : 'border border-[#1f2d47] bg-[#111a2e] text-slate-300 hover:border-[#2f4266] hover:text-white'
              }`}
            >
              {room}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
        <span>
          Visar {filtered.length} av {items.length} prylar
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {filtered.map((item) => {
            const stat = taskStatsByItem.get(item.id) || {total: 0, overdue: 0};
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="group flex h-full flex-col rounded-xl border border-[#1f2d47] bg-[#111a2e] p-4 text-left transition-colors duration-150 hover:border-[#2f4368] hover:bg-[#142038]"
              >
                <div className="flex w-full items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-mono font-semibold text-sky-400">{item.id}</span>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <span>{item.room}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className={stat.overdue > 0 ? 'text-rose-400 font-medium' : ''}>
                      {stat.total} rutin{stat.total === 1 ? '' : 'er'}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-300" />
                  </div>
                </div>

                <h3 className="mt-2 text-[0.98rem] font-semibold leading-snug text-slate-100">
                  {item.name}
                </h3>

                {item.model && (
                  <p className="mt-0.5 text-xs text-slate-400">{item.model}</p>
                )}

                {item.notes && (
                  <p className="mt-2 line-clamp-2 text-[0.83rem] leading-relaxed text-slate-300/85">
                    {item.notes}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-5 py-10 text-center">
          <p className="text-sm font-medium text-slate-200">Inga prylar hittades.</p>
          <p className="mt-1 text-xs text-slate-400">Testa ett annat rum eller sökord.</p>
        </div>
      )}
    </div>
  );
}
