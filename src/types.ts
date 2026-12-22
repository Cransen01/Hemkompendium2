export interface HomeItem {
  id: string;
  room: string;
  name: string;
  model: string;
  notes: string;
}

export interface MaintenanceTask {
  id: string;
  itemId: string;
  category: string;
  title: string;
  intervalDays: number;
  lastDone: string | null;
  notes: string;
}

export interface AppState {
  version?: number;
  items: HomeItem[];
  tasks: MaintenanceTask[];
}

export type DueStatus = 'overdue' | 'soon' | 'ok';

export interface DueInfo {
  status: DueStatus;
  daysLeft: number;
  text: string;
  nextDate: Date | null;
}

export type TabId = 'tasks' | 'items' | 'latex' | 'settings';

export type IntervalFilter = 'all' | 'due' | '7' | '30' | '90' | '180' | '365';

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}
