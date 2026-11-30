import { useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, Info, Lightbulb, TriangleAlert } from 'lucide-react';

export function DocSection({
  id,
  index,
  title,
  children,
}: {
  id: string;
  index: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="doc-section">
      <h2 className="group">
        <span className="idx">{index}</span>
        {title}
        <a className="anchor" href={`#${id}`} aria-label={`Link to ${title}`}>
          #
        </a>
      </h2>
      {children}
    </section>
  );
}

export function Callout({ type, children }: { type: 'info' | 'tip' | 'warn'; children: ReactNode }) {
  const Icon = type === 'tip' ? Lightbulb : type === 'warn' ? TriangleAlert : Info;
  return (
    <div className={`callout ${type}`}>
      <Icon aria-hidden="true" size={16} />
      <p>{children}</p>
    </div>
  );
}

function tokeniseJsonLine(line: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /("[^"]*")(\s*:)?|\b(true|false|null|\d+(?:\.\d+)?)\b/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(line))) {
    if (match.index > last) parts.push(line.slice(last, match.index));
    if (match[1])
      parts.push(
        <span className="k" key={`${keyPrefix}-${index++}`}>
          {match[1]}
        </span>,
        match[2] ?? ''
      );
    else if (match[3])
      parts.push(
        ': ',
        <span className="s" key={`${keyPrefix}-${index++}`}>
          {match[3]}
        </span>
      );
    else if (match[4])
      parts.push(
        <span className="n" key={`${keyPrefix}-${index++}`}>
          {match[4]}
        </span>
      );
    last = pattern.lastIndex;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts;
}

export function HighlightedCode({ code, language }: { code: string; language?: string }) {
  const lines = useMemo(() => code.replace(/\n$/, '').split('\n'), [code]);
  return (
    <>
      {lines.map((line, lineIndex) => {
        let content: ReactNode = line;
        if ((language === 'bash' || language === 'powershell') && /^\s*#/.test(line)) {
          content = <span className="c">{line}</span>;
        } else if (language === 'bash' || language === 'powershell') {
          const match = line.match(/^(\s*)(\$ )?(\S+)(.*)$/);
          if (match) {
            content = (
              <>
                {match[1]}
                {match[2] ? <span className="p">$ </span> : null}
                <span className="k">{match[3]}</span>
                {match[4]}
              </>
            );
          }
        } else if (language === 'json') {
          content = tokeniseJsonLine(line, `l${lineIndex}`);
        } else if (language === 'markdown' || language === 'md') {
          if (/^#{1,6}\s/.test(line)) content = <span className="k">{line}</span>;
          else {
            const chunks = line.split(/(\[\[[^\]]+\]\]|(?<!\S)#[a-z][\w-]*)/g);
            content = chunks.map((chunk, chunkIndex) => {
              if (/^\[\[/.test(chunk))
                return (
                  <span className="o" key={chunkIndex}>
                    {chunk}
                  </span>
                );
              if (/^#[a-z]/.test(chunk))
                return (
                  <span className="n" key={chunkIndex}>
                    {chunk}
                  </span>
                );
              return <span key={chunkIndex}>{chunk}</span>;
            });
          }
        }
        return (
          <span key={lineIndex}>
            {content}
            {lineIndex < lines.length - 1 ? '\n' : ''}
          </span>
        );
      })}
    </>
  );
}

export function CodeBlock({
  title,
  language,
  code,
  copyLabel = 'Copy',
  copiedLabel = 'Copied',
}: {
  title: string;
  language?: string;
  code: string;
  copyLabel?: string;
  copiedLabel?: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const source = code.replace(/^\$ /gm, '').trim();
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="code">
      <div className="code-bar">
        <span className="code-lang">{title}</span>
        <button type="button" className="copy-btn" onClick={copy} aria-label={copyLabel}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>
      <pre data-lang={language ?? 'text'}>
        <HighlightedCode code={code} language={language} />
      </pre>
    </div>
  );
}

export function DataTable({ headers, rows }: { headers: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
