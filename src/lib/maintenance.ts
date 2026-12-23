import type {
  AppState,
  DueInfo,
  HomeItem,
  MaintenanceTask,
  ShoppingItem,
  ShoppingPriority,
} from '../types';

export const STORAGE_KEY = 'hemkompendium_state_v1';
export const DAY_MS = 86_400_000;

export const INTERVAL_OPTIONS = [
  {value: 7, label: 'Veckovis (7 dagar)', short: 'Vecka'},
  {value: 30, label: 'Månadsvis (30 dagar)', short: 'Månad'},
  {value: 90, label: 'Kvartalsvis (90 dagar)', short: '3 mån'},
  {value: 180, label: 'Halvårsvis (180 dagar)', short: '6 mån'},
  {value: 365, label: 'Årsvis (365 dagar)', short: 'År'},
] as const;

export const SHOPPING_PRIORITIES: {
  value: ShoppingPriority;
  emoji: string;
  label: string;
  fullLabel: string;
  textClass: string;
  bgClass: string;
}[] = [
  {
    value: 1,
    emoji: '🔴',
    label: 'Akut',
    fullLabel: '1 🔴 Akut',
    textClass: 'text-rose-400',
    bgClass: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
  },
  {
    value: 2,
    emoji: '🟠',
    label: 'Extra pengar',
    fullLabel: '2 🟠 Extra pengar',
    textClass: 'text-orange-400',
    bgClass: 'border-orange-500/40 bg-orange-500/15 text-orange-200',
  },
  {
    value: 3,
    emoji: '🟡',
    label: 'Bra att ha',
    fullLabel: '3 🟡 Bra att ha',
    textClass: 'text-amber-300',
    bgClass: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  },
  {
    value: 4,
    emoji: '🔵',
    label: 'Want',
    fullLabel: '4 🔵 Want',
    textClass: 'text-sky-400',
    bgClass: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
  },
  {
    value: 5,
    emoji: '🟣',
    label: 'Framtid',
    fullLabel: '5 🟣 Framtid',
    textClass: 'text-purple-400',
    bgClass: 'border-purple-500/40 bg-purple-500/15 text-purple-200',
  },
  {
    value: 6,
    emoji: '⚪',
    label: 'Förbrukning',
    fullLabel: '6 ⚪ Förbrukning',
    textClass: 'text-slate-300',
    bgClass: 'border-slate-400/40 bg-slate-500/15 text-slate-200',
  },
];

export function getPriorityMeta(priority: number) {
  return (
    SHOPPING_PRIORITIES.find((p) => p.value === priority) ??
    SHOPPING_PRIORITIES[2]
  );
}

export function normalizePriority(raw: unknown): ShoppingPriority {
  const n = Number(raw);
  if (n >= 1 && n <= 6) return Math.round(n) as ShoppingPriority;
  return 3;
}

export function normalizeTag(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
}

export function parseTagsInput(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(
        raw
          .map((t) => normalizeTag(String(t)))
          .filter(Boolean),
      ),
    );
  }
  if (typeof raw === 'string') {
    return Array.from(
      new Set(
        raw
          .split(/[,;\n]+/)
          .map((t) => normalizeTag(t))
          .filter(Boolean),
      ),
    );
  }
  return [];
}

/**
 * Extracts a numeric SEK value only when the price string is unambiguously SEK/kr.
 * Preserves foreign currencies (£, $, €) and rough estimates as priceText only so
 * totals are never silently corrupted by mixing currencies.
 */
