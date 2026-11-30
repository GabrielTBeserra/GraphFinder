import type { Lang } from '../i18n';

interface Stat {
  value: number;
  suffix?: string;
  prefix?: string;
  label: string;
}
interface Feature {
  title: string;
  body: string;
  tags?: string[];
  wide?: boolean;
}
interface ModeCard {
  tag: string;
  title: string;
  body: string;
  bullets: string[];
  cta: string;
}
interface Step {
  n: string;
  t: string;
  d: string;
}
interface LandingCopy {
  eyebrow: string;
  titleA: string;
  titleB: string;
  lead: string;
  terminalTitle: string;
  terminalLines: string[];
  stats: Stat[];
  modes: { kicker: string; title: string; client: ModeCard; server: ModeCard };
  features: { kicker: string; title: string; items: Feature[] };
  pipeline: { kicker: string; title: string; steps: Step[] };
  releases: { kicker: string; title: string; empty: string };
  cta: { title: string; body: string; install: string; docs: string };
}

export const landing: Record<Lang, LandingCopy> = {
  en: {
    eyebrow: 'Local-first · Plain Markdown · Native MCP',
    titleA: 'Your knowledge,',
    titleB: 'wired as a graph.',
    lead: 'GraphFinder turns Markdown vaults and entire codebases into a semantically indexed knowledge graph — a beautiful place to think for humans, surgical ~50-token retrieval for AI agents through a native MCP server.',
    terminalTitle: 'terminal',
    terminalLines: [
      '# Index notes + code and export graph artifacts',
      '$ graphfinder sync ./my-repo --export',
      '# Register GraphFinder in every AI editor on this machine',
      '$ graphfinder config --install',
      '# Ask the graph',
      '$ graphfinder search "how is authentication handled?"',
    ],
    stats: [
      { value: 26, suffix: '', label: 'MCP tools' },
      { value: 20, suffix: '+', label: 'languages indexed' },
      { value: 50, suffix: '', prefix: '~', label: 'tokens per query' },
      { value: 0, suffix: '', label: 'cloud calls / API keys' },
    ],
    modes: {
      kicker: 'Two shapes, one engine',
      title: 'Pick your GraphFinder.',
      client: {
        tag: 'Client Mode',
        title: 'The local-first desktop app',
        body: 'A Tauri v2 desktop app + CLI. Write pure Markdown with [[wikilinks]], explore connections on an interactive 2D graph, and expose an embedded MCP server at 127.0.0.1:45123 — no cloud, no accounts.',
        bullets: ['Markdown vault + 2D graph canvas', 'Embedded ONNX embeddings + SQLite FTS5', 'Headless MCP via `graphfinder mcp`', 'Full CLI: sync, search, report, explain'],
        cta: 'Client tutorial',
      },
      server: {
        tag: 'Server Mode',
        title: 'The private team server',
        body: 'A self-hosted multi-user stack: PostgreSQL + pgvector, indexing workers, immutable generations and token-authenticated remote MCP — cloned repos, webhooks and atomic publish.',
        bullets: ['Docker Compose: api, worker, admin, Caddy', 'GitHub / GitLab / Azure DevOps providers', 'Scoped API tokens · remote MCP at /mcp', 'Generations: atomic publish + rollback'],
        cta: 'Server tutorial',
      },
    },
    features: {
      kicker: 'Features',
      title: 'One engine for notes, code and agents.',
      items: [
        {
          title: 'Hybrid semantic search',
          body: 'Dense 384-dim FastEmbed vectors fused with SQLite FTS5 BM25 through Reciprocal Rank Fusion (k = 60). Notes are chunked by ##/### headings — every answer is an atomic, deep-linkable [[Note#Section]].',
          tags: ['FastEmbed ONNX', 'SQLite FTS5', 'RRF k=60'],
          wide: true,
        },
        { title: '100% self-hosted', body: 'No API keys, no telemetry. Runs on your laptop or inside your own infrastructure.' },
        { title: 'Interactive graph', body: 'Force-directed canvas with 1/2-hop highlighting, tag clusters and language-coded code rings.' },
        {
          title: 'Codebase intelligence',
          body: 'AST-lite scanning of entire repositories: symbols, local import graph and external packages — .gitignore aware, incremental by SHA-256.',
          tags: ['TypeScript', 'Rust', 'Python', 'Go', 'JS', 'C/C++', 'Java', 'Kotlin', 'C#'],
          wide: true,
        },
        { title: 'Agent-native MCP', body: 'Embedded or remote MCP server. Scoped tokens, deep links, ~50-token hits.' },
        { title: 'Graph analytics', body: 'LPA communities, God Nodes, cross-module surprises and cycles — exportable reports.' },
      ],
    },
    pipeline: {
      kicker: 'Agent protocol',
      title: 'How agents work the graph.',
      steps: [
        { n: '01', t: 'search_semantic / search_code', d: 'Hybrid query returns ranked chunks — never whole files.' },
        { n: '02', t: 'get_compressed_context / get_file_context', d: 'Structural map with per-section token costs, under 80 tokens.' },
        { n: '03', t: 'read_section / read_code_chunk', d: 'Fetch only the exact section or symbol needed.' },
        { n: '04', t: 'find_path / explain_node', d: 'Architectural impact: who imports what, and why it matters.' },
      ],
    },
    releases: { kicker: 'Shipping fast', title: 'Latest releases', empty: 'Release data is generated at build time.' },
    cta: {
      title: 'Wire your knowledge.',
      body: 'Install the desktop app for a local-first vault, or deploy the server for your whole team.',
      install: '$ graphfinder sync . && graphfinder config --install',
      docs: 'Start with the tutorial',
    },
  },
  pt: {
    eyebrow: 'Local-first · Markdown puro · MCP nativo',
    titleA: 'Seu conhecimento,',
    titleB: 'ligado em grafo.',
    lead: 'O GraphFinder transforma vaults Markdown e bases de código inteiras em um grafo de conhecimento indexado semanticamente — um lugar bonito para humanos pensarem e recuperação cirúrgica de ~50 tokens para agentes de IA via servidor MCP nativo.',
    terminalTitle: 'terminal',
    terminalLines: [
      '# Indexa notas + código e exporta artefatos do grafo',
      '$ graphfinder sync ./meu-repo --export',
      '# Registra o GraphFinder em todos os editores de IA da máquina',
      '$ graphfinder config --install',
      '# Pergunte ao grafo',
      '$ graphfinder search "como a autenticação funciona?"',
    ],
    stats: [
      { value: 26, suffix: '', label: 'ferramentas MCP' },
      { value: 20, suffix: '+', label: 'linguagens indexadas' },
      { value: 50, suffix: '', prefix: '~', label: 'tokens por consulta' },
      { value: 0, suffix: '', label: 'chamadas de nuvem / API keys' },
    ],
    modes: {
      kicker: 'Duas formas, um motor',
      title: 'Escolha seu GraphFinder.',
      client: {
        tag: 'Modo Cliente',
        title: 'O app desktop local-first',
        body: 'Um app desktop Tauri v2 + CLI. Escreva Markdown puro com [[wikilinks]], explore conexões em um grafo 2D interativo e exponha um servidor MCP embarcado em 127.0.0.1:45123 — sem nuvem, sem contas.',
        bullets: ['Vault Markdown + canvas de grafo 2D', 'Embeddings ONNX embarcados + SQLite FTS5', 'MCP headless via `graphfinder mcp`', 'CLI completo: sync, search, report, explain'],
        cta: 'Tutorial do cliente',
      },
      server: {
        tag: 'Modo Servidor',
        title: 'O servidor privado da equipe',
        body: 'Uma stack self-hosted multiusuário: PostgreSQL + pgvector, workers de indexação, gerações imutáveis e MCP remoto autenticado por token — clones, webhooks e publicação atômica.',
        bullets: ['Docker Compose: api, worker, admin, Caddy', 'Providers GitHub / GitLab / Azure DevOps', 'Tokens com scopes · MCP remoto em /mcp', 'Gerações: publicação atômica + rollback'],
        cta: 'Tutorial do servidor',
      },
    },
    features: {
      kicker: 'Recursos',
      title: 'Um motor para notas, código e agentes.',
      items: [
        {
          title: 'Busca semântica híbrida',
          body: 'Vetores FastEmbed de 384 dimensões fundidos com BM25 do SQLite FTS5 via Reciprocal Rank Fusion (k = 60). Notas são divididas por headings ##/### — cada resposta é uma seção atômica e linkável [[Nota#Seção]].',
          tags: ['FastEmbed ONNX', 'SQLite FTS5', 'RRF k=60'],
          wide: true,
        },
        { title: '100% self-hosted', body: 'Sem API keys, sem telemetria. Roda no seu laptop ou dentro da sua própria infraestrutura.' },
        { title: 'Grafo interativo', body: 'Canvas force-directed com destaque de 1/2 hops, clusters por tag e anéis de código por linguagem.' },
        {
          title: 'Inteligência de código',
          body: 'Escaneamento AST-lite de repositórios inteiros: símbolos, grafo de imports locais e pacotes externos — respeitando .gitignore, incremental por SHA-256.',
          tags: ['TypeScript', 'Rust', 'Python', 'Go', 'JS', 'C/C++', 'Java', 'Kotlin', 'C#'],
          wide: true,
        },
        { title: 'MCP nativo para agentes', body: 'Servidor MCP embarcado ou remoto. Tokens com scopes, deep links, hits de ~50 tokens.' },
        { title: 'Análise de grafo', body: 'Comunidades LPA, God Nodes, surpresas entre módulos e ciclos — relatórios exportáveis.' },
      ],
    },
    pipeline: {
      kicker: 'Protocolo do agente',
      title: 'Como agentes trabalham o grafo.',
      steps: [
        { n: '01', t: 'search_semantic / search_code', d: 'Consulta híbrida retorna chunks ranqueados — nunca arquivos inteiros.' },
        { n: '02', t: 'get_compressed_context / get_file_context', d: 'Mapa estrutural com custo de tokens por seção, abaixo de 80 tokens.' },
        { n: '03', t: 'read_section / read_code_chunk', d: 'Busca apenas a seção ou símbolo exato necessário.' },
        { n: '04', t: 'find_path / explain_node', d: 'Impacto arquitetural: quem importa o quê, e por que importa.' },
      ],
    },
    releases: { kicker: 'Lançamentos', title: 'Últimos releases', empty: 'Dados de release são gerados em tempo de build.' },
    cta: {
      title: 'Conecte seu conhecimento.',
      body: 'Instale o app desktop para um vault local-first, ou suba o servidor para toda a equipe.',
      install: '$ graphfinder sync . && graphfinder config --install',
      docs: 'Comece pelo tutorial',
    },
  },
};

export function landingCopy(lang: Lang) {
  return landing[lang];
}
