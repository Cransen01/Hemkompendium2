import type {AppState, DueInfo, HomeItem, MaintenanceTask} from '../types';

export const STORAGE_KEY = 'hemkompendium_state_v1';
export const DAY_MS = 86_400_000;

export const INTERVAL_OPTIONS = [
  {value: 7, label: 'Veckovis (7 dagar)', short: 'Vecka'},
  {value: 30, label: 'Månadsvis (30 dagar)', short: 'Månad'},
  {value: 90, label: 'Kvartalsvis (90 dagar)', short: '3 mån'},
  {value: 180, label: 'Halvårsvis (180 dagar)', short: '6 mån'},
  {value: 365, label: 'Årsvis (365 dagar)', short: 'År'},
] as const;

export function intervalLabel(days: number): string {
  const found = INTERVAL_OPTIONS.find((opt) => opt.value === days);
  return found ? found.short : `${days} d`;
}

export function getDueInfo(task: MaintenanceTask): DueInfo {
  if (!task.lastDone) {
    return {
      status: 'soon',
      daysLeft: 0,
      text: 'Ej avbockad',
      nextDate: null,
    };
  }
  const parsed = new Date(task.lastDone).getTime();
  if (Number.isNaN(parsed)) {
    return {
      status: 'soon',
      daysLeft: 0,
      text: 'Ej avbockad',
      nextDate: null,
    };
  }
  const nextTs = parsed + task.intervalDays * DAY_MS;
  const daysLeft = Math.ceil((nextTs - Date.now()) / DAY_MS);
  const nextDate = new Date(nextTs);

  if (daysLeft < 0) {
    return {
      status: 'overdue',
      daysLeft,
      text: `${Math.abs(daysLeft)} d sen`,
      nextDate,
    };
  }
  if (daysLeft <= 7) {
    return {
      status: 'soon',
      daysLeft,
      text: daysLeft === 0 ? 'Idag' : `Om ${daysLeft} d`,
      nextDate,
    };
  }
  return {
    status: 'ok',
    daysLeft,
    text: `Om ${daysLeft} d`,
    nextDate,
  };
}

