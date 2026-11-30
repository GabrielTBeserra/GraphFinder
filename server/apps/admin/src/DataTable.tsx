import { ReactNode, useMemo, useState } from 'react';

export type Column<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  width?: string;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  filterText?: (row: T) => string;
  pageSize?: number;
  emptyMessage?: string;
};

export function DataTable<T>({ columns, rows, rowKey, filterText, pageSize = 10, emptyMessage = 'No records.' }: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!query.trim() || !filterText) return rows;
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => filterText(row).toLowerCase().includes(needle));
  }, [rows, query, filterText]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const column = columns.find((col) => col.key === sortKey);
    if (!column?.sortValue) return filtered;
    const factor = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = column.sortValue!(a);
      const vb = column.sortValue!(b);
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor;
      return String(va).localeCompare(String(vb)) * factor;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = sorted.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  function toggleSort(key: string) {
    setPage(0);
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(null); setSortDir('asc'); }
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  return (
    <div className="data-table">
      {filterText && (
        <div className="data-table-toolbar">
          <input
            className="data-table-filter"
            placeholder={`Filter ${rows.length} rows…`}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            aria-label="Filter rows"
          />
          <span className="data-table-count">{filtered.length} / {rows.length}</span>
        </div>
      )}
      <div className="data-table-scroll">
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} style={column.width ? { width: column.width } : undefined} scope="col">
                  {column.sortValue ? (
                    <button
                      className={`data-table-sort ${sortKey === column.key ? 'on' : ''}`}
                      onClick={() => toggleSort(column.key)}
                    >
                      {column.label}
                      <i aria-hidden="true">{sortKey === column.key ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}</i>
                    </button>
                  ) : column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => <td key={column.key}>{column.render(row)}</td>)}
              </tr>
            ))}
            {visible.length === 0 && (
              <tr><td colSpan={columns.length} className="data-table-empty">{emptyMessage}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {sorted.length > pageSize && (
        <div className="data-table-pager">
          <button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>← Prev</button>
          <span>page {currentPage + 1} of {pageCount}</span>
          <button disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}
