import { FormEvent, useEffect, useState } from 'react';
import {
  AuditEvent,
  configureSourceWebhook,
  createSource,
  deleteSource,
  GitProvider,
  listAuditEvents,
  listGitProviders,
  listSources,
  Project,
  Session,
  Source,
  testSourceWebhook,
} from '../api';
import { formatCompactDate } from '../format';
import { Column, DataTable } from '../DataTable';
import { getProjectHint, setProjectHint } from '../projectHint';

const sourceColumns = (providerName: (id?: string | null) => string, onRemove: (id: string) => void): Column<Source>[] => [
  {
    key: 'uri',
    label: 'Repository',
    sortValue: (source) => source.uri,
    render: (source) => (
      <div className="cell-stack">
        <strong className="cell-break">{source.uri}</strong>
        <span className="cell-dim">branch {source.branch ?? 'default'} · include {source.include_patterns.length} · exclude {source.exclude_patterns.length}</span>
      </div>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    sortValue: (source) => source.indexing_status,
    render: (source) => <code className={`job-status ${source.indexing_status}`}>{source.indexing_status}</code>,
  },
  {
    key: 'commit',
    label: 'Commit',
    render: (source) => <span className="cell-mono">{source.last_indexed_commit ? source.last_indexed_commit.slice(0, 10) : 'not indexed'}</span>,
  },
  {
    key: 'auth',
    label: 'Auth',
    sortValue: (source) => providerName(source.credential_ref),
    render: (source) => providerName(source.credential_ref),
  },
  {
    key: 'automation',
    label: 'Automation',
    render: (source) => source.auto_index_interval_seconds ? `every ${Math.round(source.auto_index_interval_seconds / 60)}m` : 'manual/push',
  },
  {
    key: 'next',
    label: 'Next run',
    sortValue: (source) => source.next_index_at ? Date.parse(source.next_index_at) : 0,
    render: (source) => <span className="cell-mono">{source.next_index_at ? formatCompactDate(source.next_index_at) : '—'}</span>,
  },
  {
    key: 'actions',
    label: '',
    width: '80px',
    render: (source) => <button className="danger-button" onClick={() => onRemove(source.id)}>Remove</button>,
  },
];

export function SourcesManager({ session, projects }: { session: Session; projects: Project[] }) {
  const [projectId, setProjectId] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [providers, setProviders] = useState<GitProvider[]>([]);
  const [sourceForm, setSourceForm] = useState({ uri: '', branch: 'main', include: '', exclude: '', providerId: '', automation: 'manual', webhookProvider: 'github' });
  const [pushForm, setPushForm] = useState({ sourceId: '', provider: 'github' });
  const [webhookSetup, setWebhookSetup] = useState<{ endpoint: string; secret: string; provider: string } | null>(null);
  const [deliveries, setDeliveries] = useState<AuditEvent[]>([]);
  const [testSourceId, setTestSourceId] = useState('');
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState('');
  const hint = getProjectHint();
  const project = projects.find((item) => item.id === projectId) ?? projects.find((item) => item.id === hint) ?? projects[0];

  useEffect(() => {
    listGitProviders(session.token).then(setProviders).catch(() => setProviders([]));
  }, [session.token]);

  useEffect(() => {
    if (!project) {
      setSources([]);
      return;
    }
    setProjectId(project.id);
    listSources(session.token, project.id).then(setSources).catch(() => setSources([]));
  }, [session.token, project?.id]);

  useEffect(() => {
    const ids = new Set(sources.map((source) => source.id));
    if (ids.size === 0) {
      setDeliveries([]);
      return;
    }
    listAuditEvents(session.token)
      .then((events) => setDeliveries(events.filter((event) => event.action === 'webhook' && event.resource_id && ids.has(event.resource_id))))
      .catch(() => setDeliveries([]));
  }, [session.token, sources]);

  function randomSecret() {
    return Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  async function enablePush(sourceId: string, provider: string) {
    const secret = randomSecret();
    const config = await configureSourceWebhook(session.token, sourceId, { provider, secret, enabled: true });
    setWebhookSetup({ endpoint: `${window.location.origin}${config.endpoint_path}`, secret, provider });
    return config;
  }

  async function submitSource(event: FormEvent) {
    event.preventDefault();
    if (!project) return;
    const split = (value: string) => value.split('\n').map((item) => item.trim()).filter(Boolean);
    try {
      const interval = /^\d+$/.test(sourceForm.automation) ? Number(sourceForm.automation) : null;
      const created = await createSource(session.token, project.id, {
        kind: 'git',
        uri: sourceForm.uri,
        branch: sourceForm.branch || null,
        credential_ref: sourceForm.providerId || null,
        auto_index_interval_seconds: interval,
        include_patterns: split(sourceForm.include),
        exclude_patterns: split(sourceForm.exclude),
      });
      if (sourceForm.automation === 'push') await enablePush(created.id, sourceForm.webhookProvider);
      setSourceForm({ uri: '', branch: 'main', include: '', exclude: '', providerId: '', automation: 'manual', webhookProvider: 'github' });
      setSources(await listSources(session.token, project.id));
      setMessage('source created');
    } catch {
      setMessage('source creation failed');
    }
  }

  async function submitPush(event: FormEvent) {
    event.preventDefault();
    if (!pushForm.sourceId) return;
    try {
      await enablePush(pushForm.sourceId, pushForm.provider);
      setMessage('push webhook enabled — copy the secret below now');
    } catch {
      setMessage('webhook configuration failed');
    }
  }

  async function runWebhookTest() {
    if (!testSourceId) return;
    setTesting(true);
    try {
      const result = await testSourceWebhook(session.token, testSourceId);
      setMessage(`webhook test recorded — provider ${result.provider}${result.enabled ? '' : ' (webhook is disabled)'}`);
      setSources(await listSources(session.token, project!.id).catch(() => sources));
    } catch {
      setMessage('webhook test failed — configure the webhook first');
    } finally {
      setTesting(false);
    }
  }

  async function removeSource(id: string) {
    if (!project) return;
    await deleteSource(session.token, id).catch(() => undefined);
    setSources(await listSources(session.token, project.id).catch(() => []));
  }

  if (!project) return <p className="empty-state">Create a project before configuring git sources.</p>;

  const providerName = (id?: string | null) => providers.find((provider) => provider.id === id)?.name ?? 'none';

  return (
    <section>
      <div className="panel-heading">
        <h2>Git sources · {project.slug}</h2>
        <span>{sources.length} configured</span>
      </div>
      <div className="source-toolbar">
        <select value={project.id} onChange={(event) => { setProjectId(event.target.value); setProjectHint(event.target.value); }}>
          {projects.map((item) => <option key={item.id} value={item.id}>{item.slug}</option>)}
        </select>
      </div>
      <div className="source-manager-grid">
        <section>
          <h3 className="section-label">Configured sources</h3>
          <DataTable
            columns={sourceColumns(providerName, removeSource)}
            rows={sources}
            rowKey={(source) => source.id}
            filterText={(source) => `${source.uri} ${source.branch ?? ''} ${source.indexing_status} ${providerName(source.credential_ref)}`}
            pageSize={8}
            emptyMessage="No git sources configured for this project."
          />
        </section>
        <section>
          <form className="inline-form source-form" onSubmit={submitSource}>
            <h3>Add git source</h3>
            <input placeholder="https://github.com/org/repo.git" value={sourceForm.uri} onChange={(e) => setSourceForm({ ...sourceForm, uri: e.target.value })} required />
            <input placeholder="branch" value={sourceForm.branch} onChange={(e) => setSourceForm({ ...sourceForm, branch: e.target.value })} />
            <select value={sourceForm.providerId} onChange={(e) => setSourceForm({ ...sourceForm, providerId: e.target.value })}>
              <option value="">public repository / no provider</option>
              {providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name} · {provider.host}</option>)}
            </select>
            <select value={sourceForm.automation} onChange={(e) => setSourceForm({ ...sourceForm, automation: e.target.value })}>
              <option value="manual">manual indexing</option>
              <option value="push">after push · webhook</option>
              <option value="300">every 5 minutes</option>
              <option value="900">every 15 minutes</option>
              <option value="3600">every hour</option>
              <option value="21600">every 6 hours</option>
            </select>
            {sourceForm.automation === 'push' && (
              <select value={sourceForm.webhookProvider} onChange={(e) => setSourceForm({ ...sourceForm, webhookProvider: e.target.value })}>
                <option value="github">GitHub webhook</option>
                <option value="gitlab">GitLab webhook</option>
                <option value="azure_devops">Azure DevOps service hook</option>
                <option value="generic">generic HMAC webhook</option>
              </select>
            )}
            <textarea placeholder="include patterns, one per line" value={sourceForm.include} onChange={(e) => setSourceForm({ ...sourceForm, include: e.target.value })} />
            <textarea placeholder="exclude patterns, one per line" value={sourceForm.exclude} onChange={(e) => setSourceForm({ ...sourceForm, exclude: e.target.value })} />
            <button>Add git source</button>
          </form>
          <form className="inline-form source-form" onSubmit={submitPush}>
            <h3>Enable after-push indexing</h3>
            <select value={pushForm.sourceId} onChange={(e) => setPushForm({ ...pushForm, sourceId: e.target.value })} required>
              <option value="">select source</option>
              {sources.map((source) => <option key={source.id} value={source.id}>{source.uri}</option>)}
            </select>
            <select value={pushForm.provider} onChange={(e) => setPushForm({ ...pushForm, provider: e.target.value })}>
              <option value="github">GitHub webhook</option>
              <option value="gitlab">GitLab webhook</option>
              <option value="azure_devops">Azure DevOps service hook</option>
              <option value="generic">generic HMAC webhook</option>
            </select>
            <button>Generate webhook configuration</button>
          </form>
          {webhookSetup && (
            <div className="token-secret-panel">
              <strong>Configure this webhook once — the secret is shown only now</strong>
              <pre>{`URL: ${webhookSetup.endpoint}\nSecret/password: ${webhookSetup.secret}\nProvider: ${webhookSetup.provider}${webhookSetup.provider === 'azure_devops' ? '\nAzure basic auth username: graphfinder' : ''}`}</pre>
            </div>
          )}
          <div className="inline-form source-form webhook-test">
            <h3>Test webhook delivery</h3>
            <div className="inline-form horizontal">
              <select value={testSourceId} onChange={(e) => setTestSourceId(e.target.value)} required>
                <option value="">select source</option>
                {sources.map((source) => <option key={source.id} value={source.id}>{source.uri}</option>)}
              </select>
              <button type="button" onClick={runWebhookTest} disabled={testing || !testSourceId}>{testing ? 'Testing…' : 'Send test ping'}</button>
            </div>
          </div>
          <div className="source-block">
            <h3>Webhook deliveries</h3>
            <div className="token-list">
              {deliveries.slice(0, 10).map((event) => {
                const summary = event.summary as { status?: string; job_id?: string | null; reason?: string };
                const source = sources.find((item) => item.id === event.resource_id);
                return (
                  <article className="token-row" key={event.id}>
                    <div>
                      <strong>{summary.status ?? 'delivery'}{summary.reason ? ` · ${summary.reason}` : ''}</strong>
                      <div className="job-meta">
                        <span>{new Date(event.created_at).toLocaleString()}</span>
                        {source && <span>{source.uri.split('/').slice(-2).join('/')}</span>}
                        {summary.job_id && <span>job {summary.job_id.slice(0, 8)}</span>}
                      </div>
                    </div>
                  </article>
                );
              })}
              {deliveries.length === 0 && <p className="empty-state">No webhook deliveries recorded for this project yet.</p>}
            </div>
          </div>
          {message && <p className="operation-message">{message}</p>}
        </section>
      </div>
    </section>
  );
}
