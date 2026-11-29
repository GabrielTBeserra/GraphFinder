import { FormEvent, useEffect, useState } from 'react';
import {
  createUser,
  listUsers,
  Session,
  TenantUser,
  updateUserRole,
} from '../api';

export function TeamManager({ session }: { session: Session }) {
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [userForm, setUserForm] = useState({ email: '', display_name: '', password: '', role: 'viewer' });
  const [message, setMessage] = useState('');

  async function load() {
    setUsers(await listUsers(session.token));
  }

  useEffect(() => { load().catch(() => setMessage('failed to load users')); }, [session.token]);

  async function submitUser(event: FormEvent) {
    event.preventDefault();
    const created = await createUser(session.token, userForm).catch(() => undefined);
    if (!created) return setMessage('failed to create user');
    setMessage(`user ${created.email} created/updated`);
    setUserForm({ email: '', display_name: '', password: '', role: 'viewer' });
    await load();
  }

  return (
    <section>
      <div className="panel-heading"><h2>Team</h2><span>{users.length} members</span></div>
      <form className="inline-form compact" onSubmit={submitUser}>
        <input type="email" placeholder="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required />
        <input placeholder="display name" value={userForm.display_name} onChange={(e) => setUserForm({ ...userForm, display_name: e.target.value })} required />
        <input type="password" placeholder="temporary password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} required />
        <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
          {['viewer', 'member', 'admin', 'owner'].map((role) => <option key={role}>{role}</option>)}
        </select>
        <button>Create/update user</button>
      </form>
      <div className="token-list">
        {users.map((user) => (
          <article className="token-row" key={user.id}>
            <div>
              <strong>{user.display_name || user.email}</strong>
              <div className="job-meta"><span>{user.email}</span><span>{user.status}</span></div>
            </div>
            <select value={user.role ?? 'viewer'} onChange={(e) => updateUserRole(session.token, user.id, e.target.value).then(load)}>
              {['viewer', 'member', 'admin', 'owner'].map((role) => <option key={role}>{role}</option>)}
            </select>
          </article>
        ))}
        {users.length === 0 && <p className="empty-state">No team members yet.</p>}
      </div>
      {message && <p className="operation-message">{message}</p>}
    </section>
  );
}
