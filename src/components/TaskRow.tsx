import {Check, Pencil, Trash2} from 'lucide-react';
import type {HomeItem, MaintenanceTask} from '../types';
import {formatShortDate, getDueInfo, intervalLabel, isRecentlyDone} from '../lib/maintenance';

interface TaskRowProps {
  task: MaintenanceTask;
  item?: HomeItem;
  onToggleDone: (task: MaintenanceTask) => void;
  onEdit: (task: MaintenanceTask) => void;
  onDelete: (task: MaintenanceTask) => void;
  onOpenItem?: (itemId: string) => void;
}

export function TaskRow({
  task,
  item,
  onToggleDone,
  onEdit,
  onDelete,
  onOpenItem,
}: TaskRowProps) {
  const due = getDueInfo(task);
  const doneRecently = isRecentlyDone(task);

  const statusColor =
    due.status === 'overdue'
      ? 'text-rose-400'
      : due.status === 'soon'
        ? 'text-amber-300'
        : 'text-emerald-400';

  return (
    <article className="group flex items-start gap-2 rounded-xl border border-[#1f2d47] bg-[#111a2e] px-3 py-3 transition-colors duration-150 hover:border-[#2e4166] sm:px-4">
      <button
        type="button"
        onClick={() => onToggleDone(task)}
        aria-label={doneRecently ? `Markera ${task.title} som klar igen` : `Markera ${task.title} som gjord`}
        title={doneRecently ? 'Avbockad nyligen' : 'Markera som gjord'}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-white/[0.04] -ml-1.5 -mt-1.5"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-150 ${
            doneRecently
              ? 'border-emerald-500 bg-emerald-500 text-[#052e16]'
              : 'border-[#334668] text-transparent group-hover:border-emerald-400/70'
          }`}
        >
          <Check className="h-3.5 w-3.5 stroke-[2.8]" />
        </span>
      </button>

      <div className="min-w-0 flex-1 pt-0.5">
        <h3 className="text-[0.95rem] font-semibold leading-snug text-slate-100">
          {task.title}
        </h3>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 tabular-nums">
          <span className={`font-medium ${statusColor}`}>{due.text}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{intervalLabel(task.intervalDays)}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          {onOpenItem && item ? (
            <button
              type="button"
              onClick={() => onOpenItem(item.id)}
              className="inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-sky-300"
            >
              <span className="font-mono text-[11px] text-sky-400">{task.itemId}</span>
              <span className="truncate max-w-[180px] sm:max-w-[260px]">{item.name}</span>
            </button>
          ) : (
            <span>
              <span className="font-mono text-[11px] text-sky-400">{task.itemId}</span>
              {item ? ` ${item.name}` : ''}
            </span>
          )}
          {task.lastDone && (
            <>
              <span aria-hidden="true" className="hidden text-slate-600 sm:inline">·</span>
              <span className="hidden text-slate-500 sm:inline">
                Senast {formatShortDate(task.lastDone)}
              </span>
            </>
          )}
        </div>

        {task.notes && (
          <p className="mt-1.5 text-[0.83rem] leading-relaxed text-slate-300/90">
            {task.notes}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center -mr-1.5 -mt-1">
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Redigera ${task.title}`}
          title="Redigera uppgift"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task)}
          aria-label={`Ta bort ${task.title}`}
          title="Ta bort uppgift"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
