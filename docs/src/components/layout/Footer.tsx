import { Link } from 'react-router-dom';
import { Github } from 'lucide-react';
import { langPath, useLang, useUi } from '../../i18n';

export function Footer() {
  const lang = useLang();
  const ui = useUi();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <img src="/assets/logo.svg" alt="" width={28} height={28} />
          <div>
            <p className="footer-name">GraphFinder</p>
            <p className="footer-tag">{ui.footer.tagline}</p>
          </div>
        </div>
        <div className="footer-cols">
          <div>
            <p className="footer-head">{ui.footer.docs}</p>
            <Link to={langPath(lang, '/docs/client/overview')}>{ui.docsUi.clientMode}</Link>
            <Link to={langPath(lang, '/docs/server')}>{ui.docsUi.serverMode}</Link>
            <Link to={langPath(lang, '/docs/client/mcp')}>MCP</Link>
            <Link to={langPath(lang, '/tools')}>{ui.nav.tools}</Link>
          </div>
          <div>
            <p className="footer-head">{ui.footer.resources}</p>
            <a href="https://github.com/GabrielTBeserra/GraphFinder" target="_blank" rel="noopener">
              GitHub
            </a>
            <a href="https://github.com/GabrielTBeserra/GraphFinder/releases" target="_blank" rel="noopener">
              Releases
            </a>
            <a
              href="https://github.com/GabrielTBeserra/GraphFinder/blob/main/CHANGELOG.md"
              target="_blank"
              rel="noopener"
            >
              Changelog
            </a>
          </div>
        </div>
      </div>
      <div className="footer-base">
        <span>{ui.footer.rights}</span>
        <a href="https://github.com/GabrielTBeserra/GraphFinder" target="_blank" rel="noopener" aria-label="GitHub">
          <Github size={14} />
        </a>
      </div>
    </footer>
  );
}
