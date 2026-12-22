import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {X} from 'lucide-react';
import type {HomeItem, MaintenanceTask} from '../types';
import {INTERVAL_OPTIONS, sortItemsById, toDateInputValue} from '../lib/maintenance';

interface TaskFormModalProps {
  open: boolean;
  editingTask: MaintenanceTask | null;
  defaultItemId?: string;
  items: HomeItem[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    itemId: string;
    title: string;
    intervalDays: number;
    notes: string;
    lastDone: string | null;
  }) => void;
}

export function TaskFormModal({
  open,
  editingTask,
  defaultItemId,
  items,
  onClose,
  onSave,
}: TaskFormModalProps) {
  const sortedItems = useMemo(() => sortItemsById(items), [items]);

  const [itemId, setItemId] = useState(defaultItemId || sortedItems[0]?.id || 'H01');
  const [title, setTitle] = useState('');
  const [intervalDays, setIntervalDays] = useState(30);
  const [notes, setNotes] = useState('');
  const [lastDoneDate, setLastDoneDate] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setItemId(editingTask.itemId);
      setTitle(editingTask.title);
      setIntervalDays(editingTask.intervalDays);
      setNotes(editingTask.notes || '');
      setLastDoneDate(toDateInputValue(editingTask.lastDone));
    } else {
      setItemId(defaultItemId || sortedItems[0]?.id || 'H01');
      setTitle('');
      setIntervalDays(30);
      setNotes('');
      setLastDoneDate('');
    }
  }, [open, editingTask, defaultItemId, sortedItems]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const lastDone = lastDoneDate
      ? new Date(`${lastDoneDate}T12:00:00`).toISOString()
      : null;
    onSave({
      id: editingTask?.id,
      itemId,
      title: title.trim(),
      intervalDays,
      notes: notes.trim(),
      lastDone,
    });
    onClose();
  };

  const inputClass =
    'h-10 w-full rounded-lg border border-[#24334f] bg-[#0b1120] px-3 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400/70 focus:outline-none';
  const labelClass = 'mb-1 block text-xs font-medium text-slate-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="w-full max-w-md rounded-t-2xl border border-[#243452] bg-[#111a2e] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between border-b border-[#1f2d47] px-5 py-4">
          <h2 id="task-modal-title" className="text-base font-semibold text-slate-100">
            {editingTask ? 'Redigera uppgift' : 'Ny uppgift'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 px-5 py-4 pb-safe">
          <div>
            <label htmlFor="m-task-item" className={labelClass}>
              Pryl / ID
            </label>
            <select
              id="m-task-item"
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className={inputClass}
            >
              {sortedItems.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.id} – {i.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="m-task-title" className={labelClass}>
              Titel
            </label>
            <input
              id="m-task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="T.ex. Rengör filter i luftrenare"
              className={inputClass}
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="m-task-int" className={labelClass}>
                Intervall
              </label>
              <select
                id="m-task-int"
                value={intervalDays}
                onChange={(e) => setIntervalDays(Number(e.target.value))}
                className={inputClass}
              >
                {INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                {!INTERVAL_OPTIONS.some((o) => o.value === intervalDays) && (
                  <option value={intervalDays}>{intervalDays} dagar</option>
                )}
              </select>
            </div>
            <div>
              <label htmlFor="m-task-last" className={labelClass}>
                Senast gjord (valfritt)
              </label>
              <input
                id="m-task-last"
                type="date"
                value={lastDoneDate}
                onChange={(e) => setLastDoneDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-task-notes" className={labelClass}>
              Notering / tips
            </label>
            <textarea
              id="m-task-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Valfri instruktion eller tips"
              rows={3}
              className="w-full resize-none rounded-lg border border-[#24334f] bg-[#0b1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400/70 focus:outline-none"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-lg border border-[#2a3b5c] bg-[#17233b] text-sm font-semibold text-slate-200 transition-colors hover:bg-[#1f2f4e]"
            >
              Avbryt
            </button>
            <button
              type="submit"
              className="h-11 flex-1 rounded-lg bg-[#0ea5e9] text-sm font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8]"
            >
              {editingTask ? 'Spara ändringar' : 'Lägg till'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
