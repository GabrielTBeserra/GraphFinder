import { useEffect, useState } from 'react';
import { AuditEvent, listAuditEvents, Session } from '../api';
import { Column, DataTable } from '../DataTable';

const columns: Column<AuditEvent>[] = [
  {
    key: 'created_at',
    label: 'When',
    width: '170px',
    sortValue: (event) => Date.parse(event.created_at),
    render: (event) => <span className="cell-mono">{new Date(event.created_at).toLocaleString()}</span>,
  },
  {
    key: 'action',
    label: 'Action',
    sortValue: (event) => event.action,
    render: (event) => <strong>{event.action}</strong>,
  },
  {
    key: 'resource',
    label: 'Resource',
    sortValue: (event) => event.resource_type,
    render: (event) => (
      <div className="cell-stack">
        <span>{event.resource_type}</span>
        {event.resource_id && <span className="cell-dim">{event.resource_id.slice(0, 8)}</span>}
      </div>
    ),
  },
  {
    key: 'actor',
    label: 'Actor',
    sortValue: (event) => event.actor_user_id ?? 'system',
    render: (event) => <span className="cell-mono">{event.actor_user_id ? event.actor_user_id.slice(0, 8) : 'system'}</span>,
  },
  {
    key: 'project',
    label: 'Project',
    render: (event) => <span className="cell-mono">{event.project_id?.slice(0, 8) ?? 'tenant'}</span>,
  },
  {
    key: 'summary',
    label: 'Summary',
    render: (event) => <pre className="audit-summary">{JSON.stringify(event.summary)}</pre>,
  },
];

export function AuditViewer({ session }: { session: Session }) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    listAuditEvents(session.token)
      .then((items) => { if (!cancelled) { setEvents(items); setLoading(false); } })
      .catch(() => { if (!cancelled) { setError('failed to load audit trail'); setLoading(false); } });
    return () => { cancelled = true; };
  }, [session.token]);

  return (
    <section>
      <div className="panel-heading"><h2>Mutation audit trail</h2><span>{events.length} recent events</span></div>
      {error && <p className="operation-message">{error}</p>}
      {loading ? (
        <p className="empty-state">Loading audit trail…</p>
      ) : (
        <DataTable
          columns={columns}
          rows={events}
          rowKey={(event) => event.id}
          filterText={(event) => `${event.action} ${event.resource_type} ${event.actor_user_id ?? ''} ${event.project_id ?? ''} ${JSON.stringify(event.summary)}`}
          pageSize={12}
          emptyMessage="No mutation events recorded yet."
        />
      )}
    </section>
  );
}