export function parseSekPrice(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return raw;
  const text = String(raw).trim();
  if (!text) return null;
  // Reject foreign currencies when summing SEK
  if (/[£$€]|usd|eur|gbp/i.test(text)) return null;
  const cleaned = text
    .replace(/^(fr\.?|ca\.?|~)\s*/i, '')
    .replace(/\s+/g, '')
    .replace(/\/(st|pk|par|förp|set)\.?$/i, '')
    .replace(/(kr|sek)$/i, '')
    .replace(/^~/, '')
    .replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function normalizePriceFields(raw: unknown): {price: number | null; priceText: string} {
  if (raw === null || raw === undefined || raw === '') {
    return {price: null, priceText: ''};
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return {price: raw, priceText: formatPrice(raw)};
  }
  const text = String(raw).trim();
  return {
    price: parseSekPrice(text),
    priceText: text,
  };
}

export function formatPrice(price: number | null): string {
  if (price === null || !Number.isFinite(price)) return '';
  return `${new Intl.NumberFormat('sv-SE', {
    maximumFractionDigits: price % 1 === 0 ? 0 : 2,
  }).format(price)} kr`;
}

export function displayShoppingPrice(item: ShoppingItem): string {
  if (item.priceText && item.priceText.trim()) return item.priceText.trim();
  if (item.price !== null) return formatPrice(item.price);
  return '';
}

export function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveThumbnailSrc(id: string, explicitImage?: string): string {
  if (explicitImage && explicitImage.trim()) {
    const trimmed = explicitImage.trim();
    if (trimmed.startsWith('/images/')) return `.${trimmed}`;
    return trimmed;
  }
  const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, '').trim() || 'item';
  return `./images/${cleanId}.jpg`;
}

