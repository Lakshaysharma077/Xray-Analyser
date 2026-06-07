import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { xrayAPI } from '../../utils/api';
import { useAuthStore } from '../../context/AuthContext';
import { format } from 'date-fns';

/* Animated background for dashboard */
function DashboardBg() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="orb animate-orb1" style={{ width:700,height:700,top:'-20%',right:'-10%',background:'rgba(20,217,196,0.1)' }} />
      <div className="orb animate-orb2" style={{ width:500,height:500,bottom:'-15%',left:'-5%',background:'rgba(99,102,241,0.12)' }} />
      <div className="orb animate-orb3" style={{ width:300,height:300,top:'40%',left:'40%',background:'rgba(6,182,212,0.08)' }} />
      <div className="absolute inset-0 grid-bg opacity-30" />
    </div>
  );
}

/* Liquid Stat Card */
function LiquidStat({ title, value, icon, color, loading, delay='0s' }) {
  const colors = {
    teal:   { glow:'rgba(20,217,196,0.15)',   text:'#14d9c4',   bg:'rgba(20,217,196,0.08)',   border:'rgba(20,217,196,0.2)' },
    green:  { glow:'rgba(52,211,153,0.15)',   text:'#34d399',   bg:'rgba(52,211,153,0.08)',   border:'rgba(52,211,153,0.2)' },
    amber:  { glow:'rgba(251,191,36,0.15)',   text:'#fbbf24',   bg:'rgba(251,191,36,0.08)',   border:'rgba(251,191,36,0.2)' },
    red:    { glow:'rgba(248,113,113,0.15)',  text:'#f87171',   bg:'rgba(248,113,113,0.08)',  border:'rgba(248,113,113,0.2)' },
  };
  const c = colors[color] || colors.teal;

  if (loading) return (
    <div className="stat-liquid p-5" style={{ animationDelay:delay }}>
      <div style={{ height:10,background:'rgba(255,255,255,0.08)',borderRadius:6,width:'60%',marginBottom:16 }} />
      <div style={{ height:28,background:'rgba(255,255,255,0.08)',borderRadius:6,width:'40%' }} />
    </div>
  );

  return (
    <div className="stat-liquid p-5 transition-all duration-500" style={{ animationDelay:delay, boxShadow:`0 10px 40px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12), 0 0 30px ${c.glow}` }}>
      {/* Accent line */}
      <div className="h-0.5 w-12 mb-4 rounded-full" style={{ background:`linear-gradient(90deg,${c.text},transparent)` }} />

      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color:'rgba(255,255,255,0.35)',letterSpacing:'0.1em' }}>{title}</p>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-base" style={{ background:c.bg,border:`1px solid ${c.border}` }}>{icon}</div>
      </div>

      <p className="font-display font-bold" style={{ fontSize:'2.5rem',color:'rgba(255,255,255,0.95)',lineHeight:1 }}>{value ?? '—'}</p>

      {/* Bottom glow bar */}
      <div className="mt-4 h-1 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,0.05)' }}>
        <div className="h-full rounded-full" style={{ width:`${Math.min((value||0)*5+20,100)}%`,background:`linear-gradient(90deg,${c.text},transparent)`,opacity:0.7 }} />
      </div>
    </div>
  );
}

/* Status badge */
function StatusBadge({ status }) {
  const map = { completed:'badge-green', processing:'badge-teal', failed:'badge-red' };
  return <span className={map[status]||'badge-gray'}><span className="w-1.5 h-1.5 rounded-full bg-current inline-block" />{status}</span>;
}

