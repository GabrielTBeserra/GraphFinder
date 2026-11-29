import { useEffect, useState } from 'react';
import { AuditEvent, listAuditEvents, Session } from '../api';

export function AuditViewer({ session }: { session: Session }) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  useEffect(() => { listAuditEvents(session.token).then(setEvents).catch(() => setEvents([])); }, [session.token]);
  return (
    <section>
      <div className="panel-heading"><h2>Mutation audit trail</h2><span>{events.length} recent events</span></div>
      <div className="token-list">
        {events.map((event) => (
          <article className="token-row" key={event.id}>
            <div>
              <strong>{event.action} · {event.resource_type}</strong>
              <div className="job-meta">
                <span>{new Date(event.created_at).toLocaleString()}</span>
                <span>project {event.project_id?.slice(0, 8) ?? 'tenant'}</span>
                <span>actor {event.actor_user_id?.slice(0, 8) ?? 'system'}</span>
              </div>
              <pre className="audit-summary">{JSON.stringify(event.summary)}</pre>
            </div>
          </article>
        ))}
        {events.length === 0 && <p className="empty-state">No mutation events recorded yet.</p>}
      </div>
    </section>
  );
}
