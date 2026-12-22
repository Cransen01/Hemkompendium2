import {useMemo, useState} from 'react';
import {Plus, Search, X} from 'lucide-react';
import type {HomeItem, IntervalFilter, MaintenanceTask} from '../types';
import {getDueInfo} from '../lib/maintenance';
import {TaskRow} from './TaskRow';

interface TasksViewProps {
  items: HomeItem[];
  tasks: MaintenanceTask[];
  onToggleDone: (task: MaintenanceTask) => void;
  onEditTask: (task: MaintenanceTask) => void;
  onDeleteTask: (task: MaintenanceTask) => void;
  onOpenItem: (itemId: string) => void;
  onOpenAddTask: () => void;
}

const FILTERS: {id: IntervalFilter; label: string}[] = [
  {id: 'all', label: 'Alla'},
  {id: 'due', label: 'Försenat / Snart'},
  {id: '7', label: 'Vecka'},
  {id: '30', label: 'Månad'},
  {id: '90', label: '3 mån'},
  {id: '180', label: '6 mån'},
  {id: '365', label: 'År'},
];

export function TasksView({
  items,
  tasks,
  onToggleDone,
  onEditTask,
  onDeleteTask,
  onOpenItem,
  onOpenAddTask,
}: TasksViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<IntervalFilter>('all');

  const itemMap = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);

  const stats = useMemo(() => {
    let overdue = 0;
    let soon = 0;
    let ok = 0;
    for (const t of tasks) {
      const s = getDueInfo(t).status;
      if (s === 'overdue') overdue++;
      else if (s === 'soon') soon++;
      else ok++;
    }
    return {overdue, soon, ok};
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (filter === 'due') {
          const s = getDueInfo(t).status;
          if (s !== 'overdue' && s !== 'soon') return false;
        } else if (filter !== 'all' && String(t.intervalDays) !== filter) {
          return false;
        }
        if (!q) return true;
        const item = itemMap.get(t.itemId);
        const hay = `${t.title} ${t.notes || ''} ${t.itemId} ${t.category || ''} ${
          item ? `${item.name} ${item.model} ${item.room}` : ''
        }`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => getDueInfo(a).daysLeft - getDueInfo(b).daysLeft);
  }, [tasks, filter, query, itemMap]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <button
          type="button"
          onClick={() => setFilter(filter === 'due' ? 'all' : 'due')}
          className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3.5 text-left transition-colors hover:border-[#2f4266] sm:px-4"
        >
          <span className="block font-mono text-2xl font-semibold leading-none text-rose-400 tabular-nums sm:text-[1.75rem]">
            {stats.overdue}
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">Försenade</span>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === 'due' ? 'all' : 'due')}
          className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3.5 text-left transition-colors hover:border-[#2f4266] sm:px-4"
        >
          <span className="block font-mono text-2xl font-semibold leading-none text-amber-300 tabular-nums sm:text-[1.75rem]">
            {stats.soon}
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">Inom 7 dagar</span>
        </button>

        <button
          type="button"
          onClick={() => setFilter('all')}
          className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3.5 text-left transition-colors hover:border-[#2f4266] sm:px-4"
        >
          <span className="block font-mono text-2xl font-semibold leading-none text-emerald-400 tabular-nums sm:text-[1.75rem]">
            {stats.ok}
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">I fas</span>
        </button>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Sök uppgift, #nummer, pryl eller rum…"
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

        <div className="flex items-center justify-between gap-3">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#0ea5e9] text-[#04121f]'
                      : 'bg-[#111a2e] text-slate-300 border border-[#1f2d47] hover:border-[#2f4266] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <span className="hidden shrink-0 text-xs text-slate-500 tabular-nums sm:inline">
            {filteredTasks.length} av {tasks.length}
          </span>
        </div>
      </div>

      {filteredTasks.length > 0 ? (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              item={itemMap.get(task.itemId)}
              onToggleDone={onToggleDone}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onOpenItem={onOpenItem}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-5 py-10 text-center">
          <p className="text-sm font-medium text-slate-200">
            Inga uppgifter matchade filtret.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Justera sökningen eller lägg till en ny rutin.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            {(query || filter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                className="rounded-lg border border-[#2a3b5c] bg-[#17233b] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1e2d4a]"
              >
                Visa alla uppgifter
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddTask}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0ea5e9] px-4 py-2 text-xs font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8]"
            >
              <Plus className="h-3.5 w-3.5" />
              Ny uppgift
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
