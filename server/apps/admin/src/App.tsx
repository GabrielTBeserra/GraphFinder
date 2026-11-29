import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  getOidcConfig,
  getUpdateStatus,
  listProjects,
  loadSession,
  login,
  logout,
  OidcPublicConfig,
  Project,
  saveSession,
  Session,
  UpdateStatus,
} from './api';
import { GraphViewer } from './GraphViewer';
import { UpdatesPanel } from './UpdatesPanel';
import { Icon, IconName } from './icons';
import { applyTheme, loadTheme, ThemeName } from './theme';
import { CommandPalette, PaletteCommand } from './CommandPalette';
import { NotificationCenter } from './NotificationCenter';
import { notify } from './notifications';
import { setProjectHint } from './projectHint';
import { OverviewDashboard } from './views/OverviewDashboard';
import { ProjectsManager } from './views/ProjectsManager';
import { SourcesManager } from './views/SourcesManager';
import { ProvidersManager } from './views/ProvidersManager';
import { JobsManager } from './views/JobsManager';
import { SearchLab } from './views/SearchLab';
import { AuditViewer } from './views/AuditViewer';
import { ObservabilityPanel } from './views/ObservabilityPanel';
import { TokensManager } from './views/TokensManager';
import { TeamManager } from './views/TeamManager';

function LoginScreen({ onLogin }: { onLogin: (session: Session) => void }) {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [oidcConfig, setOidcConfig] = useState<OidcPublicConfig | null>(null);

  useEffect(() => {
    if (window.location.hash.startsWith('#oidc_token=')) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const token = params.get('oidc_token');
      const expiresAt = params.get('expires_at');
      const userId = params.get('user_id');
      const tenantId = params.get('tenant_id');
      if (token && expiresAt && userId && tenantId) {
        const session = { token, expires_at: expiresAt, user_id: userId, tenant_id: tenantId };
        saveSession(session);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        onLogin(session);
        return;
      }
    }
    getOidcConfig().then(setOidcConfig).catch(() => setOidcConfig({ enabled: false, button_label: 'Continue with SSO' }));
  }, [onLogin]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const session = await login(email, password);
      saveSession(session);
      onLogin(session);
    } catch {
      setError('Credenciais inválidas ou servidor indisponível.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div className="brand-mark">GF</div>
        <p className="eyebrow">GraphFinder Server</p>
        <h1>Control room for distributed knowledge indexing.</h1>
        <form onSubmit={submit} className="login-form">
          <label>
            Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button disabled={loading}>{loading ? 'Authenticating…' : 'Enter console'}</button>
          {oidcConfig?.enabled && (
            <a className="sso-button" href="/api/v1/auth/oidc/start">
              {oidcConfig.button_label}
            </a>
          )}
        </form>
      </section>
    </main>
  );
}

type ViewId =
  | 'overview' | 'graph' | 'jobs' | 'metrics' | 'audit'
  | 'projects' | 'sources' | 'providers'
  | 'team' | 'tokens'
  | 'search' | 'updates';

type NavItem = { id: ViewId; label: string; icon: IconName; heading: string };

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Observe',
    items: [
      { id: 'overview', label: 'Overview', icon: 'overview', heading: 'Indexing operations at a glance.' },
      { id: 'graph', label: 'Graph', icon: 'graph', heading: 'Knowledge graph workspace' },
      { id: 'jobs', label: 'Index jobs', icon: 'jobs', heading: 'Index jobs workspace' },
      { id: 'metrics', label: 'Observability', icon: 'metrics', heading: 'Observability workspace' },
      { id: 'audit', label: 'Audit', icon: 'audit', heading: 'Audit workspace' },
    ],
  },
  {
    label: 'Manage',
    items: [
      { id: 'projects', label: 'Projects', icon: 'projects', heading: 'Projects workspace' },
      { id: 'sources', label: 'Sources', icon: 'sources', heading: 'Sources workspace' },
      { id: 'providers', label: 'Providers', icon: 'providers', heading: 'Providers workspace' },
    ],
  },
  {
    label: 'Access',
    items: [
      { id: 'team', label: 'Team', icon: 'team', heading: 'Team workspace' },
      { id: 'tokens', label: 'API tokens', icon: 'tokens', heading: 'API tokens workspace' },
    ],
  },
  {
    label: 'Tools',
    items: [
      { id: 'search', label: 'Search lab', icon: 'search', heading: 'Search lab workspace' },
      { id: 'updates', label: 'Updates', icon: 'updates', heading: 'Updates workspace' },
    ],
  },
];

