import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilterX,
  History as HistoryIcon,
  ImageOff,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { HistoryDetailModal } from '../components/HistoryDetailModal';
import { Navbar } from '../components/Navbar';
import { HistoryTableSkeleton } from '../components/Skeleton';
import { HISTORY_PAGE_SIZE, STORAGE_KEYS } from '../config/constants';
import { useAuth } from '../hooks/useAuth';
import { useDeviceStatus } from '../hooks/useDeviceStatus';
import { useHeartbeat } from '../hooks/useHeartbeat';
import { useToast } from '../hooks/useToast';
import { apiService } from '../services/api';
import { formatDateTime } from '../utils/formatDate';
import { ensureHttpsUrl } from '../utils/url';

function Thumbnail({ src, alt }) {
  const safeSrc = ensureHttpsUrl(src);
  const [failedUrl, setFailedUrl] = useState(null);
  const failed = !safeSrc || failedUrl === safeSrc;

  if (failed) {
    return (
      <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg border border-[#2A3550] bg-[#0A0F1C] text-[#CBD5E1]">
        <ImageOff className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      onError={() => setFailedUrl(safeSrc)}
      className="h-14 w-24 shrink-0 rounded-lg border border-[#2A3550] object-cover bg-[#05080F]"
    />
  );
}

export function History() {
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const [isMuted, setIsMuted] = useState(
    () => localStorage.getItem(STORAGE_KEYS.MUTED) === 'true'
  );

  useHeartbeat(isAuthenticated);
  const { backendStatus, backendLatency } = useDeviceStatus(isAuthenticated);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modals & Selection
  const [detailRecord, setDetailRecord] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null); // single record OR 'bulk'
  const [deleting, setDeleting] = useState(false);

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEYS.MUTED, String(next));
      return next;
    });
  };

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiService.getEmergencies({
        search: search.trim() || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        sort: sortOrder,
        page,
        limit: HISTORY_PAGE_SIZE,
      });

      if (Array.isArray(res)) {
        const start = (page - 1) * HISTORY_PAGE_SIZE;
        const paged = res.slice(start, start + HISTORY_PAGE_SIZE);
        setRecords(paged);
        setTotalItems(res.length);
        setTotalPages(Math.max(1, Math.ceil(res.length / HISTORY_PAGE_SIZE)));
      } else {
        const items = res?.items || [];
        const total = Number.isFinite(Number(res?.total))
          ? Number(res.total)
          : items.length;
        const limit = Number(res?.limit) > 0 ? Number(res.limit) : HISTORY_PAGE_SIZE;
        setRecords(items);
        setTotalItems(total);
        setTotalPages(Math.max(1, Math.ceil(total / limit)));
      }
      setSelectedIds([]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to load emergency history.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, fromDate, toDate, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory();
    }, 80);
    return () => clearTimeout(timer);
  }, [fetchHistory]);

  const handleResetFilters = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
    setSortOrder('newest');
    setPage(1);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === records.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(records.map((r) => r.id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget === 'bulk') {
        await Promise.all(selectedIds.map((id) => apiService.deleteEmergency(id)));
        addToast({
          variant: 'success',
          title: 'Records Permanently Deleted',
          message: `Removed ${selectedIds.length} historical record(s). Historical stats totals remain preserved.`,
        });
        setSelectedIds([]);
      } else {
        await apiService.deleteEmergency(deleteTarget.id);
        if (detailRecord?.id === deleteTarget.id) {
          setDetailRecord(null);
        }
        addToast({
          variant: 'success',
          title: 'Record Permanently Deleted',
          message: `Removed ${deleteTarget.poleId} (${deleteTarget.id}) from history.`,
        });
      }
      setDeleteTarget(null);
      await fetchHistory();
    } catch (err) {
      addToast({
        variant: 'error',
        title: 'Delete Failed',
        message:
          err?.response?.data?.message ||
          'Could not delete the selected record(s).',
      });
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(search || fromDate || toDate || sortOrder !== 'newest');

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        backendStatus={backendStatus}
        backendLatency={backendLatency}
        isMuted={isMuted}
        onToggleMute={toggleMute}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl sm:text-[32px] font-bold text-white leading-tight">
              Emergency History Archive
            </h1>
            <p className="mt-1 text-sm font-medium text-[#CBD5E1]">
              Inspect logged smart pole incidents. Deleting archive entries does not
              reduce station historical totals.
            </p>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setDeleteTarget('bulk')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_18px_rgba(239,68,68,0.3)] transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Delete Selected ({selectedIds.length})
            </button>
          )}
        </div>

        {/* Search & Filter Toolbar */}
        <section
          aria-label="Filter emergency history"
          className="cmd-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end"
        >
          <div className="lg:col-span-4">
            <label
              htmlFor="history-search"
              className="block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1] mb-1.5"
            >
              Search Pole ID or Location
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#CBD5E1]"
                aria-hidden="true"
              />
              <input
                id="history-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. Pole-01 or Gali Gopuram"
                className="w-full rounded-lg border border-[#2A3550] bg-[#0A0F1C] pl-9 pr-3 py-2.5 text-sm font-medium text-white placeholder-[#CBD5E1]/50 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="history-from"
              className="block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1] mb-1.5"
            >
              From Date
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#CBD5E1]"
                aria-hidden="true"
              />
              <input
                id="history-from"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-[#2A3550] bg-[#0A0F1C] pl-9 pr-3 py-2.5 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="history-to"
              className="block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1] mb-1.5"
            >
              To Date
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#CBD5E1]"
                aria-hidden="true"
              />
              <input
                id="history-to"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-[#2A3550] bg-[#0A0F1C] pl-9 pr-3 py-2.5 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
            </div>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
                setPage(1);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#2A3550] bg-[#1A2235] px-3 py-2.5 text-xs font-semibold text-white hover:border-[#3B82F6] transition-colors cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#93C5FD]" />
              {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Clear all filters"
                aria-label="Clear all filters"
                className="rounded-lg border border-[#2A3550] bg-[#1A2235] p-2.5 text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
              >
                <FilterX className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        {/* Results Area */}
        {loading ? (
          <HistoryTableSkeleton />
        ) : error ? (
          <div
            role="alert"
            className="cmd-card p-8 text-center space-y-4 border-[#EF4444]/60"
          >
            <p className="font-heading text-xl font-bold text-[#FCA5A5]">{error}</p>
            <button
              type="button"
              onClick={fetchHistory}
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2563EB] cursor-pointer"
            >
              Retry Loading History
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="cmd-card p-12 text-center flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#2A3550] bg-[#1A2235] text-[#CBD5E1]">
              <HistoryIcon className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-heading text-2xl font-bold text-white">
              No Emergency Records Found
            </h2>
            <p className="mt-1.5 max-w-md text-sm font-medium text-[#CBD5E1]">
              {hasFilters
                ? 'Try clearing your search query or adjusting the date range.'
                : 'No emergency logs are currently stored for this station.'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-5 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/15 px-4 py-2 text-xs font-semibold text-[#93C5FD] hover:text-white cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block cmd-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2A3550] bg-[#0A0F1C]/80 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                      <th className="p-4 w-10">
                        <input
                          type="checkbox"
                          aria-label="Select all records on this page"
                          checked={
                            records.length > 0 &&
                            selectedIds.length === records.length
                          }
                          onChange={toggleSelectAll}
                          className="h-4 w-4 rounded border-[#2A3550] bg-[#111827] accent-[#3B82F6]"
                        />
                      </th>
                      <th className="p-4">Capture</th>
                      <th className="p-4">Pole</th>
                      <th className="p-4">Location</th>
                      <th className="p-4">Date &amp; Time</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A3550]/70 text-sm">
                    {records.map((item) => {
                      const isChecked = selectedIds.includes(item.id);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setDetailRecord(item)}
                          className="hover:bg-[#1A2235]/75 transition-colors cursor-pointer"
                        >
                          <td
                            className="p-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Select record ${item.id}`}
                              checked={isChecked}
                              onChange={() => toggleSelectOne(item.id)}
                              className="h-4 w-4 rounded border-[#2A3550] bg-[#111827] accent-[#3B82F6]"
                            />
                          </td>
                          <td className="p-4">
                            <Thumbnail
                              src={item.imageUrl}
                              alt={`Capture from ${item.poleId}`}
                            />
                          </td>
                          <td className="p-4">
                            <p className="font-heading text-base font-bold text-white">
                              {item.poleId}
                            </p>
                            <p className="text-xs font-medium text-[#CBD5E1]">
                              {item.poleName}
                            </p>
                          </td>
                          <td className="p-4 max-w-xs">
                            <p className="truncate font-medium text-white">
                              {item.location?.address || 'N/A'}
                            </p>
                            <p className="text-xs font-medium text-[#CBD5E1] tabular-nums">
                              {item.location?.lat !== undefined && item.location?.lng !== undefined
                                ? `${Number(item.location.lat).toFixed(4)}, ${Number(item.location.lng).toFixed(4)}`
                                : 'Coordinates unavailable'}
                            </p>
                          </td>
                          <td className="p-4 whitespace-nowrap font-medium text-[#CBD5E1]">
                            {formatDateTime(item.createdAt)}
                          </td>
                          <td className="p-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider border ${
                                item.status === 'active'
                                  ? 'bg-[#EF4444]/20 border-[#EF4444]/60 text-[#FCA5A5]'
                                  : 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td
                            className="p-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setDetailRecord(item)}
                                aria-label={`Inspect ${item.id}`}
                                className="rounded-lg border border-[#2A3550] bg-[#1A2235] p-2 text-[#CBD5E1] hover:border-[#3B82F6] hover:text-white transition-colors cursor-pointer"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                aria-label={`Delete ${item.id}`}
                                className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-2 text-[#FCA5A5] hover:bg-[#EF4444]/25 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card Grid (<768px) */}
            <div className="md:hidden grid grid-cols-1 gap-4">
              {records.map((item) => {
                const isChecked = selectedIds.includes(item.id);
                return (
                  <article
                    key={item.id}
                    onClick={() => setDetailRecord(item)}
                    className="cmd-card p-4 space-y-3 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          aria-label={`Select record ${item.id}`}
                          checked={isChecked}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => toggleSelectOne(item.id)}
                          className="h-4 w-4 shrink-0 rounded border-[#2A3550] accent-[#3B82F6]"
                        />
                        <Thumbnail
                          src={item.imageUrl}
                          alt={`Capture from ${item.poleId}`}
                        />
                        <div className="min-w-0">
                          <p className="font-heading text-base font-bold text-white truncate">
                            {item.poleId}
                          </p>
                          <p className="text-xs font-medium text-[#CBD5E1] truncate">
                            {item.poleName}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase border ${
                          item.status === 'active'
                            ? 'bg-[#EF4444]/20 border-[#EF4444]/60 text-[#FCA5A5]'
                            : 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-[#CBD5E1]">
                      {item.location?.address || 'N/A'}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2A3550]">
                      <span className="text-xs font-medium text-[#CBD5E1]">
                        {formatDateTime(item.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(item);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1 text-xs font-semibold text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="cmd-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs font-medium text-[#CBD5E1]">
                Showing page <span className="text-white font-semibold">{page}</span>{' '}
                of <span className="text-white font-semibold">{totalPages}</span> ({totalItems}{' '}
                total records)
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2A3550] bg-[#1A2235] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#3B82F6] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2A3550] bg-[#1A2235] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#3B82F6] disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Detail Modal */}
      <HistoryDetailModal
        emergency={detailRecord}
        onClose={() => setDetailRecord(null)}
        onDeleteRequest={(rec) => setDeleteTarget(rec)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={
          deleteTarget === 'bulk'
            ? `Delete ${selectedIds.length} Records Permanently`
            : 'Delete Emergency Record'
        }
        message={
          deleteTarget === 'bulk'
            ? `This action is permanent. ${selectedIds.length} selected emergency record(s) will be erased from the archive without altering historical station counters.`
            : deleteTarget
            ? `This action is permanent. Record ${deleteTarget.id} (${deleteTarget.poleId}) will be permanently removed from the history archive.`
            : ''
        }
        confirmLabel="Permanently Delete"
        cancelLabel="Cancel"
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
