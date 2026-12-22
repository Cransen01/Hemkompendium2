import {useMemo, useState} from 'react';
import {AlertTriangle, Check, CheckCircle2, Pencil, Trash2, Wrench} from 'lucide-react';
import type {GarmentFilter, HomeItem, MaintenanceTask} from '../types';
import {formatShortDate, getDueInfo, intervalLabel, isRecentlyDone} from '../lib/maintenance';
import {Thumbnail} from './Thumbnail';

interface PlaggViewProps {
  items: HomeItem[];
  tasks: MaintenanceTask[];
  onToggleDone: (task: MaintenanceTask) => void;
  onEditTask: (task: MaintenanceTask) => void;
  onDeleteTask: (task: MaintenanceTask) => void;
  onSelectItem: (item: HomeItem) => void;
  onEnlargeImage: (src: string, alt: string) => void;
}

const GARMENT_FILTERS: {id: GarmentFilter; label: string}[] = [
  {id: 'all', label: 'Alla'},
  {id: 'vardagsplagg', label: 'Vardagsplagg'},
  {id: 'skor', label: 'Skor & Läder'},
  {id: 'latex', label: 'Latex'},
];

function matchTagToFilter(tag?: string): GarmentFilter | null {
  if (!tag) return null;
  const low = tag.toLowerCase();
  if (low.includes('latex')) return 'latex';
  if (low.includes('skor') || low.includes('läder')) return 'skor';
  if (low.includes('vardagsplagg') || low.includes('kläd')) return 'vardagsplagg';
  return null;
}

function classifyGarmentItem(item: HomeItem): GarmentFilter | null {
  const fromTag = matchTagToFilter(item.tag);
  if (fromTag) return fromTag;
  const hay = `${item.id} ${item.room} ${item.name} ${item.model} ${item.notes}`.toLowerCase();
  if (item.id === 'L01' || hay.includes('latex')) return 'latex';
  if (item.id === 'P02' || hay.includes('skor') || hay.includes('skovård') || hay.includes('läder') || hay.includes('käng')) return 'skor';
  if (item.id === 'P01' || hay.includes('kläd') || hay.includes('plagg') || hay.includes('strykjärn')) return 'vardagsplagg';
  return null;
}

function classifyGarmentTask(task: MaintenanceTask, item?: HomeItem): GarmentFilter | null {
  const fromTaskTag = matchTagToFilter(task.tag);
  if (fromTaskTag) return fromTaskTag;
  const fromItemTag = matchTagToFilter(item?.tag);
  if (fromItemTag) return fromItemTag;
  const hay = `${task.itemId} ${task.category} ${task.title} ${task.notes} ${item?.room || ''} ${item?.name || ''}`.toLowerCase();
  if (task.itemId === 'L01' || task.category.toLowerCase() === 'latex' || hay.includes('latex')) return 'latex';
  if (task.itemId === 'P02' || hay.includes('skor') || hay.includes('skovård') || hay.includes('läder') || hay.includes('käng')) return 'skor';
  if (task.itemId === 'P01' || hay.includes('kläd') || hay.includes('plagg') || hay.includes('strykjärn') || hay.includes('calc clean')) return 'vardagsplagg';
  return null;
}

