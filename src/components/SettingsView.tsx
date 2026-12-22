import {useMemo, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {Bell, Calendar, Download, FileUp, RefreshCw, RotateCcw} from 'lucide-react';
import type {HomeItem, MaintenanceTask} from '../types';
import {
  INTERVAL_OPTIONS,
  downloadGeneratedIcon,
  sortItemsById,
} from '../lib/maintenance';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  items: HomeItem[];
  tasks: MaintenanceTask[];
  onAddTask: (payload: {
    itemId: string;
    title: string;
    intervalDays: number;
    notes: string;
  }) => void;
  onAddItem: (payload: {
    id: string;
    name: string;
    room: string;
    model: string;
    notes: string;
  }) => void;
  onImportJson: (raw: string) => void;
  onExportJson: () => void;
  onReloadSeed: () => void;
  onRequestReset: () => void;
  onExportIcs: () => void;
  onTestNotification: () => void;
}

export function SettingsView({
  items,
  onAddTask,
  onAddItem,
  onImportJson,
  onExportJson,
  onReloadSeed,
  onRequestReset,
  onExportIcs,
  onTestNotification,
}: SettingsViewProps) {
  const sortedItems = useMemo(() => sortItemsById(items), [items]);
  const [taskItemId, setTaskItemId] = useState(sortedItems[0]?.id || 'H01');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskInt, setTaskInt] = useState(30);
  const [taskNote, setTaskNote] = useState('');

  const [itemId, setItemId] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemRoom, setItemRoom] = useState('');
  const [itemModel, setItemModel] = useState('');
  const [itemNotes, setItemNotes] = useState('');

  const [jsonText, setJsonText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAddTask({
      itemId: sortedItems.some((i) => i.id === taskItemId)
        ? taskItemId
        : sortedItems[0]?.id || 'H01',
      title: taskTitle.trim(),
      intervalDays: taskInt,
      notes: taskNote.trim(),
    });
    setTaskTitle('');
    setTaskNote('');
  };

  const handleItemSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!itemId.trim() || !itemName.trim()) return;
    onAddItem({
      id: itemId.trim(),
      name: itemName.trim(),
      room: itemRoom.trim() || 'Övrigt',
      model: itemModel.trim(),
      notes: itemNotes.trim(),
    });
    setItemId('');
    setItemName('');
    setItemRoom('');
    setItemModel('');
    setItemNotes('');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
    onImportJson(text);
    e.target.value = '';
  };

  const inputClass =
    'h-10 w-full rounded-lg border border-[#24334f] bg-[#0b1120] px-3 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400/70 focus:outline-none';
  const labelClass = 'mb-1 block text-xs font-medium text-slate-400';

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5">
        <h2 className="text-base font-semibold text-slate-100">Lägg till ny uppgift</h2>
        <form onSubmit={handleTaskSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="s-task-item" className={labelClass}>
              Pryl / ID
            </label>
            <select
              id="s-task-item"
              value={sortedItems.some((i) => i.id === taskItemId) ? taskItemId : sortedItems[0]?.id || 'H01'}
              onChange={(e) => setTaskItemId(e.target.value)}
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
            <label htmlFor="s-task-title" className={labelClass}>
              Titel
            </label>
            <input
              id="s-task-title"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="T.ex. Rengör filter i luftrenare"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label htmlFor="s-task-int" className={labelClass}>
              Intervall
            </label>
            <select
              id="s-task-int"
              value={taskInt}
              onChange={(e) => setTaskInt(Number(e.target.value))}
              className={inputClass}
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="s-task-note" className={labelClass}>
              Notering / tips (valfritt)
            </label>
            <input
              id="s-task-note"
              value={taskNote}
              onChange={(e) => setTaskNote(e.target.value)}
              placeholder="T.ex. Dammsug först med mjukt munstycke"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            className="mt-1 h-11 w-full rounded-lg bg-[#0ea5e9] px-4 text-sm font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8]"
          >
            Lägg till uppgift
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5">
        <h2 className="text-base font-semibold text-slate-100">Lägg till ny pryl</h2>
        <form onSubmit={handleItemSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="s-item-id" className={labelClass}>
                ID (t.ex. #55)
              </label>
              <input
                id="s-item-id"
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                placeholder="#55"
                className={`${inputClass} font-mono`}
                required
              />
            </div>
            <div>
              <label htmlFor="s-item-room" className={labelClass}>
                Rum / Grupp
              </label>
              <input
                id="s-item-room"
                value={itemRoom}
                onChange={(e) => setItemRoom(e.target.value)}
                placeholder="Städ / Kök / Vardagsrum"
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="s-item-name" className={labelClass}>
              Namn
            </label>
            <input
              id="s-item-name"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="T.ex. Ångmopp"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label htmlFor="s-item-model" className={labelClass}>
              Modell / Specs
            </label>
            <input
              id="s-item-model"
              value={itemModel}
              onChange={(e) => setItemModel(e.target.value)}
              placeholder="Märke & modell"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="s-item-notes" className={labelClass}>
              Notering
            </label>
            <input
              id="s-item-notes"
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
              placeholder="Valfri info"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            className="mt-1 h-11 w-full rounded-lg border border-[#2a3b5c] bg-[#17233b] px-4 text-sm font-semibold text-slate-100 transition-colors hover:bg-[#1f2f4e]"
          >
            Lägg till pryl
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Importera eller slå ihop JSON
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Klistra in en JSON-snutt eller välj en fil. Tidigare avbockningar (lastDone) och köpta (bought) behålls.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1f2f4e]"
          >
            <FileUp className="h-4 w-4" />
            Välj JSON-fil
          </button>
        </div>

        <textarea
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder='{"items":[...],"tasks":[...],"shopping":[...]}'
          className="mt-3 min-h-[112px] w-full resize-y rounded-lg border border-[#24334f] bg-[#0b1120] p-3 font-mono text-xs leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-sky-400/70 focus:outline-none"
        />

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              if (!jsonText.trim()) return;
              onImportJson(jsonText);
              setJsonText('');
            }}
            className="h-10 rounded-lg bg-[#0ea5e9] px-3 text-xs font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8]"
          >
            Slå ihop JSON
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#1f2f4e]"
          >
            <Download className="h-3.5 w-3.5" />
            Exportera backup
          </button>
          <button
            type="button"
            onClick={onReloadSeed}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#1f2f4e]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Läs in data.json
          </button>
          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Nollställ allt
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5">
        <h2 className="text-base font-semibold text-slate-100">
          Notiser & Mobilkalender
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
          Androids batterisparläge kan pausa webbnotiser. Exportera en .ics-fil och importera den i mobilens kalender för pålitliga påminnelser.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={onExportIcs}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0ea5e9] px-4 text-sm font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8]"
          >
            <Calendar className="h-4 w-4" />
            Exportera .ics
          </button>
          <button
            type="button"
            onClick={onTestNotification}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-4 text-sm font-semibold text-slate-100 transition-colors hover:bg-[#1f2f4e]"
          >
            <Bell className="h-4 w-4" />
            Testa webbnotis
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5">
        <h2 className="text-base font-semibold text-slate-100">
          Installera & PWA-ikoner
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
          Ladda ner icon-192.png och icon-512.png för PWABuilder eller Android APK.
        </p>
        <div className="mt-4 space-y-2.5">
          <PWAInstallButton variant="card" />
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => downloadGeneratedIcon(192)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#1f2f4e]"
            >
              <Download className="h-3.5 w-3.5" />
              icon-192.png
            </button>
            <button
              type="button"
              onClick={() => downloadGeneratedIcon(512)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#1f2f4e]"
            >
              <Download className="h-3.5 w-3.5" />
              icon-512.png
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