export function getAutoEmoji(params: {
  room?: string;
  category?: string;
  name?: string;
  tags?: string[];
  id?: string;
}): string {
  const hay = [
    params.room || '',
    params.category || '',
    params.name || '',
    ...(params.tags || []),
    params.id || '',
  ]
    .join(' ')
    .toLowerCase();

  if (hay.includes('latex') || params.id === 'L01') return '🖤';
  if (hay.includes('skor') || hay.includes('läder') || hay.includes('käng') || params.id === 'P02') return '🥾';
  if (
    hay.includes('strykjärn') ||
    hay.includes('kläd') ||
    hay.includes('plagg') ||
    hay.includes('jacka') ||
    hay.includes('tröja') ||
    params.id === 'P01'
  )
    return '👕';
  if (hay.includes('airsoft') || hay.includes('vector') || hay.includes('tracer')) return '🎯';
  if (hay.includes('balkong') || hay.includes('bambu') || hay.includes('trall') || hay.includes('girlang')) return '🌿';
  if (hay.includes('jaguar') || hay.includes('bilstereo') || hay.includes('dash kit') || /\bbil\b/.test(hay)) return '🚗';
  if (hay.includes('manga') || hay.includes('one piece') || hay.includes('box set')) return '📚';
  if (hay.includes('lego')) return '🧱';
  if (hay.includes('frakt') || hay.includes('wellpapp') || hay.includes('e-handelslåda')) return '📦';
  if (hay.includes('träning') || hay.includes('gummiband')) return '💪';
  if (hay.includes('vattenfilter')) return '💧';
  if (hay.includes('kaffe') || hay.includes('moccamaster')) return '☕';
  if (hay.includes('vattenkokare')) return '🫖';
  if (hay.includes('kyl') || hay.includes('frys')) return '🧊';
  if (hay.includes('disk') || hay.includes('bestickinsats') || hay.includes('avfall')) return '🍽️';
  if (
    hay.includes('ugn') ||
    hay.includes('mikro') ||
    hay.includes('häll') ||
    hay.includes('air fryer') ||
    hay.includes('brödrost') ||
    hay.includes('grill')
  )
    return '🍳';
  if (hay.includes('kök')) return '🍲';
  if (hay.includes('toalett')) return '🚽';
  if (hay.includes('dusch')) return '🚿';
  if (hay.includes('badrum') || hay.includes('tvättställ')) return '🧼';
  if (hay.includes('tvätt') || hay.includes('tork')) return '🧺';
  if (hay.includes('dammsug') || hay.includes('jet 90') || hay.includes('städ') || hay.includes('borste') || hay.includes('ångmopp'))
    return '🧹';
  if (hay.includes('3d') || hay.includes('bambu lab') || hay.includes('p1s') || hay.includes('verkstad') || hay.includes('laser'))
    return '🛠️';
  if (hay.includes('dator') || hay.includes('pc') || hay.includes('skärm') || hay.includes('gaming') || hay.includes('luftdammare'))
    return '🖥️';
  if (hay.includes('skrivare') || hay.includes('canon') || hay.includes('kontor')) return '🖨️';
  if (hay.includes('terrari') || hay.includes('gecko') || hay.includes('fogger') || hay.includes('djur')) return '🦎';
  if (hay.includes('ps5') || hay.includes('ps3') || hay.includes('switch') || hay.includes('spel') || hay.includes('balatro'))
    return '🎮';
  if (hay.includes('skivspelare') || hay.includes('stanmore') || hay.includes('z-5500') || hay.includes('ljud') || hay.includes('headset'))
    return '🔊';
  if (hay.includes('tv') || hay.includes('qled') || hay.includes('bild')) return '📺';
  if (hay.includes('mobil') || hay.includes('phone') || hay.includes('redmi') || hay.includes('laddare')) return '📱';
  if (hay.includes('elcykel') || hay.includes('cykel') || hay.includes('transport')) return '🚲';
  if (hay.includes('proppskåp') || hay.includes('proppar') || hay.includes('el/säkerhet') || hay.includes('vvs')) return '⚡';
  if (hay.includes('belysning') || hay.includes('lampa') || hay.includes('halogen') || hay.includes('spot') || hay.includes('gu10') || hay.includes('ljusslinga'))
    return '💡';
  if (hay.includes('smarthem') || hay.includes('hue') || hay.includes('styrbar')) return '🎛️';
  if (hay.includes('ac') || hay.includes('chillflex') || hay.includes('klimat')) return '❄️';
  if (hay.includes('hall') || hay.includes('beslag') || hay.includes('fönster')) return '🚪';
  if (hay.includes('garderob') || hay.includes('pax') || hay.includes('matta') || hay.includes('gardin') || hay.includes('väggpanel') || hay.includes('bänkskiva'))
    return '🛋️';
  if (hay.includes('sovrum') || hay.includes('väckarklocka') || hay.includes('belkin')) return '🛏️';
  if (hay.includes('lägenhet') || params.id === 'H01') return '🏠';
  return '📦';
}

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
): {
  nextState: AppState;
  addedItems: number;
  updatedItems: number;
  addedTasks: number;
  updatedTasks: number;
  addedShopping: number;
  updatedShopping: number;
} {
  if (!incoming || typeof incoming !== 'object') {
    throw new Error('Ogiltigt JSON-format');
  }
  const obj = incoming as {
    version?: number;
    items?: unknown[];
    tasks?: unknown[];
    shopping?: unknown[];
  };
  let addedItems = 0;
  let updatedItems = 0;
  let addedTasks = 0;
  let updatedTasks = 0;
  let addedShopping = 0;
  let updatedShopping = 0;

  const itemMap = new Map<string, HomeItem>(current.items.map((x) => [x.id, {...x}]));
  if (Array.isArray(obj.items)) {
    for (const raw of obj.items) {
      if (!raw || typeof raw !== 'object') continue;
      const it = raw as Partial<HomeItem>;
      if (!it.id || !it.name) continue;
      const id = String(it.id);
      const old = itemMap.get(id);
      const clean: HomeItem = {
        id,
        room: String(it.room || old?.room || 'Övrigt'),
        tag: it.tag ? String(it.tag) : old?.tag,
        name: String(it.name),
        model: String(it.model ?? old?.model ?? ''),
        notes: String(it.notes ?? old?.notes ?? ''),
        image: it.image ? String(it.image) : old?.image,
        manualUrl:
          it.manualUrl !== undefined
            ? (() => {
                const v = String(it.manualUrl).trim();
                return /^(https?:\/\/|\.\/)/i.test(v) ? v : undefined;
              })()
            : old?.manualUrl,
      };
      if (old) {
        itemMap.set(id, clean);
        updatedItems++;
      } else {
        itemMap.set(id, clean);
        addedItems++;
      }
    }
  }

  const taskMap = new Map<string, MaintenanceTask>(
    current.tasks.map((x) => [x.id, {...x}]),
  );
  if (Array.isArray(obj.tasks)) {
    for (const raw of obj.tasks) {
      if (!raw || typeof raw !== 'object') continue;
      const tk = raw as Partial<MaintenanceTask>;
      if (!tk.id || !tk.title) continue;
      const id = String(tk.id);
      const old = taskMap.get(id);
      const intervalDays = Number(tk.intervalDays);
      const safeInterval =
        Number.isFinite(intervalDays) && intervalDays > 0
          ? Math.round(intervalDays)
          : 30;
      const clean: MaintenanceTask = {
        id,
        itemId: String(tk.itemId || old?.itemId || 'H01'),
        category: String(tk.category || old?.category || 'Övrigt'),
        tag: tk.tag ? String(tk.tag) : old?.tag,
        title: String(tk.title),
        intervalDays: safeInterval,
        lastDone: keepHistory
          ? (old?.lastDone ?? tk.lastDone ?? null)
          : (tk.lastDone ?? null),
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

  const shoppingMap = new Map<string, ShoppingItem>(
    current.shopping.map((x) => [x.id, {...x}]),
  );
  if (Array.isArray(obj.shopping)) {
    for (const raw of obj.shopping) {
      if (!raw || typeof raw !== 'object') continue;
      const sh = raw as Record<string, unknown>;
      const rawTitle = sh.title ?? sh.name;
      if (!sh.id || !rawTitle) continue;
      const id = String(sh.id);
      const old = shoppingMap.get(id);
      const incomingBought =
        typeof sh.bought === 'boolean'
          ? sh.bought
          : typeof sh.bought === 'string' && sh.bought.length > 0
            ? true
            : undefined;
      const qtyNum = Number(sh.qty ?? sh.quantity ?? old?.qty ?? 1);
      const safeQty = Number.isFinite(qtyNum) && qtyNum > 0 ? Math.round(qtyNum) : 1;

      // Preserve exact price text (supports SEK, kr, £, $, €, "fr. ~26 kr/st")
      let price = old?.price ?? null;
      let priceText = old?.priceText ?? '';
      if (sh.priceText !== undefined) {
        const norm = normalizePriceFields(sh.priceText);
        priceText = norm.priceText;
        price = norm.price;
      } else if (sh.price !== undefined) {
        const norm = normalizePriceFields(sh.price);
        priceText = norm.priceText;
        price = norm.price;
      }

      // Support both singular "note" (from Hemkompendium 2 data.json) and plural "notes"
      const incomingNotes = sh.note !== undefined ? sh.note : sh.notes;

      const clean: ShoppingItem = {
        id,
        title: String(rawTitle),
        priority: normalizePriority(sh.priority ?? old?.priority ?? 3),
        room: String(sh.room ?? sh.category ?? old?.room ?? 'Övrigt'),
        tags:
          sh.tags !== undefined ? parseTagsInput(sh.tags) : (old?.tags ?? []),
        price,
        priceText: priceText || undefined,
        qty: safeQty,
        url:
          sh.url !== undefined || sh.link !== undefined
            ? String(sh.url ?? sh.link ?? '').trim() || undefined
            : old?.url,
        notes:
          incomingNotes !== undefined
            ? String(incomingNotes ?? '')
            : (old?.notes ?? ''),
        image: sh.image ? String(sh.image) : old?.image,
        itemId: sh.itemId ? String(sh.itemId) : old?.itemId,
        bought: keepHistory
          ? (old?.bought ?? incomingBought ?? false)
          : (incomingBought ?? false),
        boughtAt: keepHistory
          ? (old?.boughtAt ?? (typeof sh.boughtAt === 'string' ? sh.boughtAt : null))
          : (typeof sh.boughtAt === 'string' ? sh.boughtAt : null),
      };
      if (old) {
        shoppingMap.set(id, clean);
        updatedShopping++;
      } else {
        shoppingMap.set(id, clean);
        addedShopping++;
      }
    }
  }

  if ((obj.version ?? 0) >= 10 && (current.version ?? 0) < 10) {
    shoppingMap.delete('m03');
  }

  return {
    nextState: {
      version: obj.version ?? current.version ?? 1,
      items: Array.from(itemMap.values()),
      tasks: Array.from(taskMap.values()),
      shopping: Array.from(shoppingMap.values()),
    },
    addedItems,
    updatedItems,
    addedTasks,
    updatedTasks,
    addedShopping,
    updatedShopping,
  };
}

export function downloadBlob(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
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
          icon: './icon-192.png',
        });
        return {ok: true, message: 'Notis skickad.'};
      }
    }
    new Notification('Hemkompendium', {body, icon: './icon-192.png'});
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