export function isRecentlyDone(task: MaintenanceTask): boolean {
  if (!task.lastDone) return false;
  const ts = new Date(task.lastDone).getTime();
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < 12 * 3600 * 1000;
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return 'Aldrig';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Aldrig';
  return d.toLocaleDateString('sv-SE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function mergeIncomingState(
  current: AppState,
  incoming: unknown,
  keepHistory = true,
): {nextState: AppState; addedItems: number; updatedItems: number; addedTasks: number; updatedTasks: number} {
  if (!incoming || typeof incoming !== 'object') {
    throw new Error('Ogiltigt JSON-format');
  }
  const obj = incoming as {version?: number; items?: unknown[]; tasks?: unknown[]};
  let addedItems = 0;
  let updatedItems = 0;
  let addedTasks = 0;
  let updatedTasks = 0;

  const itemMap = new Map<string, HomeItem>(current.items.map((x) => [x.id, {...x}]));
  if (Array.isArray(obj.items)) {
    for (const raw of obj.items) {
      if (!raw || typeof raw !== 'object') continue;
      const it = raw as Partial<HomeItem>;
      if (!it.id || !it.name) continue;
      const clean: HomeItem = {
        id: String(it.id),
        room: String(it.room || 'Övrigt'),
        name: String(it.name),
        model: String(it.model || ''),
        notes: String(it.notes || ''),
      };
      if (itemMap.has(clean.id)) {
        itemMap.set(clean.id, {...itemMap.get(clean.id)!, ...clean});
        updatedItems++;
      } else {
        itemMap.set(clean.id, clean);
        addedItems++;
      }
    }
  }

  const taskMap = new Map<string, MaintenanceTask>(current.tasks.map((x) => [x.id, {...x}]));
  if (Array.isArray(obj.tasks)) {
    for (const raw of obj.tasks) {
      if (!raw || typeof raw !== 'object') continue;
      const tk = raw as Partial<MaintenanceTask>;
      if (!tk.id || !tk.title) continue;
      const id = String(tk.id);
      const old = taskMap.get(id);
      const intervalDays = Number(tk.intervalDays);
      const safeInterval = Number.isFinite(intervalDays) && intervalDays > 0 ? Math.round(intervalDays) : 30;
      const clean: MaintenanceTask = {
        id,
        itemId: String(tk.itemId || old?.itemId || 'H01'),
        category: String(tk.category || old?.category || 'Övrigt'),
        title: String(tk.title),
        intervalDays: safeInterval,
        lastDone: keepHistory ? (old?.lastDone ?? tk.lastDone ?? null) : (tk.lastDone ?? null),
        notes: String(tk.notes ?? old?.notes ?? ''),
      };
      if (old) {
        taskMap.set(id, clean);
        updatedTasks++;
      } else {
        taskMap.set(id, clean);
        addedTasks++;
      }
    }
  }

  return {
    nextState: {
      version: obj.version ?? current.version ?? 1,
      items: Array.from(itemMap.values()),
      tasks: Array.from(taskMap.values()),
    },
    addedItems,
    updatedItems,
    addedTasks,
    updatedTasks,
  };
}

export function downloadBlob(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildIcsContent(tasks: MaintenanceTask[]): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmtDate = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T090000Z`;
  const rrule = (days: number) => {
    const map: Record<number, string> = {
      7: 'FREQ=WEEKLY',
      30: 'FREQ=MONTHLY',
      90: 'FREQ=MONTHLY;INTERVAL=3',
      180: 'FREQ=MONTHLY;INTERVAL=6',
      365: 'FREQ=YEARLY',
    };
    return map[days] || `FREQ=DAILY;INTERVAL=${days}`;
  };
  const sanitize = (s: string) => s.replace(/[\r\n,;]/g, ' ').trim();

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hemkompendium//SV',
    'CALSCALE:GREGORIAN',
  ];

  const stamp = fmtDate(new Date());
  for (const t of tasks) {
    const base = t.lastDone
      ? new Date(new Date(t.lastDone).getTime() + t.intervalDays * DAY_MS)
      : new Date(Date.now() + DAY_MS);
    const title = sanitize(t.title);
    const desc = sanitize(t.notes || '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${t.id}@hemkompendium.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${fmtDate(base)}`,
      `RRULE:${rrule(t.intervalDays)}`,
      `SUMMARY:[${sanitize(t.itemId)}] ${title}`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${title}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadGeneratedIcon(size: 192 | 512): void {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, size, size);

  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#0ea5e9');
  g.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = g;

  const pad = size * 0.08;
  const r = size * 0.22;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, r);
  } else {
    ctx.rect(pad, pad, size - pad * 2, size - pad * 2);
  }
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.round(size * 0.058);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const s = size / 512;
  ctx.beginPath();
  ctx.moveTo(256 * s, 128 * s);
  ctx.lineTo(132 * s, 228 * s);
  ctx.lineTo(132 * s, 378 * s);
  ctx.lineTo(380 * s, 378 * s);
  ctx.lineTo(380 * s, 228 * s);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(206 * s, 288 * s);
  ctx.lineTo(240 * s, 322 * s);
  ctx.lineTo(308 * s, 250 * s);
  ctx.stroke();

  c.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `icon-${size}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, 'image/png');
}

export async function sendWebNotification(
  tasks: MaintenanceTask[],
  isTest: boolean,
): Promise<{ok: boolean; message: string}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {ok: false, message: 'Webbläsaren stöder inte webbnotiser.'};
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    return {ok: false, message: 'Notiser nekades i webbläsaren.'};
  }
  let overdue = 0;
  let soon = 0;
  for (const t of tasks) {
    const s = getDueInfo(t).status;
    if (s === 'overdue') overdue++;
    else if (s === 'soon') soon++;
  }
  const body = isTest
    ? `Notiser fungerar. ${overdue} försenade, ${soon} snart.`
    : `${overdue} försenade och ${soon} inom 7 dagar.`;

  try {
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (reg) {
        await reg.showNotification('Hemkompendium', {
          body,
          icon: '/pwa-192x192.png',
        });
        return {ok: true, message: 'Notis skickad.'};
      }
    }
    new Notification('Hemkompendium', {body, icon: '/pwa-192x192.png'});
    return {ok: true, message: 'Notis skickad.'};
  } catch {
    return {ok: false, message: 'Kunde inte visa notis i denna miljö.'};
  }
}

export function sortItemsById(items: HomeItem[]): HomeItem[] {
  return [...items].sort((a, b) => {
    const na = a.id.startsWith('#') ? Number(a.id.slice(1)) : Number.POSITIVE_INFINITY;
    const nb = b.id.startsWith('#') ? Number(b.id.slice(1)) : Number.POSITIVE_INFINITY;
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    if (Number.isFinite(na) && !Number.isFinite(nb)) return -1;
    if (!Number.isFinite(na) && Number.isFinite(nb)) return 1;
    return a.id.localeCompare(b.id, 'sv');
  });
}
