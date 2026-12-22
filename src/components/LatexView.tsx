import {AlertTriangle, CheckCircle2, Wrench} from 'lucide-react';
import type {HomeItem, MaintenanceTask} from '../types';
import {TaskRow} from './TaskRow';

interface LatexViewProps {
  items: HomeItem[];
  tasks: MaintenanceTask[];
  onToggleDone: (task: MaintenanceTask) => void;
  onEditTask: (task: MaintenanceTask) => void;
  onDeleteTask: (task: MaintenanceTask) => void;
}

export function LatexView({
  items,
  tasks,
  onToggleDone,
  onEditTask,
  onDeleteTask,
}: LatexViewProps) {
  const latexTasks = tasks.filter(
    (t) => t.itemId === 'L01' || t.category.toLowerCase() === 'latex',
  );
  const l01 = items.find((i) => i.id === 'L01');

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#1f2d47] bg-[#111a2e] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1f2d47] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              Latexkläder – Skötselguide
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              Framtida skötselguide för latexplagg. Alla lagrade kontroller visas även under Att göra.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-400">Flickvän</span>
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
              <li>
                Vänd ut-och-in när utsidan torkat så insidan torkar helt.
              </li>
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
              <li>
                Tvättmaskin, torktumlare, sköljmedel, blekmedel, sprit och aceton.
              </li>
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

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-300">
          Inlagda latex-rutiner
        </h3>
        {latexTasks.length > 0 ? (
          <div className="space-y-2.5">
            {latexTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                item={l01}
                onToggleDone={onToggleDone}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[#1f2d47] bg-[#111a2e] px-4 py-6 text-sm text-slate-400">
            Inga latex-rutiner tillagda än.
          </div>
        )}
      </section>
    </div>
  );
}
