import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { xrayAPI } from '../../utils/api';
import { LoadingSpinner, StatusBadge, SeverityBadge, EmptyState } from '../../components/UI/index';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState({ status: '', bodyPart: '' });

  const fetch = async () => {
    setLoading(true);
    try {
      const { data } = await xrayAPI.getReports({ page, limit: 10, ...filter });
      setReports(data.data);
      setPagination(data.pagination);
    } catch { toast.error('Failed to load reports.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [page, filter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this report?')) return;
    try {
      await xrayAPI.deleteReport(id);
      toast.success('Report deleted.');
      fetch();
    } catch { toast.error('Delete failed.'); }
  };

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">My Reports</h1>
          <p className="text-slate-500 text-sm mt-1">{pagination.totalRecords || 0} total analyses</p>
        </div>
        <Link to="/upload" className="btn-primary text-sm">+ New Analysis</Link>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <select className="input w-36 text-sm py-2" value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="processing">Processing</option>
          <option value="failed">Failed</option>
        </select>
        <select className="input w-36 text-sm py-2 capitalize" value={filter.bodyPart} onChange={e => setFilter({ ...filter, bodyPart: e.target.value })}>
          <option value="">All Parts</option>
          {['chest', 'hand', 'knee', 'spine', 'skull', 'shoulder'].map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
        </select>
      </div>

      {/* Report Cards */}
      {loading ? <LoadingSpinner size="lg" className="py-20" /> :
        reports.length === 0 ? (
          <EmptyState emoji="🫁" title="No reports yet" desc="Upload an X-ray to get your first AI analysis." action={<Link to="/upload" className="btn-primary inline-flex">Upload X-ray →</Link>} />
        ) : (
          <div className="space-y-3">
            {reports.map(r => (
              <div key={r._id} className="card-hover p-5 flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-2xl flex-shrink-0">🫁</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="font-semibold text-white capitalize">{r.bodyPart} X-ray</p>
                      <span className="font-mono text-xs text-teal-500 bg-teal-500/10 px-2 py-0.5 rounded">{r.reportId}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={r.status} />
                      {r.prediction?.severity && <SeverityBadge severity={r.prediction.severity} />}
                      {r.prediction?.disease && <span className="text-xs text-slate-400">{r.prediction.disease}</span>}
                      {r.prediction?.confidence && <span className="text-xs text-slate-500">{r.prediction.confidence}% confidence</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <p className="text-xs text-slate-600">{format(new Date(r.createdAt), 'MMM d, yyyy')}</p>
                  <Link to={`/reports/${r._id}`} className="btn-outline text-xs py-1.5 px-4">View Report</Link>
                  <button onClick={() => handleDelete(r._id)} className="text-slate-600 hover:text-red-400 transition-colors p-1.5 rounded-lg hover:bg-red-500/10">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      {/* Pagination */}
      {pagination.total > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-ghost text-xs disabled:opacity-30">← Prev</button>
          <span className="text-sm text-slate-500 px-3 py-2">Page {page} of {pagination.total}</span>
          <button disabled={page === pagination.total} onClick={() => setPage(p => p + 1)} className="btn-ghost text-xs disabled:opacity-30">Next →</button>
        </div>
      )}
    </div>
  );
}
