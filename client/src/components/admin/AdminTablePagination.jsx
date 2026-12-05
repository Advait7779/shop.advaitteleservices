import { useCallback, useState } from 'react';

const pageSizeOptions = [10, 20, 30, 50];

export function useAdminPagination() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizeOptions[0]);
  const [totalPages, setTotalPages] = useState(1);

  const changePageSize = (size) => {
    setPageSize(size);
    setPage(1);
  };

  const updateTotalPages = useCallback((count) => {
    const lastPage = Math.max(1, count || 1);
    setTotalPages(lastPage);
    setPage((current) => Math.min(current, lastPage));
  }, []);

  return { page, pageSize, totalPages, setPage, changePageSize, updateTotalPages };
}

export function AdminTablePageSize({ pageSize, onChange }) {
  return (
    <div className="flex justify-end border-b border-gray-200/80 px-3.5 py-2.5 xl:px-5">
      <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
        Rows per page
        <select value={pageSize} onChange={(event) => onChange(Number(event.target.value))}
          className="rounded-md border border-gray-200 bg-white px-2 py-1.5 text-gray-900 focus-visible:outline-2 focus-visible:outline-brand-600">
          {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
    </div>
  );
}

export function AdminTablePageNavigation({ page, totalPages, onChange, disabled, label }) {
  const buttonClass = 'rounded-md border border-gray-200 bg-white px-3 py-2 enabled:hover:bg-brand-50 disabled:opacity-40';
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-end gap-3 text-xs font-semibold text-gray-600">
      <button type="button" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)} className={buttonClass}>Previous</button>
      <span aria-live="polite">Page {page} of {totalPages}</span>
      <button type="button" disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)} className={buttonClass}>Next</button>
    </nav>
  );
}
