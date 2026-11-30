import { FormEvent, useEffect, useState } from 'react';
import {
  ApiToken,
  createApiToken,
  listApiTokens,
  Project,
  revokeApiToken,
  Session,
} from '../api';

const tokenScopeOptions = [
  ['search:read', 'search:read — semantic and vault search'],
  ['code:read', 'code:read — code search and file inspection'],
  ['index:trigger', 'index:trigger — enqueue indexing jobs'],
  ['vault:write', 'vault:write — create and update managed notes'],
  ['vault:delete', 'vault:delete — delete managed notes'],
  ['project:write', 'project:write — manage projects and sources'],
  ['tokens:manage', 'tokens:manage — manage API tokens'],
] as const;

export function TokensManager({ session, projects }: { session: Session; projects: Project[] }) {
  const [tokens, setTokens] = useState<ApiToken[]>([]);
  const [tokenForm, setTokenForm] = useState({ name: 'mcp-client', scopes: ['search:read', 'code:read'], projectId: '', days: '30' });
  const [createdToken, setCreatedToken] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    setTokens(await listApiTokens(session.token));
  }

  useEffect(() => { load().catch(() => setMessage('failed to load tokens')); }, [session.token]);

  async function submitToken(event: FormEvent) {
    event.preventDefault();
    if (tokenForm.scopes.length === 0) {
      setMessage('select at least one scope');
      return;
    }
    const projectIds = tokenForm.projectId ? [tokenForm.projectId] : undefined;
    const created = await createApiToken(session.token, {
      name: tokenForm.name,
      scopes: tokenForm.scopes,
      project_ids: projectIds,
      expires_in_days: tokenForm.days ? Number(tokenForm.days) : undefined,
    }).catch(() => undefined);
    if (!created) return setMessage('failed to create token');
    setCreatedToken(created.token);
    setMessage('token created — copy it now; it will not be shown again');
    await load();
  }

  const snippet = createdToken ? JSON.stringify({
    mcpServers: { graphfinder: { url: `${window.location.origin}/mcp`, headers: { Authorization: `Bearer ${createdToken}` } } },
  }, null, 2) : '';

  return (
    <section>
      <div className="panel-heading"><h2>API tokens</h2><span>{tokens.length} registered</span></div>
      <form className="inline-form compact" onSubmit={submitToken}>
        <input placeholder="token name" value={tokenForm.name} onChange={(e) => setTokenForm({ ...tokenForm, name: e.target.value })} required />
        <select
          className="scope-select"
          multiple
          required
          value={tokenForm.scopes}
          onChange={(e) => setTokenForm({ ...tokenForm, scopes: Array.from(e.target.selectedOptions, (option) => option.value) })}
        >
          {tokenScopeOptions.map(([scope, label]) => <option key={scope} value={scope}>{label}</option>)}
        </select>
        <small className="field-hint">Hold Ctrl/Cmd to select multiple scopes.</small>
        <select value={tokenForm.projectId} onChange={(e) => setTokenForm({ ...tokenForm, projectId: e.target.value })}>
          <option value="">all allowed projects</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.slug}</option>)}
        </select>
        <input type="number" min="1" placeholder="expires days" value={tokenForm.days} onChange={(e) => setTokenForm({ ...tokenForm, days: e.target.value })} />
        <button>Create token</button>
      </form>
      {createdToken && (
        <div className="token-secret-panel">
          <strong>Copy MCP configuration</strong>
          <pre>{snippet}</pre>
        </div>
      )}
      <div className="token-list">
        {tokens.map((token) => (
          <article className="token-row" key={token.id}>
            <div>
              <strong>{token.name}</strong>
              <div className="job-meta">
                <span>{token.scopes.join(', ')}</span>
                <span>{token.project_ids?.length ? `${token.project_ids.length} project(s)` : 'all projects'}</span>
                <span>expires {token.expires_at?.slice(0, 10) ?? 'never'}</span>
                <span>last used {token.last_used_at ? token.last_used_at.slice(0, 10) : 'never'}</span>
              </div>
            </div>
            {!token.revoked_at && <button onClick={() => revokeApiToken(session.token, token.id).then(load)}>Revoke</button>}
          </article>
        ))}
        {tokens.length === 0 && <p className="empty-state">No API tokens registered yet.</p>}
      </div>
      {message && <p className="operation-message">{message}</p>}
    </section>
  );
}