export function PlaggView({
  items,
  tasks,
  onToggleDone,
  onEditTask,
  onDeleteTask,
  onSelectItem,
  onEnlargeImage,
}: PlaggViewProps) {
  const [filter, setFilter] = useState<GarmentFilter>('all');

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const garmentItems = useMemo(() => {
    return items.filter((item) => {
      const cls = classifyGarmentItem(item);
      if (!cls) return false;
      if (filter === 'all') return true;
      return cls === filter;
    });
  }, [items, filter]);

  const garmentTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        const cls = classifyGarmentTask(task, itemMap.get(task.itemId));
        if (!cls) return false;
        if (filter === 'all') return true;
        return cls === filter;
      })
      .sort((a, b) => getDueInfo(a).daysLeft - getDueInfo(b).daysLeft);
  }, [tasks, itemMap, filter]);

  return (
    <div className="space-y-5">
      {/* Filter Tags */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {GARMENT_FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#0ea5e9] text-[#04121f]'
                  : 'border border-[#1f2d47] bg-[#111a2e] text-slate-300 hover:border-[#2f4266] hover:text-white'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Guide: Latex ONLY when Latex tag is selected; otherwise general clothing & shoe care guide */}
      {filter === 'latex' ? (
        <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1f2d47] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Latexkläder – Skötselguide
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">
                Särskild skötselguide för latexplagg. Lagrade kontroller syns även under Att göra.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">Latex</span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Efter varje användning
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-300">
                <li>
                  Handtvätta direkt i <strong className="font-semibold text-slate-100">ljummet vatten och mild olje-/silikonfri tvål</strong> (in- och utsida).
                </li>
                <li>
                  Häng på <strong className="font-semibold text-slate-100">plast- eller trägalge</strong> i skugga (aldrig metall eller solljus).
                </li>
                <li>Vänd ut-och-in när utsidan torkat så insidan torkar helt.</li>
                <li>
                  Polera in <strong className="font-semibold text-slate-100">100 % ren silikonolja</strong> (t.ex. Vivishine) eller pudra lätt med <strong className="font-semibold text-slate-100">ren oparfymerad talk</strong>.
                </li>
                <li>
                  Förvara <strong className="font-semibold text-slate-100">färgseparerat, mörkt och svalt</strong> i plaggpåse.
                </li>
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Undvik alltid (förstör latex)
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-300">
                <li>
                  <strong className="font-semibold text-slate-100">Oljor, fetter, krämer, vaselin och mineralolja</strong> – sväller och bryter ner gummit.
                </li>
                <li>
                  <strong className="font-semibold text-slate-100">Koppar, mässing, rost och nickel</strong> – missfärgar ljusa färger permanent.
                </li>
                <li>
                  <strong className="font-semibold text-slate-100">UV, direkt solljus och elementvärme</strong> – gör latex sprött och klibbigt.
                </li>
                <li>Tvättmaskin, torktumlare, sköljmedel, blekmedel, sprit och aceton.</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 border-t border-[#1f2d47] pt-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Wrench className="h-4 w-4 shrink-0" />
              Småskador
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Lagas med <strong className="font-semibold text-slate-100">latexlim (rubber cement)</strong> och liten latexlapp på insidan efter lätt rengöring av just limytan.
            </p>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1f2d47] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Kläd- &amp; skovårdsguide
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">
                Grundrutiner för vardagsplagg, skor och läder. Välj taggen Latex ovan för latexskötsel.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">
              {filter === 'skor' ? 'Skor & Läder' : filter === 'vardagsplagg' ? 'Vardagsplagg' : 'Allmän guide'}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {(filter === 'all' || filter === 'vardagsplagg') && (
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Vardagsplagg &amp; textilier
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-300">
                  <li>
                    <strong className="font-semibold text-slate-100">Vädra före tvätt</strong> – många plagg fräschas upp över natten i fuktig luft.
                  </li>
                  <li>
                    Tvätta ut-och-in i <strong className="font-semibold text-slate-100">30–40 °C</strong> och undvik sköljmedel på stretch, funktionsplagg och handdukar.
                  </li>
                  <li>
                    Hängtorka eller plantorka ull och ömtåliga plagg. Rengör noppor med klädborste eller noppborttagare.
                  </li>
                  <li>
                    Töm alltid <strong className="font-semibold text-slate-100">ångstrykjärnets tank</strong> efter användning och kör Calc Clean var 3:e månad.
                  </li>
                </ul>
              </div>
            )}

            {(filter === 'all' || filter === 'skor') && (
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <Wrench className="h-4 w-4 shrink-0" />
                  Skor &amp; läder
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-300">
                  <li>
                    Använd <strong className="font-semibold text-slate-100">skoblock i cederträ</strong> efter användning och låt skor vila ett dygn så fukten torkar ur.
                  </li>
                  <li>
                    Borsta bort smuts innan vård. Smörj slätt läder tunt med <strong className="font-semibold text-slate-100">skokräm eller läderbalsam</strong> vid behov.
                  </li>
                  <li>
                    Impregnera mocka, nubuck och tygskor utomhus efter rengöring – använd mockaborste när de är torra.
                  </li>
                  <li>
                    Torka aldrig blöta läderskor direkt på <strong className="font-semibold text-slate-100">element</strong>; det gör lädret torrt och sprucket.
                  </li>
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Linked Garment / Care Items with 48x48 Thumbnails */}
      {garmentItems.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-300 tabular-nums">
            Prylar &amp; plagg ({garmentItems.length})
          </h3>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {garmentItems.map((item) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectItem(item);
                  }
                }}
                className="flex cursor-pointer items-center gap-3.5 rounded-xl border border-[#1f2d47] bg-[#111a2e] p-3.5 text-left transition-colors hover:border-[#2f4368] hover:bg-[#142038]"
              >
                <Thumbnail
                  id={item.id}
                  image={item.image}
                  name={item.name}
                  room={item.room}
                  onEnlarge={onEnlargeImage}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono font-semibold text-sky-400">{item.id}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>{item.room}</span>
                  </div>
                  <div className="mt-0.5 truncate text-sm font-semibold text-slate-100">
                    {item.name}
                  </div>
                  {item.notes && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{item.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Linked Tasks with 48x48 Thumbnails */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold text-slate-300 tabular-nums">
          Kopplade rutiner ({garmentTasks.length})
        </h3>
        {garmentTasks.length > 0 ? (
          <div className="space-y-2.5">
            {garmentTasks.map((task) => {
              const item = itemMap.get(task.itemId);
              const due = getDueInfo(task);
              const doneRecently = isRecentlyDone(task);
              const statusColor =
                due.status === 'overdue'
                  ? 'text-rose-400'
                  : due.status === 'soon'
                    ? 'text-amber-300'
                    : 'text-emerald-400';

              return (
                <article
                  key={task.id}
                  className="group flex items-start gap-3 rounded-xl border border-[#1f2d47] bg-[#111a2e] p-3.5 transition-colors hover:border-[#2e4166]"
                >
                  <Thumbnail
                    id={item?.id || task.itemId}
                    image={item?.image}
                    name={item?.name || task.title}
                    room={item?.room || task.category}
                    category={task.category}
                    onEnlarge={onEnlargeImage}
                  />

                  <div className="min-w-0 flex-1">
                    <h4 className="text-[0.95rem] font-semibold leading-snug text-slate-100">
                      {task.title}
                    </h4>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 tabular-nums">
                      <span className={`font-medium ${statusColor}`}>{due.text}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>{intervalLabel(task.intervalDays)}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="font-mono text-[11px] text-sky-400">{task.itemId}</span>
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
                      <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
                        {task.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => onToggleDone(task)}
                      aria-label={`Markera ${task.title} som gjord`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/[0.04]"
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
                      aria-label={`Redigera ${task.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task)}
                      aria-label={`Ta bort ${task.title}`}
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
          <div className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-4 py-6 text-sm text-slate-400">
            Inga rutiner hittades under detta filter.
          </div>
        )}
      </section>
    </div>
  );
}
