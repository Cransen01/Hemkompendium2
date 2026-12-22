import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {X} from 'lucide-react';
import type {HomeItem, ShoppingItem, ShoppingPriority} from '../types';
import {
  SHOPPING_PRIORITIES,
  normalizePriceFields,
  parseTagsInput,
  sortItemsById,
} from '../lib/maintenance';

interface ShoppingFormModalProps {
  open: boolean;
  editingItem: ShoppingItem | null;
  items: HomeItem[];
  onClose: () => void;
  onSave: (payload: Omit<ShoppingItem, 'id' | 'boughtAt'> & {id?: string}) => void;
}

export function ShoppingFormModal({
  open,
  editingItem,
  items,
  onClose,
  onSave,
}: ShoppingFormModalProps) {
  const sortedItems = useMemo(() => sortItemsById(items), [items]);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<ShoppingPriority>(2);
  const [room, setRoom] = useState('Övrigt');
  const [tagsText, setTagsText] = useState('');
  const [priceText, setPriceText] = useState('');
  const [qty, setQty] = useState(1);
  const [url, setUrl] = useState('');
  const [image, setImage] = useState('');
  const [itemId, setItemId] = useState('');
  const [notes, setNotes] = useState('');
  const [bought, setBought] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setTitle(editingItem.title);
      setPriority(editingItem.priority);
      setRoom(editingItem.room || 'Övrigt');
      setTagsText((editingItem.tags || []).join(', '));
      setPriceText(
        editingItem.priceText ||
          (editingItem.price !== null ? String(editingItem.price) : ''),
      );
      setQty(editingItem.qty || 1);
      setUrl(editingItem.url || '');
      setImage(editingItem.image || '');
      setItemId(editingItem.itemId || '');
      setNotes(editingItem.notes || '');
      setBought(editingItem.bought);
    } else {
      setTitle('');
      setPriority(2);
      setRoom('Kök');
      setTagsText('');
      setPriceText('');
      setQty(1);
      setUrl('');
      setImage('');
      setItemId('');
      setNotes('');
      setBought(false);
    }
  }, [open, editingItem]);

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
    const {price, priceText: normPriceText} = normalizePriceFields(priceText);
    onSave({
      id: editingItem?.id,
      title: title.trim(),
      priority,
      room: room.trim() || 'Övrigt',
      tags: parseTagsInput(tagsText),
      price,
      priceText: normPriceText || undefined,
      qty: Math.max(1, Math.round(Number(qty) || 1)),
      url: url.trim() || undefined,
      image: image.trim() || undefined,
      itemId: itemId || undefined,
      notes: notes.trim(),
      bought,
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
        aria-labelledby="shopping-modal-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-2xl border border-[#243452] bg-[#111a2e] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between border-b border-[#1f2d47] px-5 py-4">
          <h2 id="shopping-modal-title" className="text-base font-semibold text-slate-100">
            {editingItem ? 'Redigera köp' : 'Lägg till köp'}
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

        <form onSubmit={handleSubmit} className="flex-1 space-y-3 overflow-y-auto px-5 py-4 pb-safe">
          <div>
            <label htmlFor="sh-title" className={labelClass}>
              Vad ska köpas?
            </label>
            <input
              id="sh-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="T.ex. Vattenfilter Samsung DA29-10105J"
              className={inputClass}
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sh-prio" className={labelClass}>
                Prioritet
              </label>
              <select
                id="sh-prio"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value) as ShoppingPriority)}
                className={inputClass}
              >
                {SHOPPING_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.fullLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sh-room" className={labelClass}>
                Rum / Kategori
              </label>
              <input
                id="sh-room"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Kök / Plagg / Latex / Övrigt"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sh-price" className={labelClass}>
                Pris per st (kr)
              </label>
              <input
                id="sh-price"
                inputMode="decimal"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder="T.ex. 299"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="sh-qty" className={labelClass}>
                Antal
              </label>
              <input
                id="sh-qty"
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="sh-tags" className={labelClass}>
              Taggar (komma-separerade)
            </label>
            <input
              id="sh-tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="T.ex. #Latex, #Reservdel"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="sh-url" className={labelClass}>
              Länk (valfritt)
            </label>
            <input
              id="sh-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sh-item" className={labelClass}>
                Kopplad pryl (valfritt)
              </label>
              <select
                id="sh-item"
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                className={inputClass}
              >
                <option value="">Ingen</option>
                {sortedItems.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.id} – {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sh-img" className={labelClass}>
                Bildsökväg (valfritt)
              </label>
              <input
                id="sh-img"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="./images/s01.jpg"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="sh-notes" className={labelClass}>
              Notering
            </label>
            <textarea
              id="sh-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Modell, storlek, butikstips…"
              className="w-full resize-none rounded-lg border border-[#24334f] bg-[#0b1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400/70 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={bought}
              onChange={(e) => setBought(e.target.checked)}
              className="h-4 w-4 rounded border-[#334668] bg-[#0b1120] accent-emerald-500"
            />
            Markerad som köpt
          </label>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-lg border border-[#2a3b5c] bg-[#17233b] text-sm font-semibold text-slate-200 hover:bg-[#1f2f4e]"
            >
              Avbryt
            </button>
            <button
              type="submit"
              className="h-11 flex-1 rounded-lg bg-[#0ea5e9] text-sm font-semibold text-[#04121f] hover:bg-[#38bdf8]"
            >
              {editingItem ? 'Spara' : 'Lägg till'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
