import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../context/AuthContext';
import toast from 'react-hot-toast';

function OrbBg() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="orb animate-orb1" style={{ width:700,height:700,top:'-20%',left:'-15%',background:'rgba(20,217,196,0.18)' }} />
      <div className="orb animate-orb2" style={{ width:500,height:500,bottom:'-10%',right:'-10%',background:'rgba(99,102,241,0.2)' }} />
      <div className="orb animate-orb3" style={{ width:300,height:300,top:'60%',left:'30%',background:'rgba(6,182,212,0.15)' }} />
      <div className="absolute inset-0 grid-bg opacity-40" />
      <div className="absolute inset-0" style={{ background:'radial-gradient(ellipse 60% 70% at 30% 50%, transparent 40%, rgba(2,4,15,0.85) 100%)' }} />
    </div>
  );
}

export default function Login() {
  const [form, setForm] = useState({ email:'', password:'' });
  const [show, setShow] = useState(false);
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const fill = (role) => {
    const c = { admin:{email:'admin@xrayai.com',password:'Admin@12345'}, user:{email:'user@xrayai.com',password:'User@12345'}, doctor:{email:'doctor@xrayai.com',password:'Doctor@12345'} };
    setForm(c[role]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const r = await login(form.email, form.password);
    if (r.success) { toast.success(`Welcome back, ${r.user.name}!`); navigate('/dashboard'); }
    else toast.error(r.message);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative p-6" style={{ background:'#02040f' }}>
      <OrbBg />

      <div className="relative z-10 w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Left — branding */}
        <div className="hidden lg:block animate-hero">
          <Link to="/" className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)',boxShadow:'0 0 20px rgba(20,217,196,0.4)' }}>
              <svg className="w-5 h-5 text-gray-900" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.12l4 4a1 1 0 01-.707 1.708H4.828a1 1 0 01-.707-1.707l4-4A3 3 0 009 8.172z" clipRule="evenodd" /></svg>
            </div>
            <span className="font-display text-2xl font-bold" style={{ color:'rgba(255,255,255,0.95)' }}>Xray<span style={{ color:'#14d9c4' }}>AI</span></span>
          </Link>

          <h1 className="font-display text-5xl font-bold leading-tight mb-6" style={{ color:'rgba(255,255,255,0.95)' }}>
            AI Healthcare<br />
            <span className="text-gradient">For Everyone</span>
          </h1>
          <p className="text-lg mb-10 leading-relaxed" style={{ color:'rgba(255,255,255,0.45)' }}>
            Upload chest X-rays. Get AI-powered detection of COVID-19, Pneumonia, Lung Opacity, and Normal in under 3 seconds.
          </p>

          {/* Trust indicators */}
          <div className="space-y-4">
            {[
              { icon:'🎯', label:'4-Class Detection + Grad-CAM' },
              { icon:'⚡', label:'Results in under 3 seconds' },
              { icon:'🔒', label:'AES-256 encrypted & HIPAA compliant' },
            ].map(i => (
              <div key={i.label} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background:'rgba(20,217,196,0.12)',border:'1px solid rgba(20,217,196,0.2)' }}>
                  <span className="text-sm">{i.icon}</span>
                </div>
                <span className="text-sm" style={{ color:'rgba(255,255,255,0.6)' }}>{i.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right — Glass Form */}
        <div className="animate-hero-d1">
          {/* Glass card */}
          <div className="liquid-glass p-8 md:p-10">
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center gap-2 mb-8">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)' }}>
                <svg className="w-4 h-4 text-gray-900" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.12l4 4a1 1 0 01-.707 1.708H4.828a1 1 0 01-.707-1.707l4-4A3 3 0 009 8.172z" clipRule="evenodd" /></svg>
              </div>
              <span className="font-display font-bold" style={{ color:'rgba(255,255,255,0.95)' }}>Xray<span style={{ color:'#14d9c4' }}>AI</span></span>
            </div>

            <h2 className="font-display text-3xl font-bold mb-1" style={{ color:'rgba(255,255,255,0.95)' }}>Sign In</h2>
            <p className="text-sm mb-8" style={{ color:'rgba(255,255,255,0.4)' }}>Access your AI healthcare dashboard</p>

            {/* Demo pills */}
            <div className="mb-6 p-4 rounded-2xl" style={{ background:'rgba(20,217,196,0.06)',border:'1px solid rgba(20,217,196,0.15)' }}>
              <p className="text-xs font-semibold mb-3" style={{ color:'#14d9c4',letterSpacing:'0.08em' }}>QUICK DEMO LOGIN</p>
              <div className="flex gap-2">
                {['admin','doctor','user'].map(r => (
                  <button key={r} onClick={() => fill(r)} className="flex-1 py-2 rounded-xl text-xs font-semibold capitalize transition-all" style={{ background:'rgba(255,255,255,0.07)',border:'1px solid rgba(255,255,255,0.12)',color:'rgba(255,255,255,0.7)' }}
                    onMouseEnter={e => { e.target.style.background='rgba(20,217,196,0.12)'; e.target.style.borderColor='rgba(20,217,196,0.3)'; e.target.style.color='#14d9c4'; }}
                    onMouseLeave={e => { e.target.style.background='rgba(255,255,255,0.07)'; e.target.style.borderColor='rgba(255,255,255,0.12)'; e.target.style.color='rgba(255,255,255,0.7)'; }}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="label">Email Address</label>
                <input type="email" className="input" placeholder="you@example.com" value={form.email} onChange={e => setForm({...form,email:e.target.value})} required />
              </div>
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <input type={show?'text':'password'} className="input" style={{ paddingRight:'3.5rem' }} placeholder="••••••••" value={form.password} onChange={e => setForm({...form,password:e.target.value})} required />
                  <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold transition-colors" style={{ color:'rgba(255,255,255,0.35)' }}
                    onMouseEnter={e => e.target.style.color='#14d9c4'} onMouseLeave={e => e.target.style.color='rgba(255,255,255,0.35)'}>
                    {show?'HIDE':'SHOW'}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={isLoading} className="btn-primary w-full justify-center py-3.5 text-base">
                {isLoading ? (
                  <><span className="w-4 h-4 border-2 border-gray-800/30 border-t-gray-900 rounded-full" style={{ animation:'spin 0.7s linear infinite' }} />Signing in...</>
                ) : 'Sign In →'}
              </button>
            </form>

            <div className="mt-6 pt-6" style={{ borderTop:'1px solid rgba(255,255,255,0.07)' }}>
              <p className="text-center text-sm" style={{ color:'rgba(255,255,255,0.35)' }}>
                Don't have an account?{' '}
                <Link to="/register" className="font-semibold transition-colors" style={{ color:'#14d9c4' }}
                  onMouseEnter={e => e.target.style.color='#2dd4bf'} onMouseLeave={e => e.target.style.color='#14d9c4'}>
                  Create one free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
