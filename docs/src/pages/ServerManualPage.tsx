import { useEffect, useRef, useState } from 'react';
import { DocsLayout } from '../components/docs/DocsLayout';
import type { TocItem } from '../components/docs/DocBody';
import ServerManual from '../content/ServerManual';
import { useLang } from '../i18n';

export default function ServerManualPage() {
  const lang = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const [toc, setToc] = useState<TocItem[]>([]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items: TocItem[] = [];
    const used = new Set<string>();
    root.querySelectorAll<HTMLElement>('.doc-section, .doc-section h3').forEach((el) => {
      let id = el.id;
      const source = el.tagName === 'SECTION' ? (el.querySelector('h2')?.textContent ?? '') : (el.textContent ?? '');
      if (!id) {
        id = source
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        while (used.has(id)) id += '-x';
        el.id = id;
      }
      used.add(id);
      const label = source.replace(/#\s*$/, '').replace(/^\d+\s*/, '').trim();
      items.push({ id, label, depth: el.tagName === 'SECTION' ? 2 : 3 });
    });
    setToc(items);
  }, [lang]);

  return (
    <DocsLayout toc={toc}>
      <div ref={ref} className="doc-body" key={lang}>
        <ServerManual language={lang} />
      </div>
    </DocsLayout>
  );
}
