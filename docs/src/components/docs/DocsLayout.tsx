import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronRight, ListTree, Monitor, Server } from 'lucide-react';
import { langPath, unprefix, useLang, useUi } from '../../i18n';
import { clientDocs, titleFor } from '../../content/clientDocs';
import type { TocItem } from './DocBody';

const groupOrder = ['start', 'app', 'graph', 'mcp', 'ref'] as const;

function groupLabel(group: (typeof groupOrder)[number], ui: ReturnType<typeof useUi>): string {
  const map = {
    start: ui.docsUi.gettingStarted,
    app: ui.docsUi.desktopApp,
    graph: ui.docsUi.codeAndGraph,
    mcp: ui.docsUi.cliAndMcp,
    ref: ui.docsUi.reference,
  } as const;
  return map[group];
}

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState<string>('');
  useEffect(() => {
    if (!ids.length) return;
    const onScroll = () => {
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 120) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ids]);
  return active;
}

function Sidebar({ mobile, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const lang = useLang();
  const ui = useUi();
  const { pathname } = useLocation();
  const clean = unprefix(pathname);
  const inServer = clean.startsWith('/docs/server');

  const groups = groupOrder.map((g) => ({
    group: g,
    label: groupLabel(g, ui),
    items: clientDocs.filter((p) => p.group === g),
  }));

  const nav = (
    <nav className="docs-nav">
      <Link to={langPath(lang, '/')} className="docs-back" onClick={onNavigate}>
        <ArrowLeft size={13} /> {ui.docsUi.backToLanding}
      </Link>

      <div className="mode-switch">
        <NavLink
          to={langPath(lang, '/docs/client/overview')}
          onClick={onNavigate}
          className={!inServer ? 'mode active' : 'mode'}
        >
          <Monitor size={14} />
          {ui.docsUi.clientMode}
        </NavLink>
        <NavLink
          to={langPath(lang, '/docs/server')}
          onClick={onNavigate}
          className={inServer ? 'mode active' : 'mode'}
        >
          <Server size={14} />
          {ui.docsUi.serverMode}
        </NavLink>
      </div>

      {!inServer &&
        groups.map(({ group, label, items }) => (
          <div key={group} className="docs-group">
            <p className="docs-group-label">{label}</p>
            {items.map((p) => (
              <NavLink
                key={p.slug}
                to={langPath(lang, `/docs/client/${p.slug}`)}
                onClick={onNavigate}
                className={({ isActive }) => (isActive ? 'docs-link active' : 'docs-link')}
              >
                {titleFor(p.slug, lang)}
              </NavLink>
            ))}
          </div>
        ))}

      {inServer && (
        <div className="docs-group">
          <p className="docs-group-label">{ui.docsUi.serverMode}</p>
          <NavLink
            to={langPath(lang, '/docs/server')}
            onClick={onNavigate}
            className={({ isActive }) => (isActive ? 'docs-link active' : 'docs-link')}
          >
            {lang === 'pt' ? 'Manual completo' : 'Complete manual'}
          </NavLink>
        </div>
      )}
    </nav>
  );

  if (mobile) {
    return <div className="docs-drawer">{nav}</div>;
  }
  return <aside className="docs-sidebar">{nav}</aside>;
}

function Toc({ items }: { items: TocItem[] }) {
  const ui = useUi();
  const active = useScrollSpy(items.map((i) => i.id));
  if (!items.length) return <div />;
  return (
    <aside className="docs-toc">
      <p className="toc-title">
        <ListTree size={13} /> {ui.docsUi.onThisPage}
      </p>
      <div className="toc-list">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={
              'toc-link ' + (item.depth === 3 ? 'depth-3 ' : '') + (active === item.id ? 'active' : '')
            }
          >
            {item.label}
          </a>
        ))}
      </div>
    </aside>
  );
}

export function DocsLayout({ toc, children }: { toc: TocItem[]; children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setDrawerOpen(false), [pathname]);

  return (
    <div className="docs-shell">
      <Sidebar />
      <main className="docs-main">{children}</main>
      <Toc items={toc} />

      <button
        type="button"
        className="docs-mobile-toggle"
        onClick={() => setDrawerOpen((o) => !o)}
        aria-expanded={drawerOpen}
      >
        <ListTree size={15} />
        <span>Docs</span>
        <ChevronRight size={14} className={drawerOpen ? 'rotate-90 transition-transform' : 'transition-transform'} />
      </button>
      {drawerOpen && (
        <div className="docs-drawer-wrap" onClick={() => setDrawerOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <Sidebar mobile onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
