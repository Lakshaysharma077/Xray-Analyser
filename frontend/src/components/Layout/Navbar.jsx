import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuthStore } from '../../context/AuthContext';

const links = [
  { to:'/',label:'Home' }, { to:'/about',label:'About' },
  { to:'/how-it-works',label:'How It Works' }, { to:'/accuracy',label:'Accuracy' },
  { to:'/faq',label:'FAQ' }, { to:'/contact',label:'Contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuthStore();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 nav-glass">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)',boxShadow:'0 0 14px rgba(20,217,196,0.35)' }}>
            <svg className="w-4 h-4 text-gray-900" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.12l4 4a1 1 0 01-.707 1.708H4.828a1 1 0 01-.707-1.707l4-4A3 3 0 009 8.172z" clipRule="evenodd" /></svg>
          </div>
          <span className="font-display font-bold text-lg" style={{ color:'rgba(255,255,255,0.92)' }}>Xray<span style={{ color:'#14d9c4' }}>AI</span></span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-0.5">
          {links.map(l => (
            <NavLink key={l.to} to={l.to} end={l.to==='/'} className={({isActive}) =>
              `px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'text-teal-400' : ''}`
            } style={({isActive}) => ({
              color: isActive ? '#14d9c4' : 'rgba(255,255,255,0.45)',
              background: isActive ? 'rgba(20,217,196,0.08)' : 'transparent',
            })}
            onMouseEnter={e=>{ if(!e.currentTarget.classList.contains('active')) { e.currentTarget.style.color='rgba(255,255,255,0.8)'; e.currentTarget.style.background='rgba(255,255,255,0.05)'; }}}
            onMouseLeave={e=>{ if(!e.currentTarget.getAttribute('aria-current')) { e.currentTarget.style.color='rgba(255,255,255,0.45)'; e.currentTarget.style.background='transparent'; }}}
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        {/* CTA */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn-primary py-2 px-5 text-xs">Dashboard →</Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost text-xs">Sign In</Link>
              <Link to="/register" className="btn-primary py-2 px-5 text-xs">Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button onClick={()=>setOpen(!open)} className="md:hidden p-2 rounded-xl transition-colors" style={{ color:'rgba(255,255,255,0.5)' }}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {open ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /> : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden px-6 py-4 space-y-1" style={{ borderTop:'1px solid rgba(255,255,255,0.06)',background:'rgba(2,4,15,0.95)' }}>
          {links.map(l => (
            <NavLink key={l.to} to={l.to} onClick={()=>setOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium transition-colors" style={{ color:'rgba(255,255,255,0.5)' }}>
              {l.label}
            </NavLink>
          ))}
          <div className="pt-3 flex gap-3">
            <Link to="/login" onClick={()=>setOpen(false)} className="flex-1 text-center py-2.5 rounded-xl text-sm font-semibold" style={{ border:'1px solid rgba(20,217,196,0.3)',color:'#14d9c4' }}>Sign In</Link>
            <Link to="/register" onClick={()=>setOpen(false)} className="flex-1 text-center py-2.5 rounded-xl text-sm font-bold" style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)',color:'#030712' }}>Get Started</Link>
          </div>
        </div>
      )}
    </nav>
  );
}
