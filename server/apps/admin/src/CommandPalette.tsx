import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, IconName } from './icons';

export type PaletteCommand = {
  id: string;
  label: string;
  hint?: string;
  icon?: IconName;
  keywords?: string;
  run: () => void;
};

export function CommandPalette({ commands, onClose }: { commands: PaletteCommand[]; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.hint ?? ''} ${command.keywords ?? ''}`.toLowerCase().includes(needle));
  }, [commands, query]);

  const activeIndex = Math.min(index, Math.max(0, filtered.length - 1));

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    listRef.current?.querySelector('.palette-row.active')?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function execute(command: PaletteCommand | undefined) {
    if (!command) return;
    onClose();
    command.run();
  }

  return (
    <div
      className="palette-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setIndex((current) => Math.min(current + 1, filtered.length - 1));
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setIndex((current) => Math.max(current - 1, 0));
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          execute(filtered[activeIndex]);
        }
      }}
    >
      <div className="palette-panel" role="dialog" aria-label="Command palette">
        <div className="palette-input-row">
          <Icon name="command" size={15} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setIndex(0); }}
            placeholder="Type a command or search…"
            aria-label="Search commands"
          />
          <kbd>esc</kbd>
        </div>
        <div className="palette-list" role="listbox" ref={listRef}>
          {filtered.map((command, position) => (
            <button
              key={command.id}
              role="option"
              aria-selected={position === activeIndex}
              className={`palette-row ${position === activeIndex ? 'active' : ''}`}
              onMouseEnter={() => setIndex(position)}
              onClick={() => execute(command)}
            >
              {command.icon && <Icon name={command.icon} size={15} />}
              <span className="palette-row-label">{command.label}</span>
              {command.hint && <span className="palette-row-hint">{command.hint}</span>}
            </button>
          ))}
          {filtered.length === 0 && <p className="palette-empty">No commands match “{query}”.</p>}
        </div>
      </div>
    </div>
  );
}
