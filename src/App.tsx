import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Bell,
  CheckSquare,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import seedData from './data/seedData.json';
import type {AppState, HomeItem, MaintenanceTask, TabId, ToastMessage} from './types';
import {
  STORAGE_KEY,
  buildIcsContent,
  downloadBlob,
  getDueInfo,
  mergeIncomingState,
  sendWebNotification,
} from './lib/maintenance';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {TasksView} from './components/TasksView';
import {ItemsView} from './components/ItemsView';
import {LatexView} from './components/LatexView';
import {SettingsView} from './components/SettingsView';
import {ItemDetailModal} from './components/ItemDetailModal';
import {TaskFormModal} from './components/TaskFormModal';
import {ConfirmModal} from './components/ConfirmModal';
import {PWAInstallButton} from './components/PWAInstallButton';

const NAV_ITEMS: {id: TabId; label: string; shortLabel: string; icon: typeof CheckSquare}[] = [
  {id: 'tasks', label: 'Att göra', shortLabel: 'Att göra', icon: CheckSquare},
  {id: 'items', label: 'Prylar', shortLabel: 'Prylar', icon: Package},
  {id: 'latex', label: 'Latex', shortLabel: 'Latex', icon: ShieldCheck},
  {id: 'settings', label: 'Mer & data', shortLabel: 'Mer', icon: Settings},
];

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (Array.isArray(parsed.items) && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
        return {
          version: parsed.version ?? 1,
          items: parsed.items,
          tasks: parsed.tasks,
        };
      }
    }
  } catch {
    // Fallback to bundled seed data
  }
  return {
    version: seedData.version,
    items: seedData.items as HomeItem[],
    tasks: seedData.tasks as MaintenanceTask[],
  };
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<TabId>('tasks');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<MaintenanceTask | null>(null);
  const [defaultTaskItemId, setDefaultTaskItemId] = useState<string | undefined>(undefined);

  const [pendingDeleteTask, setPendingDeleteTask] = useState<MaintenanceTask | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or disabled
    }
  }, [state]);

  const showToast = useCallback(
    (text: string, actionLabel?: string, onAction?: () => void) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({id: Date.now(), text, actionLabel, onAction});
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, actionLabel ? 4500 : 2800);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const selectedItem = useMemo(
    () => (selectedItemId ? state.items.find((i) => i.id === selectedItemId) ?? null : null),
    [selectedItemId, state.items],
  );

  const overdueCount = useMemo(
    () => state.tasks.filter((t) => getDueInfo(t).status === 'overdue').length,
    [state.tasks],
  );

  const handleToggleDone = useCallback(
    (task: MaintenanceTask) => {
      const previousLastDone = task.lastDone;
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === task.id ? {...t, lastDone: nowIso} : t)),
      }));
      showToast(
        `Avbockad! Nästa om ${task.intervalDays} dagar.`,
        'Ångra',
        () => {
          setState((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === task.id ? {...t, lastDone: previousLastDone} : t,
            ),
          }));
          setToast(null);
        },
      );
    },
    [showToast],
  );

  const handleOpenAddTask = useCallback((itemId?: string) => {
    setEditingTask(null);
    setDefaultTaskItemId(itemId);
    setTaskModalOpen(true);
  }, []);

  const handleOpenEditTask = useCallback((task: MaintenanceTask) => {
    setEditingTask(task);
    setDefaultTaskItemId(task.itemId);
    setTaskModalOpen(true);
  }, []);

  const handleSaveTask = useCallback(
    (payload: {
      id?: string;
      itemId: string;
      title: string;
      intervalDays: number;
      notes: string;
      lastDone: string | null;
    }) => {
      const item = state.items.find((i) => i.id === payload.itemId);
      if (payload.id) {
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === payload.id
              ? {
                  ...t,
                  itemId: payload.itemId,
                  category: item?.room || t.category,
                  title: payload.title,
                  intervalDays: payload.intervalDays,
                  notes: payload.notes,
                  lastDone: payload.lastDone,
                }
              : t,
          ),
        }));
        showToast('Uppgift uppdaterad.');
      } else {
        const newTask: MaintenanceTask = {
          id: `t${Date.now()}`,
          itemId: payload.itemId,
          category: item?.room || 'Övrigt',
          title: payload.title,
          intervalDays: payload.intervalDays,
          lastDone: payload.lastDone,
          notes: payload.notes,
        };
        setState((prev) => ({...prev, tasks: [...prev.tasks, newTask]}));
        showToast('Uppgift tillagd.');
      }
    },
    [state.items, showToast],
  );

  const handleAddTaskQuick = useCallback(
    (payload: {itemId: string; title: string; intervalDays: number; notes: string}) => {
      const item = state.items.find((i) => i.id === payload.itemId);
      const newTask: MaintenanceTask = {
        id: `t${Date.now()}`,
        itemId: payload.itemId,
        category: item?.room || 'Övrigt',
        title: payload.title,
        intervalDays: payload.intervalDays,
        lastDone: null,
        notes: payload.notes,
      };
      setState((prev) => ({...prev, tasks: [...prev.tasks, newTask]}));
      showToast('Uppgift tillagd.');
    },
    [state.items, showToast],
  );

  const handleAddItem = useCallback(
    (payload: {id: string; name: string; room: string; model: string; notes: string}) => {
      setState((prev) => {
        const res = mergeIncomingState(prev, {items: [payload]}, true);
        return res.nextState;
      });
      showToast(`Pryl ${payload.id} sparad.`);
    },
    [showToast],
  );

  const handleConfirmDeleteTask = useCallback(() => {
    if (!pendingDeleteTask) return;
    const deleted = pendingDeleteTask;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== deleted.id),
    }));
    setPendingDeleteTask(null);
    showToast('Uppgift borttagen.', 'Ångra', () => {
      setState((prev) => ({...prev, tasks: [...prev.tasks, deleted]}));
      setToast(null);
    });
  }, [pendingDeleteTask, showToast]);

  const handleImportJson = useCallback(
    (raw: string) => {
      try {
        const incoming = JSON.parse(raw);
        const res = mergeIncomingState(state, incoming, true);
        setState(res.nextState);
        showToast(`Klart: +${res.addedItems} prylar, +${res.addedTasks} uppgifter.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Okänt fel';
        showToast(`Fel i JSON: ${msg}`);
      }
    },
    [state, showToast],
  );

  const handleExportJson = useCallback(() => {
    downloadBlob(
      'hemkompendium-backup.json',
      JSON.stringify(state, null, 2),
      'application/json;charset=utf-8',
    );
    showToast('Backup nedladdad.');
  }, [state, showToast]);

  const handleReloadSeed = useCallback(async () => {
    try {
      const res = await fetch('/data.json', {cache: 'no-store'});
      if (!res.ok) throw new Error('Kunde inte läsa data.json');
      const incoming = await res.json();
      setState((prev) => mergeIncomingState(prev, incoming, true).nextState);
      showToast('Uppdaterad från data.json (historik sparad).');
    } catch {
      setState((prev) => mergeIncomingState(prev, seedData, true).nextState);
      showToast('Synkade med inbyggd data.');
    }
  }, [showToast]);

  const handleConfirmReset = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      version: seedData.version,
      items: seedData.items as HomeItem[],
      tasks: seedData.tasks as MaintenanceTask[],
    });
    setResetConfirmOpen(false);
    showToast('Allt återställt till grunddata.');
  }, [showToast]);

  const handleExportIcs = useCallback(() => {
    downloadBlob('hemkompendium-notiser.ics', buildIcsContent(state.tasks), 'text/calendar;charset=utf-8');
    showToast('Kalenderfil nedladdad. Importera i mobilen.');
  }, [state.tasks, showToast]);

  const handleNotification = useCallback(
    async (isTest: boolean) => {
      const res = await sendWebNotification(state.tasks, isTest);
      showToast(res.message);
    },
    [state.tasks, showToast],
  );

  const pageTitle =
    activeTab === 'tasks'
      ? 'Att göra'
      : activeTab === 'items'
        ? 'Prylar'
        : activeTab === 'latex'
          ? 'Latex'
          : 'Mer & data';

  return (
    <div className="min-h-screen bg-[#0b1120] text-[#f1f5f9]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#1c2840] bg-[#0e1628] px-4 py-6 lg:flex">
        <button
          type="button"
          onClick={() => setActiveTab('tasks')}
          className="flex items-center gap-2.5 px-2 text-left"
        >
          <img
            src="/icon.svg"
            alt="Hemkompendium"
            className="h-8 w-8 rounded-lg"
            referrerPolicy="no-referrer"
          />
          <span className="text-[1.05rem] font-bold tracking-tight text-slate-100 whitespace-nowrap">
            Hemkompendium
          </span>
        </button>

        <nav className="mt-8 flex-1 space-y-1" aria-label="Huvudnavigering">
          {NAV_ITEMS.map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`flex h-11 w-full items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#172540] text-sky-300'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="h-4 w-4 shrink-0" />
                  {nav.label}
                </span>
                {nav.id === 'tasks' && overdueCount > 0 && (
                  <span className="font-mono text-xs text-rose-400 tabular-nums">
                    {overdueCount}
                  </span>
                )}
                {nav.id === 'items' && (
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {state.items.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#1c2840] pt-4">
          <div className="px-2 text-xs text-slate-500 tabular-nums">
            {state.items.length} prylar · {state.tasks.length} rutiner
          </div>
          <PWAInstallButton variant="sidebar" />
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Top Bar (3 zones, single row, compact) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-[#1c2840] bg-[#0b1120]/95 px-4 backdrop-blur-md lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate text-base font-bold tracking-tight text-slate-100 whitespace-nowrap lg:hidden">
              Hemkompendium
            </span>
            <h1 className="hidden truncate text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap lg:block">
              {pageTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => handleNotification(false)}
              aria-label="Visa påminnelsestatus"
              title="Notiser"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#1f2d47] bg-[#111a2e] text-slate-300 transition-colors hover:border-[#2f4266] hover:text-white"
            >
              <Bell className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenAddTask()}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0ea5e9] px-3.5 text-sm font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Ny uppgift</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 lg:px-8 lg:pb-12 lg:pt-6">
          <div className="mb-4 flex items-baseline justify-between gap-2 lg:hidden">
            <h1 className="text-xl font-bold tracking-tight text-slate-100">
              {pageTitle}
            </h1>
            <span className="text-xs text-slate-400 tabular-nums">
              {state.items.length} prylar · {state.tasks.length} rutiner
            </span>
          </div>

          {activeTab === 'tasks' && (
            <TasksView
              items={state.items}
              tasks={state.tasks}
              onToggleDone={handleToggleDone}
              onEditTask={handleOpenEditTask}
              onDeleteTask={(task) => setPendingDeleteTask(task)}
              onOpenItem={(itemId) => setSelectedItemId(itemId)}
              onOpenAddTask={() => handleOpenAddTask()}
            />
          )}

          {activeTab === 'items' && (
            <ItemsView
              items={state.items}
              tasks={state.tasks}
              onSelectItem={(item) => setSelectedItemId(item.id)}
            />
          )}

          {activeTab === 'latex' && (
            <LatexView
              items={state.items}
              tasks={state.tasks}
              onToggleDone={handleToggleDone}
              onEditTask={handleOpenEditTask}
              onDeleteTask={(task) => setPendingDeleteTask(task)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              items={state.items}
              tasks={state.tasks}
              onAddTask={handleAddTaskQuick}
              onAddItem={handleAddItem}
              onImportJson={handleImportJson}
              onExportJson={handleExportJson}
              onReloadSeed={handleReloadSeed}
              onRequestReset={() => setResetConfirmOpen(true)}
              onExportIcs={handleExportIcs}
              onTestNotification={() => handleNotification(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobilnavigering"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-[#1c2840] bg-[#0b1120]/96 px-1 pt-1 pb-safe backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.map((nav) => {
          const Icon = nav.icon;
          const active = activeTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium transition-colors ${
                active ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="whitespace-nowrap">{nav.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-lg border border-amber-500/40 bg-[#1c1a12] px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg lg:bottom-5"
        >
          <WifiOff className="h-3.5 w-3.5" />
          Offline-läge – lokal data används
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-16 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl border border-sky-400/50 bg-[#0f172a] px-4 py-2.5 text-sm font-medium text-slate-100 shadow-2xl shadow-black/50 lg:top-5"
        >
          <span className="truncate">{toast.text}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={toast.onAction}
              className="shrink-0 text-xs font-bold text-sky-400 hover:text-sky-300"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* Modals */}
      <ItemDetailModal
        item={selectedItem}
        tasks={state.tasks}
        onClose={() => setSelectedItemId(null)}
        onToggleDone={handleToggleDone}
        onAddTaskForItem={(itemId) => {
          setSelectedItemId(null);
          handleOpenAddTask(itemId);
        }}
        onEditTask={(task) => {
          setSelectedItemId(null);
          handleOpenEditTask(task);
        }}
      />

      <TaskFormModal
        open={taskModalOpen}
        editingTask={editingTask}
        defaultItemId={defaultTaskItemId}
        items={state.items}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
      />

      <ConfirmModal
        open={!!pendingDeleteTask}
        title="Ta bort uppgift?"
        description={
          pendingDeleteTask
            ? `Är du säker på att du vill ta bort "${pendingDeleteTask.title}"?`
            : ''
        }
        confirmLabel="Ta bort"
        destructive
        onConfirm={handleConfirmDeleteTask}
        onCancel={() => setPendingDeleteTask(null)}
      />

      <ConfirmModal
        open={resetConfirmOpen}
        title="Nollställa allt?"
        description="Detta rensar alla dina avbockningar, egna prylar och uppgifter och laddar om grunddata."
        confirmLabel="Nollställ"
        destructive
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
