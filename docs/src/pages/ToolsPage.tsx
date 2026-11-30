import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Terminal, Wrench } from 'lucide-react';
import FadeContent from '../components/reactbits/FadeContent/FadeContent';
import { langPath, useLang, useUi } from '../i18n';
import manifest from '../content/tools-json/tools.json';

interface ToolParam {
  description?: string;
  type?: string | string[];
  default?: unknown;
}
interface Tool {
  name: string;
  description: string;
  parameters?: { properties?: Record<string, ToolParam>; required?: string[] };
}

const GROUP_OF: Record<string, 'knowledge' | 'authoring' | 'graph' | 'code' | 'vault'> = {
  search_semantic: 'knowledge',
  read_section: 'knowledge',
  get_compressed_context: 'knowledge',
  list_recent_notes: 'knowledge',
  suggest_links: 'authoring',
  store_context: 'authoring',
  update_section: 'authoring',
  link_notes: 'authoring',
  rename_note: 'authoring',
  delete_note: 'authoring',
  get_graph_neighborhood: 'graph',
  find_path: 'graph',
  explain_node: 'graph',
  get_community_report: 'graph',
  export_graph: 'graph',
  get_vault_stats: 'graph',
  search_code: 'code',
  find_files: 'code',
  get_file_context: 'code',
  read_code_chunk: 'code',
  get_code_dependencies: 'code',
  list_projects: 'vault',
  create_project: 'vault',
  switch_project: 'vault',
  sync_vault: 'vault',
  validate_vault: 'vault',
};

const groupLabels = {
  en: {
    knowledge: 'Knowledge retrieval',
    authoring: 'Authoring & linking',
    graph: 'Graph & architecture',
    code: 'Codebase intelligence',
    vault: 'Projects & vault',
  },
  pt: {
    knowledge: 'Recuperação de conhecimento',
    authoring: 'Autoria & links',
    graph: 'Grafo & arquitetura',
    code: 'Inteligência de código',
    vault: 'Projetos & vault',
  },
};

const pageCopy = {
  en: {
    kicker: 'MCP reference',
    title: 'The 26 tools agents call.',
    lead: 'Every tool accepts an optional project parameter to target a specific vault without cross-contamination. Dashed parameters are optional.',
    search: 'Filter tools…',
    required: 'required',
    optional: 'optional',
    endpoint: 'Endpoints',
    embed: 'Embedded (Client Mode)',
    remote: 'Remote (Server Mode)',
  },
  pt: {
    kicker: 'Referência MCP',
    title: 'As 26 ferramentas que agentes chamam.',
    lead: 'Toda ferramenta aceita um parâmetro project opcional para mirar um vault específico sem contaminação cruzada. Parâmetros tracejados são opcionais.',
    search: 'Filtrar ferramentas…',
    required: 'obrigatório',
    optional: 'opcional',
    endpoint: 'Endpoints',
    embed: 'Embarcado (Modo Cliente)',
    remote: 'Remoto (Modo Servidor)',
  },
};

export default function ToolsPage() {
  const lang = useLang();
  const ui = useUi();
  const c = pageCopy[lang];
  const labels = groupLabels[lang];
  const [q, setQ] = useState('');

  const tools = (manifest as any).tools as Tool[];
  const groups = useMemo(() => {
    const order: Array<keyof typeof labels> = ['knowledge', 'authoring', 'graph', 'code', 'vault'];
    return order
      .map((key) => ({
        key,
        label: labels[key],
        tools: tools.filter((t) => GROUP_OF[t.name] === key),
      }))
      .filter((g) => g.tools.length);
  }, [tools, labels]);

  const filter = (t: Tool) =>
    !q || t.name.toLowerCase().includes(q.toLowerCase()) || t.description.toLowerCase().includes(q.toLowerCase());

  return (
    <div className="tools-page">
      <div className="tools-hero">
        <span className="kicker">
          <Wrench size={13} /> {c.kicker}
        </span>
        <h1 className="page-title">{c.title}</h1>
        <p className="page-lead">{c.lead}</p>

        <div className="endpoint-cards">
          <div className="endpoint">
            <span>{c.embed}</span>
            <code>http://127.0.0.1:45123/mcp</code>
          </div>
          <div className="endpoint">
            <span>{c.remote}</span>
            <code>https://your-server/mcp</code>
          </div>
        </div>

        <label className="tools-filter">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.search} />
        </label>
      </div>

      {groups.map((g) => {
        const visible = g.tools.filter(filter);
        if (!visible.length) return null;
        return (
          <section key={g.key} className="tools-group">
            <FadeContent>
              <h2 className="tools-group-title">{g.label}</h2>
            </FadeContent>
            <div className="tools-grid">
              {visible.map((t, i) => {
                const props = t.parameters?.properties ?? {};
                const required = new Set(t.parameters?.required ?? []);
                return (
                  <FadeContent key={t.name} delay={Math.min(i * 0.04, 0.3)}>
                    <article className="tool-card" id={t.name}>
                      <div className="tool-head">
                        <Terminal size={14} />
                        <h3>{t.name}</h3>
                      </div>
                      <p>{t.description}</p>
                      {Object.keys(props).length > 0 && (
                        <div className="tool-params">
                          {Object.entries(props).map(([name, p]) => (
                            <div key={name} className="param">
                              <code className={required.has(name) ? 'param-name req' : 'param-name'}>{name}</code>
                              <span className="param-type">
                                {Array.isArray(p.type) ? p.type.join(' | ') : (p.type as string)}
                              </span>
                              {p.description && <span className="param-desc">{p.description}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  </FadeContent>
                );
              })}
            </div>
          </section>
        );
      })}

      <div className="tools-foot">
        <Link to={langPath(lang, '/docs/client/mcp')} className="btn-ghost">
          {ui.docsUi.clientMode} MCP →
        </Link>
        <Link to={langPath(lang, '/docs/server')} className="btn-ghost">
          {ui.docsUi.serverMode} →
        </Link>
      </div>
    </div>
  );
}
