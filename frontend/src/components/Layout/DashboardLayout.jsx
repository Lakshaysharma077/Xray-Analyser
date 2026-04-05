import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../context/AuthContext';
import { notifAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const navItems = [
  { to:'/dashboard', label:'Dashboard', end:true, icon:(
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="3" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" /><rect x="14" y="3" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" /><rect x="14" y="14" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" /><rect x="3" y="14" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
  )},
  { to:'/upload', label:'Upload X-ray', icon:(
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
  )},
  { to:'/reports', label:'My Reports', icon:(
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
  )},
  { to:'/notifications', label:'Notifications', icon:(
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
  )},
  { to:'/profile', label:'Profile', icon:(
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
  )},
];

const adminIcon = (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
);

export default function DashboardLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    notifAPI.getAll().then(r => setUnread(r.data.unread)).catch(()=>{});
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen" style={{ background:'#02040f' }}>

      {/* Sidebar — liquid glass */}
      <aside className="fixed top-0 left-0 h-screen w-60 sidebar-glass flex flex-col z-30">

        {/* Logo area */}
        <div className="p-5" style={{ borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300"
              style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)',boxShadow:'0 0 16px rgba(20,217,196,0.3)' }}>
              <svg className="w-4 h-4 text-gray-900" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.12l4 4a1 1 0 01-.707 1.708H4.828a1 1 0 01-.707-1.707l4-4A3 3 0 009 8.172z" clipRule="evenodd" /></svg>
            </div>
            <span className="font-display text-lg font-bold" style={{ color:'rgba(255,255,255,0.92)' }}>Xray<span style={{ color:'#14d9c4' }}>AI</span></span>
          </Link>
        </div>

        {/* Nav links */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto no-scrollbar">
          <p className="text-xs font-bold uppercase tracking-widest px-3 py-2 mt-1" style={{ color:'rgba(255,255,255,0.18)',letterSpacing:'0.12em' }}>Navigation</p>

          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} end={item.end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {item.icon}
              <span>{item.label}</span>
              {item.to === '/notifications' && unread > 0 && (
                <span className="ml-auto text-gray-900 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center" style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)' }}>{unread}</span>
              )}
            </NavLink>
          ))}

          {user?.role === 'admin' && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest px-3 py-2 mt-4" style={{ color:'rgba(255,255,255,0.18)',letterSpacing:'0.12em' }}>Admin</p>
              <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive?'active':''}`}>
                {adminIcon}
                <span>Admin Panel</span>
              </NavLink>
            </>
          )}
        </nav>

        {/* User profile section */}
        <div className="p-3" style={{ borderTop:'1px solid rgba(255,255,255,0.06)' }}>
          {/* User pill */}
          <div className="flex items-center gap-3 px-3 py-3 mb-1 rounded-2xl" style={{ background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.07)' }}>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-900 font-bold text-sm flex-shrink-0" style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)',boxShadow:'0 0 12px rgba(20,217,196,0.3)' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color:'rgba(255,255,255,0.85)' }}>{user?.name}</p>
              <p className="text-xs capitalize" style={{ color:'rgba(255,255,255,0.3)' }}>{user?.role}</p>
            </div>
          </div>

          {/* Logout */}
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-all" style={{ color:'rgba(255,255,255,0.3)' }}
            onMouseEnter={e=>{ e.currentTarget.style.background='rgba(239,68,68,0.08)'; e.currentTarget.style.color='#f87171'; }}
            onMouseLeave={e=>{ e.currentTarget.style.background='transparent'; e.currentTarget.style.color='rgba(255,255,255,0.3)'; }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-60 flex-1 min-h-screen p-8 animate-fade-in">
        <Outlet />
      </main>
    </div>
  );
}
