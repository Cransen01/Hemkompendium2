export interface HomeItem {
  id: string;
  room: string;
  tag?: string;
  name: string;
  model: string;
  notes: string;
  image?: string;
  manualUrl?: string;
}

export interface MaintenanceTask {
  id: string;
  itemId: string;
  category: string;
  tag?: string;
  title: string;
  intervalDays: number;
  lastDone: string | null;
  notes: string;
}

export type ShoppingPriority = 1 | 2 | 3 | 4 | 5 | 6;

export interface ShoppingItem {
  id: string;
  title: string;
  priority: ShoppingPriority;
  room: string;
  tags: string[];
  price: number | null;
  priceText?: string;
  qty: number;
  url?: string;
  notes: string;
  image?: string;
  itemId?: string;
  bought: boolean;
  boughtAt?: string | null;
}

export interface AppState {
  version?: number;
  items: HomeItem[];
  tasks: MaintenanceTask[];
  shopping: ShoppingItem[];
}

export type DueStatus = 'overdue' | 'soon' | 'ok';

export interface DueInfo {
  status: DueStatus;
  daysLeft: number;
  text: string;
  nextDate: Date | null;
}

export type TabId = 'tasks' | 'items' | 'garments' | 'shopping' | 'settings';

export type GarmentFilter = 'all' | 'vardagsplagg' | 'skor' | 'latex';

export type IntervalFilter = 'all' | 'due' | '7' | '30' | '90' | '180' | '365';

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}