/* Quick action liquid button */
function QuickAction({ to, icon, label, desc }) {
  return (
    <Link to={to} className="flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 group" style={{ background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.06)' }}
      onMouseEnter={e => { e.currentTarget.style.background='rgba(20,217,196,0.06)'; e.currentTarget.style.borderColor='rgba(20,217,196,0.2)'; e.currentTarget.style.transform='translateX(4px)'; }}
      onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.06)'; e.currentTarget.style.transform='none'; }}>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background:'rgba(255,255,255,0.06)',border:'1px solid rgba(255,255,255,0.1)' }}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold" style={{ color:'rgba(255,255,255,0.85)' }}>{label}</p>
        <p className="text-xs" style={{ color:'rgba(255,255,255,0.35)' }}>{desc}</p>
      </div>
      <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color:'rgba(255,255,255,0.2)' }}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    xrayAPI.getStats().then(r => setStats(r.data.data)).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="relative space-y-8 animate-slide-up">
      <DashboardBg />
      <div className="relative z-10">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-sm mb-1" style={{ color:'rgba(255,255,255,0.35)' }}>{greeting} 👋</p>
            <h1 className="font-display text-3xl font-bold" style={{ color:'rgba(255,255,255,0.95)' }}>{user?.name}</h1>
            <div className="flex items-center gap-2 mt-2">
              <span className="badge-teal capitalize" style={{ fontSize:'0.65rem' }}>{user?.role}</span>
              <span className="text-xs" style={{ color:'rgba(255,255,255,0.25)' }}>•</span>
              <span className="text-xs" style={{ color:'rgba(255,255,255,0.35)' }}>{user?.email}</span>
            </div>
          </div>
          <Link to="/upload" className="btn-primary">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            Upload X-ray
          </Link>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <LiquidStat loading={loading} title="Total Scans" value={stats?.total}     icon="🔬" color="teal"  delay="0s" />
          <LiquidStat loading={loading} title="Completed"   value={stats?.completed} icon="✅" color="green" delay="0.08s" />
          <LiquidStat loading={loading} title="Processing"  value={stats?.processing} icon="⚙️" color="amber" delay="0.16s" />
          <LiquidStat loading={loading} title="Failed"      value={stats?.failed}    icon="❌" color="red"   delay="0.24s" />
        </div>

        {/* Main content grid */}
        <div className="grid lg:grid-cols-3 gap-6">

          {/* Recent Reports — liquid glass table card */}
          <div className="lg:col-span-2 liquid-card p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display font-bold text-lg" style={{ color:'rgba(255,255,255,0.92)' }}>Recent Reports</h2>
                <p className="text-xs mt-0.5" style={{ color:'rgba(255,255,255,0.35)' }}>Your latest AI analyses</p>
              </div>
              <Link to="/reports" className="text-xs font-semibold transition-colors" style={{ color:'rgba(20,217,196,0.8)' }}
                onMouseEnter={e=>e.target.style.color='#14d9c4'} onMouseLeave={e=>e.target.style.color='rgba(20,217,196,0.8)'}>
                View all →
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="h-14 rounded-xl" style={{ background:'rgba(255,255,255,0.04)',animation:'pulse 2s infinite' }} />)}
              </div>
            ) : !stats?.recentReports?.length ? (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">🫁</div>
                <p className="font-semibold mb-1" style={{ color:'rgba(255,255,255,0.7)' }}>No analyses yet</p>
                <p className="text-sm mb-5" style={{ color:'rgba(255,255,255,0.35)' }}>Upload your first X-ray to get started</p>
                <Link to="/upload" className="btn-primary inline-flex text-xs px-4 py-2">Upload Now →</Link>
              </div>
            ) : (
              <div className="space-y-2">
                {stats.recentReports.map((r, i) => (
                  <Link key={r._id} to={`/reports/${r._id}`}
                    className="flex items-center gap-4 p-3.5 rounded-2xl transition-all duration-300 group"
                    style={{ background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.05)' }}
                    onMouseEnter={e=>{ e.currentTarget.style.background='rgba(255,255,255,0.06)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.1)'; }}
                    onMouseLeave={e=>{ e.currentTarget.style.background='rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.05)'; }}>
                    {/* Icon */}
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background:'rgba(20,217,196,0.08)',border:'1px solid rgba(20,217,196,0.15)' }}>🫁</div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold" style={{ color:'rgba(255,255,255,0.85)' }}>Chest X-ray</p>
                      <p className="text-xs" style={{ color:'rgba(255,255,255,0.35)' }}>
                        {r.prediction?.disease || 'Analyzing...'}{r.prediction?.confidence ? ` — ${r.prediction.confidence}% confidence` : ''}
                      </p>
                    </div>
                    {/* Status + date */}
                    <div className="text-right flex-shrink-0">
                      <StatusBadge status={r.status} />
                      <p className="text-xs mt-1" style={{ color:'rgba(255,255,255,0.25)' }}>{format(new Date(r.createdAt),'MMM d')}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-5">

            {/* Quick Actions card */}
            <div className="liquid-card p-5">
              <h2 className="font-display font-bold mb-4" style={{ color:'rgba(255,255,255,0.85)', fontSize:'0.95rem' }}>Quick Actions</h2>
              <div className="space-y-2">
                <QuickAction to="/upload"        icon="📤" label="Upload X-ray"    desc="Start new analysis" />
                <QuickAction to="/reports"       icon="📋" label="View Reports"    desc="All your scans" />
                <QuickAction to="/notifications" icon="🔔" label="Notifications"   desc="Updates & alerts" />
                <QuickAction to="/profile"       icon="👤" label="Profile"         desc="Account settings" />
              </div>
            </div>

            {/* AI Info card */}
            <div className="liquid-card p-5 relative overflow-hidden">
              {/* Micro orb */}
              <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none" style={{ background:'rgba(20,217,196,0.07)',filter:'blur(30px)',transform:'translate(30%,-30%)' }} />
              <div className="relative z-10">
                <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color:'rgba(20,217,196,0.7)' }}>AI Model Status</p>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2.5 h-2.5 rounded-full bg-teal-400" style={{ boxShadow:'0 0 8px rgba(20,217,196,0.8)',animation:'pulse 2s infinite' }} />
                  <span className="text-sm font-semibold" style={{ color:'rgba(255,255,255,0.85)' }}>Online & Processing</span>
                </div>
                {[['Model', 'DenseNet-121 + Grad-CAM'], ['Classes', 'COVID-19, Pneumonia, Opacity, Normal'], ['Speed', '~3 seconds']].map(([k,v]) => (
                  <div key={k} className="flex justify-between py-1.5" style={{ borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
                    <span className="text-xs" style={{ color:'rgba(255,255,255,0.35)' }}>{k}</span>
                    <span className="text-xs font-semibold" style={{ color:'rgba(255,255,255,0.75)' }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Disclaimer */}
            <div className="p-4 rounded-2xl" style={{ background:'rgba(251,191,36,0.06)',border:'1px solid rgba(251,191,36,0.15)' }}>
              <p className="text-xs font-semibold mb-1" style={{ color:'rgba(251,191,36,0.8)' }}>⚠️ Medical Disclaimer</p>
              <p className="text-xs leading-relaxed" style={{ color:'rgba(255,255,255,0.35)' }}>AI predictions are for informational purposes only. Always consult a licensed doctor for final diagnosis.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
