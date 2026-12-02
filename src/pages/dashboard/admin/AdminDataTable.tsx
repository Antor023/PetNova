import React, { useMemo, useState } from 'react';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState, Skeleton } from '../../../components/ui/CommonUI';

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

interface AdminDataTableProps<T extends { id: string }> {
  title: string;
  subtitle?: string;
  data: T[];
  columns: ColumnDef<T>[];
  loading?: boolean;
  searchPlaceholder?: string;
  searchText?: (row: T) => string;
  filterSlot?: React.ReactNode;
  headerAction?: React.ReactNode;
  pageSize?: number;
}

export function AdminDataTable<T extends { id: string }>({
  title,
  subtitle,
  data,
  columns,
  loading = false,
  searchPlaceholder = 'Search records...',
  searchText,
  filterSlot,
  headerAction,
  pageSize = 8,
}: AdminDataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const processed = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = data;
    if (q && searchText) {
      list = list.filter((row) => searchText(row).toLowerCase().includes(q));
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        const getVal = col.sortValue;
        list = [...list].sort((a, b) => {
          const av = getVal(a);
          const bv = getVal(b);
          if (av < bv) return sortAsc ? -1 : 1;
          if (av > bv) return sortAsc ? 1 : -1;
          return 0;
        });
      }
    }
    return list;
  }, [data, query, searchText, sortKey, sortAsc, columns]);

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = processed.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#263B46]">{title}</h2>
          {subtitle && <p className="text-sm text-[#5B6B74]">{subtitle}</p>}
        </div>
        {headerAction}
      </div>

      <div className="rounded-2xl border border-[#DCEBE8] bg-white overflow-hidden">
        <div className="p-4 border-b border-[#DCEBE8] bg-[#F7FBFA] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#5B6B74] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCEBE8] bg-white text-sm text-[#263B46] min-h-[40px]"
            />
          </div>
          {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : pageItems.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No matching records" description="Try adjusting your search or filter criteria." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7FBFA] border-b border-[#DCEBE8] text-xs font-semibold text-[#5B6B74]">
                <tr>
                  {columns.map((c) => (
                    <th key={c.key} className="px-4 py-3 whitespace-nowrap">
                      {c.sortValue ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(c.key)}
                          className="inline-flex items-center gap-1 hover:text-[#087F78] cursor-pointer"
                        >
                          {c.header}
                          <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        c.header
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEBE8]">
                {pageItems.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F7FBFA]/70">
                    {columns.map((c) => (
                      <td key={c.key} className="px-4 py-3 align-middle">
                        {c.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 py-3 border-t border-[#DCEBE8] bg-[#F7FBFA] flex items-center justify-between text-xs text-[#5B6B74]">
          <span className="tabular-nums">
            Showing {processed.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, processed.length)} of {processed.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1.5 rounded-lg border border-[#DCEBE8] bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-semibold text-[#263B46] tabular-nums">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1.5 rounded-lg border border-[#DCEBE8] bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
