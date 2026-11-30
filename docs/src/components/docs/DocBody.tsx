import { useEffect, useMemo, useRef } from 'react';
import { useUi } from '../../i18n';

export interface TocItem {
  id: string;
  label: string;
  depth: 2 | 3;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Strip the legacy `.idx` number chips and inline `.anchor` links — the new design supplies its own. */
function cleanHtml(html: string): string {
  return html
    .replace(/<span class="idx">[^<]*<\/span>/g, '')
    .replace(/<a class="anchor"[^>]*>[^<]*<\/a>/g, '');
}

/**
 * Renders a legacy content HTML string, then hydrates interactive affordances:
 * editor-config tabs, copy buttons on code blocks, and stable ids on h3s for the TOC.
 */
export function DocBody({ html, onToc }: { html: string; onToc?: (items: TocItem[]) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const ui = useUi();
  const cleaned = useMemo(() => cleanHtml(html), [html]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    // --- assign ids to h2/h3 for TOC + anchors ---
    const items: TocItem[] = [];
    const used = new Set<string>();
    root.querySelectorAll<HTMLElement>('section[id], h3').forEach((el) => {
      let id = el.id || slugify(el.textContent ?? 'section');
      while (used.has(id)) id = `${id}-x`;
      used.add(id);
      if (!el.id) el.id = id;
      const source = el.tagName === 'SECTION' ? (el.querySelector('h2')?.textContent ?? '') : (el.textContent ?? '');
      const label = source.replace(/#\s*$/, '').replace(/^\d+\s*/, '').trim();
      items.push({ id, label, depth: el.tagName === 'SECTION' ? 2 : 3 });
    });
    onToc?.(items);

    // --- wire tab panels (MCP editor configs) ---
    const disposers: Array<() => void> = [];
    root.querySelectorAll<HTMLElement>('.tabs').forEach((tabs) => {
      const buttons = Array.from(tabs.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
      const panels = Array.from(tabs.querySelectorAll<HTMLElement>('.tab-panel'));
      const select = (btn: HTMLButtonElement) => {
        buttons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        panels.forEach((p) => p.classList.toggle('active', p.getAttribute('aria-labelledby') === btn.id));
      };
      buttons.forEach((btn) => {
        const handler = () => select(btn);
        btn.addEventListener('click', handler);
        disposers.push(() => btn.removeEventListener('click', handler));
      });
    });

    // --- copy buttons on code blocks ---
    root.querySelectorAll<HTMLElement>('.code').forEach((block) => {
      const bar = block.querySelector('.code-bar');
      const pre = block.querySelector('pre');
      if (!bar || !pre || bar.querySelector('.copy-btn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>' +
        ui.docsUi.copy +
        '</span>';
      const onClick = async () => {
        const text = (pre.textContent ?? '').replace(/^\$ /gm, '').trim();
        try {
          await navigator.clipboard.writeText(text);
          btn.classList.add('copied');
          btn.querySelector('span')!.textContent = ui.docsUi.copied;
          setTimeout(() => {
            btn.classList.remove('copied');
            btn.querySelector('span')!.textContent = ui.docsUi.copy;
          }, 1600);
        } catch {
          /* noop */
        }
      };
      btn.addEventListener('click', onClick);
      bar.appendChild(btn);
      disposers.push(() => btn.removeEventListener('click', onClick));
    });

    return () => disposers.forEach((d) => d());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleaned]);

  return <div ref={ref} className="doc-body" dangerouslySetInnerHTML={{ __html: cleaned }} />;
}
