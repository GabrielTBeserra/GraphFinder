import type { Lang } from '../i18n';

import enOverview from './client/en/overview';
import enInstall from './client/en/install';
import enQuickstart from './client/en/quickstart';
import enDesktop from './client/en/desktop';
import enProjects from './client/en/projects';
import enNotes from './client/en/notes';
import enSearch from './client/en/search';
import enCode from './client/en/code';
import enAnalytics from './client/en/analytics';
import enCli from './client/en/cli';
import enMcp from './client/en/mcp';
import enTools from './client/en/tools';
import enAgents from './client/en/agents';
import enConfig from './client/en/config';
import enSecurity from './client/en/security';
import enArchitecture from './client/en/architecture';
import enDevelopment from './client/en/development';
import enFaq from './client/en/faq';

import ptOverview from './client/pt/overview';
import ptInstall from './client/pt/install';
import ptQuickstart from './client/pt/quickstart';
import ptDesktop from './client/pt/desktop';
import ptProjects from './client/pt/projects';
import ptNotes from './client/pt/notes';
import ptSearch from './client/pt/search';
import ptCode from './client/pt/code';
import ptAnalytics from './client/pt/analytics';
import ptCli from './client/pt/cli';
import ptMcp from './client/pt/mcp';
import ptTools from './client/pt/tools';
import ptAgents from './client/pt/agents';
import ptConfig from './client/pt/config';
import ptSecurity from './client/pt/security';
import ptArchitecture from './client/pt/architecture';
import ptDevelopment from './client/pt/development';
import ptFaq from './client/pt/faq';

export interface ClientDocPage {
  slug: string;
  group: 'start' | 'app' | 'graph' | 'mcp' | 'ref';
  en: string;
  pt: string;
}

const pages: ClientDocPage[] = [
  { slug: 'overview', group: 'start', en: enOverview, pt: ptOverview },
  { slug: 'install', group: 'start', en: enInstall, pt: ptInstall },
  { slug: 'quickstart', group: 'start', en: enQuickstart, pt: ptQuickstart },
  { slug: 'desktop', group: 'app', en: enDesktop, pt: ptDesktop },
  { slug: 'projects', group: 'app', en: enProjects, pt: ptProjects },
  { slug: 'notes', group: 'app', en: enNotes, pt: ptNotes },
  { slug: 'search', group: 'app', en: enSearch, pt: ptSearch },
  { slug: 'code', group: 'graph', en: enCode, pt: ptCode },
  { slug: 'analytics', group: 'graph', en: enAnalytics, pt: ptAnalytics },
  { slug: 'architecture', group: 'graph', en: enArchitecture, pt: ptArchitecture },
  { slug: 'cli', group: 'mcp', en: enCli, pt: ptCli },
  { slug: 'mcp', group: 'mcp', en: enMcp, pt: ptMcp },
  { slug: 'tools', group: 'mcp', en: enTools, pt: ptTools },
  { slug: 'agents', group: 'mcp', en: enAgents, pt: ptAgents },
  { slug: 'config', group: 'ref', en: enConfig, pt: ptConfig },
  { slug: 'security', group: 'ref', en: enSecurity, pt: ptSecurity },
  { slug: 'development', group: 'ref', en: enDevelopment, pt: ptDevelopment },
  { slug: 'faq', group: 'ref', en: enFaq, pt: ptFaq },
];

export const clientDocs = pages;

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

/** Extract the <h2> title text from a legacy section HTML string. */
export function pageTitle(html: string): string {
  const m = html.match(/<h2>(?:<span class="idx">[^<]*<\/span>)?([^<]+)/);
  return decodeEntities((m?.[1] ?? '').trim());
}

export function pageFor(slug: string, lang: Lang): string | undefined {
  const p = pages.find((p) => p.slug === slug);
  return p ? p[lang] : undefined;
}

export function titleFor(slug: string, lang: Lang): string {
  const html = pageFor(slug, lang);
  return html ? pageTitle(html) : slug;
}
