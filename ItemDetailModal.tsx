import {useEffect} from 'react';
import {BookOpen, Check, ExternalLink, Plus, X} from 'lucide-react';
import type {HomeItem, MaintenanceTask} from '../types';
import {formatShortDate, getDueInfo, intervalLabel, isRecentlyDone} from '../lib/maintenance';
import {Thumbnail} from './Thumbnail';

interface ItemDetailModalProps {
  item: HomeItem | null;
  tasks: MaintenanceTask[];
  onClose: () => void;
  onToggleDone: (task: MaintenanceTask) => void;
  onAddTaskForItem: (itemId: string) => void;
  onEditTask: (task: MaintenanceTask) => void;
  onEnlargeImage?: (src: string, alt: string) => void;
}

export function ItemDetailModal({
  item,
  tasks,
  onClose,
  onToggleDone,
  onAddTaskForItem,
  onEditTask,
  onEnlargeImage,
}: ItemDetailModalProps) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const itemTasks = tasks
    .filter((t) => t.itemId === item.id)
    .sort((a, b) => getDueInfo(a).daysLeft - getDueInfo(b).daysLeft);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-detail-title"
        className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-t-2xl border border-[#243452] bg-[#111a2e] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-[#1f2d47] px-5 py-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <Thumbnail
              id={item.id}
              image={item.image}
              name={item.name}
              room={item.room}
              onEnlarge={onEnlargeImage}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-mono font-semibold text-sky-400">{item.id}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>{item.room}</span>
              </div>
              <h2
                id="item-detail-title"
                className="mt-1 text-lg font-semibold leading-snug text-slate-100"
              >
                {item.name}
              </h2>
              {item.model && <p className="mt-0.5 text-sm text-slate-400">{item.model}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {item.manualUrl && (
            <a
              href={item.manualUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 w-full items-center justify-between gap-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 text-sm font-semibold text-sky-300 transition-colors hover:border-sky-400/50 hover:bg-sky-500/20"
            >
              <span className="flex items-center gap-2.5 truncate">
                <BookOpen className="h-4 w-4 shrink-0 text-sky-400" />
                <span className="truncate">
                  {item.manualUrl.toLowerCase().endsWith('.pdf')
                    ? 'Öppna bruksanvisning (PDF)'
                    : 'Öppna bruksanvisning & support'}
                </span>
              </span>
              <ExternalLink className="h-4 w-4 shrink-0 text-sky-400/80" />
            </a>
          )}

          {item.notes && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400">Notering</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-200">{item.notes}</p>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-400 tabular-nums">
                Kopplade rutiner ({itemTasks.length})
              </h3>
              <button
                type="button"
                onClick={() => onAddTaskForItem(item.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 transition-colors hover:text-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Ny rutin
              </button>
            </div>

            {itemTasks.length > 0 ? (
              <div className="mt-2.5 divide-y divide-[#1f2d47] border-t border-b border-[#1f2d47]">
                {itemTasks.map((task) => {
                  const due = getDueInfo(task);
                  const doneRecently = isRecentlyDone(task);
                  const statusColor =
                    due.status === 'overdue'
                      ? 'text-rose-400'
                      : due.status === 'soon'
                        ? 'text-amber-300'
                        : 'text-emerald-400';

                  return (
                    <div key={task.id} className="flex items-start gap-2 py-3">
                      <button
                        type="button"
                        onClick={() => onToggleDone(task)}
                        aria-label={`Markera ${task.title} som gjord`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-white/[0.04] -ml-2 -mt-1.5"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                            doneRecently
                              ? 'border-emerald-500 bg-emerald-500 text-[#052e16]'
                              : 'border-[#334668] text-transparent hover:border-emerald-400'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="text-sm font-medium text-slate-100 hover:text-sky-300">
                          {task.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-400 tabular-nums">
                          <span className={statusColor}>{due.text}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span>{intervalLabel(task.intervalDays)}</span>
                          {task.lastDone && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span>Senast {formatShortDate(task.lastDone)}</span>
                            </>
                          )}
                        </div>
                        {task.notes && (
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            {task.notes}
                          </p>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2.5 text-sm text-slate-400">
                Inga underhållsrutiner kopplade ännu.
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#1f2d47] px-5 py-3.5 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-full rounded-lg border border-[#2a3b5c] bg-[#17233b] text-sm font-semibold text-slate-100 transition-colors hover:bg-[#1f2f4e]"
          >
            Stäng
          </button>
        </div>
      </div>
    </div>
  );
}
