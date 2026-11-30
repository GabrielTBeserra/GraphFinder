import { createContext, useContext, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

export type Lang = 'en' | 'pt';

const LangContext = createContext<Lang>('en');

export function useLang(): Lang {
  return useContext(LangContext);
}

export function LangProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const lang: Lang = pathname === '/pt' || pathname.startsWith('/pt/') ? 'pt' : 'en';
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** Build a localized path: en → `/docs/...`, pt → `/pt/docs/...` */
export function langPath(lang: Lang, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return lang === 'pt' ? `/pt${clean}` : clean;
}

/** Strip the /pt prefix from a pathname. */
export function unprefix(pathname: string): string {
  return pathname === '/pt' ? '/' : pathname.replace(/^\/pt(?=\/)/, '');
}

const ui = {
  en: {
    nav: { docs: 'Docs', client: 'Client', server: 'Server', tools: 'Tools', changelog: 'Releases' },
    cta: { docs: 'Read the docs', install: 'Install GraphFinder', github: 'GitHub' },
    docsUi: {
      onThisPage: 'On this page',
      prev: 'Previous',
      next: 'Next',
      clientMode: 'Client Mode',
      serverMode: 'Server Mode',
      gettingStarted: 'Getting started',
      desktopApp: 'Desktop app',
      codeAndGraph: 'Code & graph',
      cliAndMcp: 'CLI & MCP',
      reference: 'Reference',
      backToLanding: 'Back to home',
      copy: 'Copy',
      copied: 'Copied',
      switchLang: 'PT',
    },
    footer: {
      tagline: 'Neural knowledge graph & local semantic vault.',
      docs: 'Documentation',
      resources: 'Resources',
      product: 'Product',
      rights: 'GraphFinder — local-first knowledge graph.',
    },
    notFound: {
      title: '404 — node not found',
      body: 'This page is not connected to the graph. Try the docs or the tools reference.',
      back: 'Back to home',
    },
  },
  pt: {
    nav: { docs: 'Docs', client: 'Cliente', server: 'Servidor', tools: 'Ferramentas', changelog: 'Releases' },
    cta: { docs: 'Ler a documentação', install: 'Instalar GraphFinder', github: 'GitHub' },
    docsUi: {
      onThisPage: 'Nesta página',
      prev: 'Anterior',
      next: 'Próxima',
      clientMode: 'Modo Cliente',
      serverMode: 'Modo Servidor',
      gettingStarted: 'Primeiros passos',
      desktopApp: 'Aplicativo desktop',
      codeAndGraph: 'Código & grafo',
      cliAndMcp: 'CLI & MCP',
      reference: 'Referência',
      backToLanding: 'Voltar ao início',
      copy: 'Copiar',
      copied: 'Copiado',
      switchLang: 'EN',
    },
    footer: {
      tagline: 'Grafo neural de conhecimento & vault semântico local.',
      docs: 'Documentação',
      resources: 'Recursos',
      product: 'Produto',
      rights: 'GraphFinder — grafo de conhecimento local-first.',
    },
    notFound: {
      title: '404 — nó não encontrado',
      body: 'Esta página não está conectada ao grafo. Tente a documentação ou a referência de ferramentas.',
      back: 'Voltar ao início',
    },
  },
} as const;

export function useUi() {
  return ui[useLang()];
}

export { ui };
