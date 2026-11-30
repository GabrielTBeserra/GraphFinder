export type AppNotification = {
  id: string;
  kind: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  body?: string;
  view?: string;
  created_at: string;
  read: boolean;
};

const KEY = 'gf_admin_notifications';
const MAX_ITEMS = 50;

let items: AppNotification[] = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AppNotification[]) : [];
  } catch {
    return [];
  }
})();

const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // storage unavailable — notifications live in memory only
  }
  listeners.forEach((listener) => listener());
}

export function getNotifications(): AppNotification[] {
  return items;
}

export function subscribeNotifications(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify(entry: Omit<AppNotification, 'id' | 'created_at' | 'read'>) {
  items = [
    {
      ...entry,
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      created_at: new Date().toISOString(),
      read: false,
    },
    ...items,
  ].slice(0, MAX_ITEMS);
  persist();
}

export function markAllRead() {
  if (items.every((item) => item.read)) return;
  items = items.map((item) => ({ ...item, read: true }));
  persist();
}

export function markRead(id: string) {
  const target = items.find((item) => item.id === id);
  if (!target || target.read) return;
  items = items.map((item) => (item.id === id ? { ...item, read: true } : item));
  persist();
}

export function clearNotifications() {
  items = [];
  persist();
}