const allNavItems = navGroups.flatMap((group) => group.items);

function viewFromHash(): ViewId {
  const slug = window.location.hash.replace(/^#\/?/, '').split('/')[0];
  return allNavItems.find((item) => item.id === slug)?.id ?? 'overview';
}

function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [active, setActiveState] = useState<ViewId>(() => viewFromHash());
  const [projects, setProjects] = useState<Project[]>([]);
  const [status, setStatus] = useState('idle');
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null);
  const [updateToast, setUpdateToast] = useState(false);
  const [theme, setTheme] = useState<ThemeName>(() => loadTheme());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const updateToastShown = useRef(false);

  useEffect(() => { applyTheme(theme); }, [theme]);

  function setActive(view: ViewId) {
    if (view === active) return;
    window.location.hash = `/${view}`;
  }

  useEffect(() => {
    function onHashChange() {
      setActiveState(viewFromHash());
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!session) return;
    setStatus('loading');
    listProjects(session.token)
      .then((items) => {
        setProjects(items);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [session]);

  useEffect(() => {
    if (!session || updateToastShown.current) return;
    getUpdateStatus(session.token)
      .then((info) => {
        setUpdateStatus(info);
        if (!info.has_update || !info.tag_name) return;
        // Notify once per release tag — afterwards the persistent header
        // badge keeps the update visible without nagging.
        const key = 'gf_admin_update_notified';
        try {
          if (localStorage.getItem(key) === info.tag_name) return;
          localStorage.setItem(key, info.tag_name);
        } catch {
          // storage unavailable — the toast still appears this session
        }
        updateToastShown.current = true;
        setUpdateToast(true);
        notify({
          kind: info.severity === 'security' ? 'danger' : 'info',
          title: `GraphFinder ${info.tag_name} available`,
          body: info.severity === 'security' ? 'Security release — review soon.' : 'A new release is ready to deploy.',
          view: 'updates',
        });
      })
      .catch(() => undefined);
  }, [session]);

  const metrics = useMemo(() => [
    ['Projects', projects.length],
    ['Active generations', projects.filter((p) => p.active_generation > 0).length],
    ['Control plane', status === 'error' ? 'degraded' : 'online'],
  ], [projects, status]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const base: PaletteCommand[] = allNavItems.map((item) => ({
      id: `nav:${item.id}`,
      label: `Go to ${item.label}`,
      hint: 'view',
      icon: item.icon,
      keywords: item.id,
      run: () => setActive(item.id),
    }));
    projects.forEach((project) => {
      const openIn = (view: ViewId) => () => { setProjectHint(project.id); setActive(view); };
      base.push(
        { id: `jobs:${project.id}`, label: `Index jobs · ${project.slug}`, hint: 'project', icon: 'jobs', keywords: `project ${project.name} ${project.slug} index run`, run: openIn('jobs') },
        { id: `graph:${project.id}`, label: `Graph · ${project.slug}`, hint: 'project', icon: 'graph', keywords: `project ${project.name} ${project.slug} nodes`, run: openIn('graph') },
        { id: `sources:${project.id}`, label: `Sources · ${project.slug}`, hint: 'project', icon: 'sources', keywords: `project ${project.name} ${project.slug} git repositories`, run: openIn('sources') },
        { id: `search:${project.id}`, label: `Search lab · ${project.slug}`, hint: 'project', icon: 'search', keywords: `project ${project.name} ${project.slug} query`, run: openIn('search') },
      );
    });
    base.push(
      {
        id: 'theme',
        label: theme === 'verdant' ? 'Switch to light theme' : 'Switch to dark theme',
        hint: 'action',
        icon: theme === 'verdant' ? 'sun' : 'moon',
        keywords: 'theme dark light mode palette',
        run: () => setTheme(theme === 'verdant' ? 'oxide' : 'verdant'),
      },
      { id: 'logout', label: 'Sign out', hint: 'action', icon: 'logout', keywords: 'logout exit session', run: () => void signOut() },
    );
    return base;
  }, [projects, theme]);

  if (!session) return <LoginScreen onLogin={setSession} />;

  async function signOut() {
    if (session) await logout(session.token).catch(() => undefined);
    saveSession(null);
    setSession(null);
  }

  const activeItem = allNavItems.find((item) => item.id === active) ?? allNavItems[0];

  return (
    <main className="console-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><span>GF</span><strong>Server</strong></div>
        <nav>
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-group-label">{group.label}</p>
              {group.items.map((item) => (
                <button key={item.id} className={item.id === active ? 'active' : ''} onClick={() => setActive(item.id)}>
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <button className="logout" onClick={signOut}><Icon name="logout" size={16} />Logout</button>
      </aside>
      <section className="workspace">
        <header className="workspace-header">
          <div>
            <p className="eyebrow">{activeItem.label}</p>
            <h1>{activeItem.heading}</h1>
          </div>
          <div className="workspace-header-actions">
            <button
              className="session-chip palette-chip"
              onClick={() => setPaletteOpen(true)}
              title="Command palette (Ctrl+K)"
              aria-label="Open command palette"
            >
              <Icon name="command" size={14} />
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="session-chip theme-toggle"
              onClick={() => setTheme(theme === 'verdant' ? 'oxide' : 'verdant')}
              title={theme === 'verdant' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label="Toggle theme"
            >
              <Icon name={theme === 'verdant' ? 'sun' : 'moon'} size={15} />
              {theme === 'verdant' ? 'Light' : 'Dark'}
            </button>
            <NotificationCenter onNavigate={(view) => setActive(view as ViewId)} />
            <button
              className={`session-chip version-chip ${updateStatus?.has_update ? 'has-update' : ''}`}
              onClick={() => setActive('updates')}
              title={updateStatus?.has_update ? `Update available — ${updateStatus.tag_name}` : 'Release center'}
            >
              {updateStatus?.has_update && <i className="update-dot" />}
              private server · v{updateStatus?.current_version ?? '…'}
            </button>
          </div>
        </header>
        <section className="metric-grid">
          {metrics.map(([label, value]) => (
            <article className="metric-card" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </article>
          ))}
        </section>
        <section className="content-panel">
          {active === 'graph' ? (
            <GraphViewer session={session} projects={projects} />
          ) : active === 'updates' ? (
            <UpdatesPanel session={session} status={updateStatus} onStatus={setUpdateStatus} />
          ) : active === 'audit' ? (
            <AuditViewer session={session} />
          ) : active === 'search' ? (
            <SearchLab session={session} projects={projects} />
          ) : active === 'tokens' ? (
            <TokensManager session={session} projects={projects} />
          ) : active === 'team' ? (
            <TeamManager session={session} />
          ) : active === 'jobs' ? (
            <JobsManager session={session} projects={projects} setProjects={setProjects} />
          ) : active === 'metrics' ? (
            <ObservabilityPanel />
          ) : active === 'overview' ? (
            <OverviewDashboard session={session} projects={projects} status={status} />
          ) : active === 'projects' ? (
            <ProjectsManager session={session} projects={projects} setProjects={setProjects} status={status} />
          ) : active === 'sources' ? (
            <SourcesManager session={session} projects={projects} />
          ) : active === 'providers' ? (
            <ProvidersManager session={session} />
          ) : (
            <div className="empty-state large">Unknown workspace.</div>
          )}
        </section>
      </section>
      {paletteOpen && <CommandPalette commands={commands} onClose={() => setPaletteOpen(false)} />}
      {updateToast && updateStatus?.has_update && (
        <div className="update-toast" role="status">
          <div>
            <strong>GraphFinder {updateStatus.tag_name} available</strong>
            <span>{updateStatus.severity === 'security' ? 'Security release — review soon.' : 'A new release is ready to deploy.'}</span>
          </div>
          <button className="update-toast-review" onClick={() => { setActive('updates'); setUpdateToast(false); }}>
            Review
          </button>
          <button className="update-toast-dismiss" aria-label="Dismiss" onClick={() => setUpdateToast(false)}>×</button>
        </div>
      )}
    </main>
  );
}

export default App;
