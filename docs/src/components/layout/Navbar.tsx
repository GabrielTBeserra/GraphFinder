import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Github, Menu, X } from 'lucide-react';
import { langPath, unprefix, useLang, useUi } from '../../i18n';

const GITHUB_URL = 'https://github.com/GabrielTBeserra/GraphFinder';

export function Navbar() {
  const lang = useLang();
  const ui = useUi();
  const { pathname } = useLocation();
  const clean = unprefix(pathname);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const links = [
    { to: '/docs/client/overview', label: ui.docsUi.clientMode, match: '/docs/client' },
    { to: '/docs/server', label: ui.docsUi.serverMode, match: '/docs/server' },
    { to: '/tools', label: ui.nav.tools, match: '/tools' },
  ];

  const otherLang = lang === 'en' ? 'pt' : 'en';
  const langSwitchTo = lang === 'en' ? `/pt${clean === '/' ? '' : clean}` : clean;

  return (
    <>
      <header className={`site-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-pill">
          <Link to={langPath(lang, '/')} className="nav-brand">
            <img src="/assets/logo.svg" alt="" width={22} height={22} />
            <span>GraphFinder</span>
            <span className="nav-docs-badge">docs</span>
          </Link>

          <nav className="nav-links">
            {links.map((l) => (
              <NavLink
                key={l.match}
                to={langPath(lang, l.to)}
                className={clean.startsWith(l.match) ? 'nav-link active' : 'nav-link'}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            <Link to={langSwitchTo} className="lang-switch" aria-label="Switch language">
              {ui.docsUi.switchLang}
            </Link>
            <a href={GITHUB_URL} target="_blank" rel="noopener" className="nav-github" aria-label="GitHub">
              <Github size={16} />
            </a>
            <button
              type="button"
              className="nav-burger"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-menu ${open ? 'open' : ''}`} aria-hidden={!open}>
        <nav className="mobile-menu-links">
          {links.map((l, i) => (
            <NavLink
              key={l.match}
              to={langPath(lang, l.to)}
              className="mobile-link"
              style={{ transitionDelay: open ? `${80 + i * 60}ms` : '0ms' }}
            >
              {l.label}
            </NavLink>
          ))}
          <NavLink to={langSwitchTo} className="mobile-link" style={{ transitionDelay: open ? '260ms' : '0ms' }}>
            {lang === 'en' ? 'Versão em Português' : 'English version'}
          </NavLink>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener"
            className="mobile-link"
            style={{ transitionDelay: open ? '320ms' : '0ms' }}
          >
            GitHub ↗
          </a>
        </nav>
      </div>
    </>
  );
}
