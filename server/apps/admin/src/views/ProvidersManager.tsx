import { FormEvent, useEffect, useState } from 'react';
import {
  createGitProvider,
  deleteGitProvider,
  GitProvider,
  listGitProviders,
  Session,
} from '../api';
import { formatCompactDate } from '../format';

export function ProvidersManager({ session }: { session: Session }) {
  const [providers, setProviders] = useState<GitProvider[]>([]);
  const [form, setForm] = useState({ name: '', provider: 'github', host: 'github.com', username: '', token: '' });
  const [message, setMessage] = useState('');

  async function load() {
    setProviders(await listGitProviders(session.token));
  }
  useEffect(() => { load().catch(() => setMessage('failed to load git providers')); }, [session.token]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await createGitProvider(session.token, {
        name: form.name,
        provider: form.provider,
        host: form.host,
        username: form.username || undefined,
        token: form.token,
      });
      setForm({ name: '', provider: form.provider, host: form.host, username: '', token: '' });
      setMessage('provider credential stored encrypted');
      await load();
    } catch {
      setMessage('provider creation failed — check encryption key and host');
    }
  }

  async function remove(id: string) {
    try {
      await deleteGitProvider(session.token, id);
      setMessage('provider removed');
      await load();
    } catch {
      setMessage('provider is still used by a source');
    }
  }

  return (
    <section className="tokens-grid">
      <div>
        <div className="panel-heading"><h2>Git providers</h2><span>{providers.length} configured</span></div>
        <div className="token-list">
          {providers.map((provider) => (
            <article className="token-row" key={provider.id}>
              <div>
                <strong>{provider.name}</strong>
                <div className="job-meta">
                  <span>{provider.provider}</span><span>{provider.host}</span><span>user {provider.username}</span><span>token {provider.secret_hint}</span><span>{provider.sources_count} source(s)</span><span>last used {provider.last_used_at ? formatCompactDate(provider.last_used_at) : 'never'}</span>
                </div>
              </div>
              <button onClick={() => remove(provider.id)}>Remove</button>
            </article>
          ))}
          {providers.length === 0 && <p className="empty-state">No private Git providers configured.</p>}
        </div>
      </div>
      <div>
        <form className="inline-form compact" onSubmit={submit}>
          <input placeholder="credential name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <select value={form.provider} onChange={(e) => {
            const provider = e.target.value;
            const host = provider === 'github' ? 'github.com' : provider === 'gitlab' ? 'gitlab.com' : provider === 'azure_devops' ? 'dev.azure.com' : form.host;
            setForm({ ...form, provider, host });
          }}>
            <option value="github">GitHub</option>
            <option value="gitlab">GitLab</option>
            <option value="azure_devops">Azure DevOps</option>
            <option value="generic">Generic HTTPS Git</option>
          </select>
          <input placeholder="host" value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} required />
          <input placeholder="username (optional for known providers)" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <input type="password" placeholder="personal access token" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} required />
          <small className="field-hint">Tokens are encrypted at rest with GF_CREDENTIALS_ENCRYPTION_KEY and are never returned by the API.</small>
          <small className="field-hint">GitHub fine-grained PAT: leave username empty (GraphFinder uses `oauth2`), include this repository in Repository access, grant Contents: Read-only, and authorize org SSO when required. Cloning does not need write access.</small>
          <button>Store provider credential</button>
        </form>
        {message && <p className="operation-message">{message}</p>}
      </div>
    </section>
  );
}
