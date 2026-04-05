export function LoadingSpinner({ size='md', className='' }) {
  const s = { sm:'w-4 h-4', md:'w-8 h-8', lg:'w-12 h-12' };
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className={`${s[size]} border-2 rounded-full animate-spin`} style={{ borderColor:'rgba(20,217,196,0.2)',borderTopColor:'#14d9c4' }} />
    </div>
  );
}

export function StatCard({ title, value, icon, color='teal', suffix='', loading }) {
  const colors = {
    teal:  { text:'#14d9c4',  bg:'rgba(20,217,196,0.08)',  border:'rgba(20,217,196,0.2)',  glow:'rgba(20,217,196,0.1)' },
    green: { text:'#34d399',  bg:'rgba(52,211,153,0.08)',  border:'rgba(52,211,153,0.2)',  glow:'rgba(52,211,153,0.1)' },
    amber: { text:'#fbbf24',  bg:'rgba(251,191,36,0.08)',  border:'rgba(251,191,36,0.2)',  glow:'rgba(251,191,36,0.1)' },
    red:   { text:'#f87171',  bg:'rgba(248,113,113,0.08)', border:'rgba(248,113,113,0.2)', glow:'rgba(248,113,113,0.1)' },
    blue:  { text:'#60a5fa',  bg:'rgba(96,165,250,0.08)',  border:'rgba(96,165,250,0.2)',  glow:'rgba(96,165,250,0.1)' },
  };
  const c = colors[color] || colors.teal;
  if (loading) return <div className="stat-liquid p-5"><div style={{ height:10,background:'rgba(255,255,255,0.08)',borderRadius:6,width:'60%',marginBottom:16 }} /><div style={{ height:28,background:'rgba(255,255,255,0.08)',borderRadius:6,width:'40%' }} /></div>;
  return (
    <div className="stat-liquid p-5" style={{ boxShadow:`0 10px 40px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.12),0 0 25px ${c.glow}` }}>
      <div className="h-0.5 w-10 mb-4 rounded-full" style={{ background:`linear-gradient(90deg,${c.text},transparent)` }} />
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color:'rgba(255,255,255,0.3)' }}>{title}</p>
        {icon && <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm" style={{ background:c.bg,border:`1px solid ${c.border}` }}>{icon}</div>}
      </div>
      <p className="font-display font-bold" style={{ fontSize:'2.25rem',color:'rgba(255,255,255,0.95)',lineHeight:1 }}>
        {value ?? '—'}<span className="text-base ml-1" style={{ color:'rgba(255,255,255,0.35)' }}>{suffix}</span>
      </p>
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children, size='md' }) {
  if (!isOpen) return null;
  const sizes = { sm:'max-w-md',md:'max-w-lg',lg:'max-w-2xl',xl:'max-w-4xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0" style={{ background:'rgba(0,0,0,0.75)',backdropFilter:'blur(8px)' }} onClick={onClose} />
      <div className={`relative w-full ${sizes[size]} liquid-glass shadow-2xl animate-slide-up max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between p-6" style={{ borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
          <h2 className="text-lg font-bold font-display" style={{ color:'rgba(255,255,255,0.92)' }}>{title}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl transition-colors text-sm" style={{ color:'rgba(255,255,255,0.4)' }}
            onMouseEnter={e=>{ e.target.style.color='white'; e.target.style.background='rgba(255,255,255,0.08)'; }}
            onMouseLeave={e=>{ e.target.style.color='rgba(255,255,255,0.4)'; e.target.style.background='transparent'; }}>✕</button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function SeverityBadge({ severity }) {
  const map = { normal:'badge-green',mild:'badge-teal',moderate:'badge-yellow',severe:'badge-red' };
  return <span className={map[severity]||'badge-gray'}><span className="w-1.5 h-1.5 rounded-full bg-current inline-block" />{severity}</span>;
}

export function StatusBadge({ status }) {
  const map = { completed:'badge-green',processing:'badge-teal',failed:'badge-red' };
  return <span className={map[status]||'badge-gray'}><span className="w-1.5 h-1.5 rounded-full bg-current inline-block" />{status}</span>;
}

export function EmptyState({ emoji='📄', title, desc, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-5xl mb-4">{emoji}</div>
      <p className="font-semibold text-lg mb-1" style={{ color:'rgba(255,255,255,0.75)' }}>{title}</p>
      <p className="text-sm max-w-xs mb-5" style={{ color:'rgba(255,255,255,0.35)' }}>{desc}</p>
      {action}
    </div>
  );
}

export function SectionHeader({ badge, title, subtitle, center=true }) {
  return (
    <div className={`mb-14 ${center?'text-center':''}`}>
      {badge && <span className="badge-teal mb-4 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current" />{badge}</span>}
      <h2 className="font-display text-3xl md:text-4xl font-bold mb-4" style={{ color:'rgba(255,255,255,0.95)' }}>{title}</h2>
      {subtitle && <p className="max-w-2xl mx-auto text-base leading-relaxed" style={{ color:'rgba(255,255,255,0.45)' }}>{subtitle}</p>}
    </div>
  );
}
