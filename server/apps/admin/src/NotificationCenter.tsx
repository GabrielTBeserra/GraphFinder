import { useState, useSyncExternalStore } from 'react';
import { Icon } from './icons';
import {
  clearNotifications,
  getNotifications,
  markAllRead,
  markRead,
  subscribeNotifications,
} from './notifications';
import { formatCompactDate } from './format';

export function NotificationCenter({ onNavigate }: { onNavigate: (view: string) => void }) {
  const [open, setOpen] = useState(false);
  const items = useSyncExternalStore(subscribeNotifications, getNotifications);
  const unread = items.filter((item) => !item.read).length;

  return (
    <div className="notification-root">
      <button
        className={`session-chip notification-bell ${unread ? 'has-unread' : ''}`}
        onClick={() => setOpen((current) => !current)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
      >
        <Icon name="bell" size={15} />
        {unread > 0 && <span className="notification-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notification-drawer" role="dialog" aria-label="Notifications">
          <div className="notification-head">
            <strong>Notifications</strong>
            <div>
              <button onClick={markAllRead}>Mark all read</button>
              <button onClick={clearNotifications}>Clear</button>
            </div>
          </div>
          <div className="notification-list">
            {items.map((item) => (
              <button
                key={item.id}
                className={`notification-row ${item.read ? '' : 'unread'} kind-${item.kind}`}
                onClick={() => {
                  markRead(item.id);
                  if (item.view) {
                    onNavigate(item.view);
                    setOpen(false);
                  }
                }}
              >
                <i className="notification-dot" aria-hidden="true" />
                <span className="notification-body">
                  <strong>{item.title}</strong>
                  {item.body && <span>{item.body}</span>}
                  <em>{formatCompactDate(item.created_at)}</em>
                </span>
              </button>
            ))}
            {items.length === 0 && <p className="notification-empty">Nothing yet — job completions, failures and release notices appear here.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
