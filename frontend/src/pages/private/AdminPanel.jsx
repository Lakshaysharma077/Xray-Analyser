import { useState, useEffect } from 'react';
import { adminAPI } from '../../utils/api';
import { StatCard, LoadingSpinner } from '../../components/UI/index';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');

  const fetchAll = async () => {
    try {
      const [s, u, c] = await Promise.all([adminAPI.getStats(), adminAPI.getUsers({ limit: 20 }), adminAPI.getContacts({ limit: 10 })]);
      setStats(s.data.data);
      setUsers(u.data.data);
      setContacts(c.data.data);
    } catch { toast.error('Failed to load admin data.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const toggleUser = async (id, name) => {
    await adminAPI.toggleUser(id);
    toast.success(`${name} status updated.`);
    fetchAll();
  };

  const tabs = ['overview', 'users', 'reports', 'contacts'];

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 mb-1"><span className="badge-red">Admin</span></div>
        <h1 className="text-2xl font-bold text-white font-display">Admin Panel</h1>
        <p className="text-slate-500 text-sm mt-1">Platform overview and management</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-[#0a0f1e] rounded-xl border border-teal-500/10 w-fit">
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${tab === t ? 'bg-teal-500 text-gray-900' : 'text-slate-400 hover:text-white'}`}>{t}</button>
        ))}
      </div>

      {loading ? <LoadingSpinner size="lg" className="py-16" /> : (
        <>
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total Users" value={stats?.totalUsers} icon="👥" color="teal" />
                <StatCard title="Total Reports" value={stats?.totalReports} icon="🔬" color="blue" />
                <StatCard title="Completed" value={stats?.completedReports} icon="✅" color="green" />
                <StatCard title="New Contacts" value={stats?.pendingContacts} icon="📬" color="amber" />
              </div>

              <div className="card p-6">
                <h2 className="font-bold text-white font-display mb-4">Recent Reports</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead><tr><th className="text-left px-3 py-2 text-xs text-slate-600 uppercase tracking-wider">Report ID</th><th className="text-left px-3 py-2 text-xs text-slate-600 uppercase tracking-wider">User</th><th className="text-left px-3 py-2 text-xs text-slate-600 uppercase tracking-wider">Part</th><th className="text-left px-3 py-2 text-xs text-slate-600 uppercase tracking-wider">Result</th><th className="text-left px-3 py-2 text-xs text-slate-600 uppercase tracking-wider">Date</th></tr></thead>
                    <tbody>
                      {stats?.recentReports?.map(r => (
                        <tr key={r._id} className="border-t border-white/[0.04]">
                          <td className="px-3 py-3 font-mono text-xs text-teal-400">{r.reportId}</td>
                          <td className="px-3 py-3 text-sm text-slate-300">{r.user?.name}</td>
                          <td className="px-3 py-3 text-sm text-slate-400">Chest</td>
                          <td className="px-3 py-3 text-sm text-slate-300">
                            {r.status === 'failed' ? <span className="text-red-400">Rejected</span> : (r.prediction?.disease || '—')}
                          </td>
                          <td className="px-3 py-3 text-xs text-slate-500">{format(new Date(r.createdAt), 'MMM d')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="card overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-teal-500/10"><tr><th className="text-left px-4 py-3 text-xs text-slate-600 uppercase tracking-wider">Name</th><th className="text-left px-4 py-3 text-xs text-slate-600 uppercase tracking-wider">Email</th><th className="text-left px-4 py-3 text-xs text-slate-600 uppercase tracking-wider">Role</th><th className="text-left px-4 py-3 text-xs text-slate-600 uppercase tracking-wider">Status</th><th className="px-4 py-3"></th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-sm font-medium text-white">{u.name}</td>
                      <td className="px-4 py-3 text-sm text-slate-400">{u.email}</td>
                      <td className="px-4 py-3"><span className="badge-teal capitalize text-xs">{u.role}</span></td>
                      <td className="px-4 py-3"><span className={`badge text-xs ${u.isActive ? 'badge-green' : 'badge-gray'}`}><span className="w-1.5 h-1.5 rounded-full bg-current inline-block"></span>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className="px-4 py-3"><button onClick={() => toggleUser(u._id, u.name)} className={`text-xs font-medium transition-colors ${u.isActive ? 'text-red-400 hover:text-red-300' : 'text-teal-400 hover:text-teal-300'}`}>{u.isActive ? 'Deactivate' : 'Activate'}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'contacts' && (
            <div className="space-y-3">
              {contacts.map(c => (
                <div key={c._id} className="card p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-white">{c.name}</p>
                        <span className={`badge text-xs ${c.status === 'new' ? 'badge-teal' : 'badge-gray'}`}>{c.status}</span>
                      </div>
                      <p className="text-xs text-slate-500">{c.email} · {c.subject}</p>
                      <p className="text-sm text-slate-300 mt-2">{c.message}</p>
                    </div>
                    <p className="text-xs text-slate-600 flex-shrink-0">{format(new Date(c.createdAt), 'MMM d')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'reports' && (
            <div className="card p-6 text-center text-slate-400">
              <p className="text-4xl mb-3">📊</p>
              <p className="font-semibold text-white mb-1">All Reports</p>
              <p className="text-sm">View all user reports from the Overview tab.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
