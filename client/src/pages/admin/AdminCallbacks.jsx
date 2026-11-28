import { useEffect, useState } from 'react';
import { PhoneCall, RefreshCw } from 'lucide-react';
import api from '../../services/api';

const formatDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

const AdminCallbacks = () => {
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError(false);

    api.get('/admin/callbacks', { params: { page }, signal })
      .then(({ data }) => {
        if (signal.aborted) return;
        setRequests(data.requests);
        setTotalPages(data.totalPages);
        if (page > data.totalPages) setPage(data.totalPages);
      })
      .catch(() => { if (!signal.aborted) setError(true); })
      .finally(() => { if (!signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [page, refreshKey]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">Customers who asked your team to call them.</p>
        <button
          type="button"
          onClick={() => { setPage(1); setRefreshKey((value) => value + 1); }}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-[#385775] hover:bg-brand-50 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xs" aria-busy={loading}>
        {loading ? (
          <p role="status" className="p-10 text-center text-sm text-gray-600">Loading callback requests…</p>
        ) : error ? (
          <p role="alert" className="p-10 text-center text-sm text-red-700">Could not load callback requests. Try refreshing.</p>
        ) : requests.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-600">No callback requests yet.</p>
        ) : (
          <table className="admin-responsive-table w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-brand-50/60 text-xs text-gray-600">
              <tr>
                <th scope="col" className="px-4 py-3">Phone</th>
                <th scope="col" className="px-4 py-3">Enquiry</th>
                <th scope="col" className="px-4 py-3">Requested (IST)</th>
                <th scope="col" className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="lg:divide-y lg:divide-gray-100">
              {requests.map(({ id, phone, subject, createdAt }) => (
                <tr key={id}>
                  <td data-label="Phone" className="px-4 py-3 font-semibold text-gray-900">+91 {phone}</td>
                  <td data-label="Enquiry" className="px-4 py-3 break-words text-gray-700">{subject}</td>
                  <td data-label="Requested" className="px-4 py-3 text-gray-600">
                    <time dateTime={createdAt}>{formatDate.format(new Date(createdAt))}</time>
                  </td>
                  <td data-label="Action" className="px-4 py-3">
                    <a
                      href={`tel:+91${phone}`}
                      aria-label={`Call +91 ${phone}`}
                      className="inline-flex w-fit min-h-10 items-center justify-center gap-2 rounded-md bg-[#385775] px-3 py-2 text-xs font-semibold text-white hover:bg-[#293d54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#385775]"
                    >
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                      Call
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && !error && (
        <nav aria-label="Callback request pages" className="flex items-center justify-end gap-3 text-xs font-semibold text-gray-600">
          <button type="button" disabled={loading || page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-md border border-gray-200 bg-white px-3 py-2 disabled:opacity-40">Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={loading || page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-md border border-gray-200 bg-white px-3 py-2 disabled:opacity-40">Next</button>
        </nav>
      )}
    </div>
  );
};

export default AdminCallbacks;
