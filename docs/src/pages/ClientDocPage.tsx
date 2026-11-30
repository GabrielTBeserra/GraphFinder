import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { DocsLayout } from '../components/docs/DocsLayout';
import { DocBody, type TocItem } from '../components/docs/DocBody';
import { useLang } from '../i18n';
import { pageFor } from '../content/clientDocs';

export default function ClientDocPage() {
  const { slug } = useParams();
  const lang = useLang();
  const [toc, setToc] = useState<TocItem[]>([]);
  const html = slug ? pageFor(slug, lang) : undefined;

  if (!slug) return <Navigate to={lang === 'pt' ? '/pt/docs/client/overview' : '/docs/client/overview'} replace />;
  if (!html) return <Navigate to={lang === 'pt' ? '/pt/docs/client/overview' : '/docs/client/overview'} replace />;

  return (
    <DocsLayout toc={toc}>
      <DocBody key={`${lang}-${slug}`} html={html} onToc={setToc} />
    </DocsLayout>
  );
}
