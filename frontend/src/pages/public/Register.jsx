import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../context/AuthContext';
import toast from 'react-hot-toast';

function OrbBg() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="orb animate-orb2" style={{ width:600,height:600,top:'-15%',right:'-10%',background:'rgba(99,102,241,0.2)' }} />
      <div className="orb animate-orb1" style={{ width:500,height:500,bottom:'-10%',left:'-10%',background:'rgba(20,217,196,0.18)' }} />
      <div className="orb animate-orb3" style={{ width:250,height:250,top:'40%',right:'25%',background:'rgba(244,63,94,0.12)' }} />
      <div className="absolute inset-0 grid-bg opacity-40" />
      <div className="absolute inset-0" style={{ background:'radial-gradient(ellipse 70% 70% at 70% 40%, transparent 40%, rgba(2,4,15,0.85) 100%)' }} />
    </div>
  );
}

export default function Register() {
  const [form, setForm] = useState({ name:'',email:'',password:'',confirm:'',phone:'',role:'user' });
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error('Passwords do not match!');
    if (form.password.length < 8) return toast.error('Password must be at least 8 characters.');
    const r = await register({ name:form.name,email:form.email,password:form.password,phone:form.phone,role:form.role });
    if (r.success) { toast.success('Account created! Welcome to XrayAI.'); navigate('/dashboard'); }
    else toast.error(r.message);
  };

  const roleSelected = (r) => form.role === r;

  return (
    <div className="min-h-screen flex items-center justify-center relative p-6 py-12" style={{ background:'#02040f' }}>
      <OrbBg />

      <div className="relative z-10 w-full max-w-md animate-hero">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 justify-center mb-8">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background:'linear-gradient(135deg,#14d9c4,#06b6d4)',boxShadow:'0 0 20px rgba(20,217,196,0.35)' }}>
            <svg className="w-5 h-5 text-gray-900" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.12l4 4a1 1 0 01-.707 1.708H4.828a1 1 0 01-.707-1.707l4-4A3 3 0 009 8.172z" clipRule="evenodd" /></svg>
          </div>
          <span className="font-display text-xl font-bold" style={{ color:'rgba(255,255,255,0.95)' }}>Xray<span style={{ color:'#14d9c4' }}>AI</span></span>
        </Link>

        {/* Glass Card */}
        <div className="liquid-glass p-8 md:p-10">
          <h2 className="font-display text-3xl font-bold mb-1 text-center" style={{ color:'rgba(255,255,255,0.95)' }}>Create Account</h2>
          <p className="text-sm mb-8 text-center" style={{ color:'rgba(255,255,255,0.4)' }}>Join thousands using AI for healthcare</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full Name *</label>
              <input className="input" placeholder="Dr. John Doe" value={form.name} onChange={e => setForm({...form,name:e.target.value})} required />
            </div>
            <div>
              <label className="label">Email Address *</label>
              <input type="email" className="input" placeholder="you@email.com" value={form.email} onChange={e => setForm({...form,email:e.target.value})} required />
            </div>
            <div>
              <label className="label">Phone (Optional)</label>
              <input className="input" placeholder="+91 99999 99999" value={form.phone} onChange={e => setForm({...form,phone:e.target.value})} />
            </div>

            {/* Role selector */}
            <div>
              <label className="label">I am a *</label>
              <div className="grid grid-cols-2 gap-3">
                {[{v:'user',l:'🧑',t:'Patient / User'},{v:'doctor',l:'👨‍⚕️',t:'Doctor'}].map(r => (
                  <button key={r.v} type="button" onClick={() => setForm({...form,role:r.v})}
                    className="p-3 rounded-xl border text-sm font-medium transition-all text-left"
                    style={{
                      background: roleSelected(r.v) ? 'rgba(20,217,196,0.12)' : 'rgba(255,255,255,0.04)',
                      borderColor: roleSelected(r.v) ? 'rgba(20,217,196,0.4)' : 'rgba(255,255,255,0.1)',
                      color: roleSelected(r.v) ? '#14d9c4' : 'rgba(255,255,255,0.5)',
                      boxShadow: roleSelected(r.v) ? '0 0 12px rgba(20,217,196,0.12)' : 'none',
                    }}>
                    <span className="block text-xl mb-1">{r.l}</span>
                    <span className="text-xs">{r.t}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Password *</label>
              <input type="password" className="input" placeholder="Min. 8 characters" value={form.password} onChange={e => setForm({...form,password:e.target.value})} required />
            </div>
            <div>
              <label className="label">Confirm Password *</label>
              <input type="password" className="input" placeholder="Repeat password" value={form.confirm} onChange={e => setForm({...form,confirm:e.target.value})} required />
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full justify-center py-3.5 text-base" style={{ marginTop:'0.75rem' }}>
              {isLoading ? 'Creating Account...' : 'Create Free Account →'}
            </button>

            <p className="text-xs text-center" style={{ color:'rgba(255,255,255,0.25)' }}>
              By registering you agree to our{' '}
              <Link to="/terms" style={{ color:'rgba(20,217,196,0.8)' }}>Terms</Link> and{' '}
              <Link to="/privacy" style={{ color:'rgba(20,217,196,0.8)' }}>Privacy Policy</Link>
            </p>
          </form>
        </div>

        <p className="text-center text-sm mt-6" style={{ color:'rgba(255,255,255,0.35)' }}>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold" style={{ color:'#14d9c4' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
