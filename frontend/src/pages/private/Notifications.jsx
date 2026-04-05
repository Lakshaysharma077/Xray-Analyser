import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { notifAPI } from '../../utils/api';
import { LoadingSpinner } from '../../components/UI/index';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const icons = { analysis: '🔬', report: '📋', system: '⚙️', reminder: '🔔' };

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = () => {
    notifAPI.getAll().then(r => setNotifications(r.data.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const markAll = async () => {
    await notifAPI.markAllRead();
    toast.success('All marked as read.');
    fetch();
  };

  return (
    <div className="max-w-2xl space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-white font-display">Notifications</h1><p className="text-slate-500 text-sm mt-1">{notifications.filter(n => !n.isRead).length} unread</p></div>
        <button onClick={markAll} className="btn-ghost text-xs">Mark all read</button>
      </div>

      {loading ? <LoadingSpinner className="py-12" /> :
        notifications.length === 0 ? (
          <div className="card p-12 text-center"><div className="text-4xl mb-3">🔔</div><p className="text-slate-400">No notifications yet.</p></div>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => (
              <div key={n._id} className={`card p-4 flex items-start gap-4 transition-all ${!n.isRead ? 'border-teal-500/20 bg-teal-500/5' : ''}`}
                onClick={() => { notifAPI.markOneRead(n._id); setNotifications(prev => prev.map(x => x._id === n._id ? { ...x, isRead: true } : x)); }}>
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-xl flex-shrink-0">{icons[n.type] || '🔔'}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-white text-sm">{n.title}</p>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-teal-400 flex-shrink-0"></span>}
                  </div>
                  <p className="text-slate-400 text-xs mt-0.5">{n.message}</p>
                  <p className="text-slate-600 text-xs mt-1">{format(new Date(n.createdAt), 'MMM d, h:mm a')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
