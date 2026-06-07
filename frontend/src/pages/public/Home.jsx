import { Link } from 'react-router-dom';

function OrbBg() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="orb animate-orb1" style={{ width: 600, height: 600, top: '-10%', left: '-5%', background: 'rgba(20,217,196,0.22)' }} />
      <div className="orb animate-orb2" style={{ width: 500, height: 500, top: '20%', right: '-8%', background: 'rgba(99,102,241,0.22)' }} />
      <div className="orb animate-orb3" style={{ width: 350, height: 350, bottom: '15%', left: '20%', background: 'rgba(244,63,94,0.14)' }} />
      <div className="orb animate-orb4" style={{ width: 280, height: 280, bottom: '-5%', right: '15%', background: 'rgba(6,182,212,0.18)' }} />
      <div className="orb animate-orb1" style={{ width: 200, height: 200, top: '55%', left: '55%', background: 'rgba(251,191,36,0.12)', animationDuration: '22s', animationDelay: '-7s' }} />
      <div className="absolute inset-0 grid-bg opacity-60" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 80% 80% at 50% 50%, transparent 40%, rgba(2,4,15,0.7) 100%)' }} />
    </div>
  );
}

function StatPill({ value, label, delay = '0s' }) {
  return (
    <div className="liquid-glass px-5 py-3 text-center" style={{ animationDelay: delay }}>
      <p className="text-2xl font-bold text-gradient font-display">{value}</p>
      <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{label}</p>
    </div>
  );
}

const features = [
  { icon: '🧠', title: 'Deep Learning AI', desc: 'DenseNet-121 trained to detect COVID-19, Pneumonia, Lung Opacity, and Normal chest X-rays.' },
  { icon: '⚡', title: 'Results in 3 Seconds', desc: 'Upload and receive full AI analysis with highlighted disease regions in under three seconds.' },
  { icon: '🔒', title: 'HIPAA Compliant', desc: 'AES-256 encryption at rest, TLS 1.3 in transit. Your medical data stays completely private.' },
  { icon: '🎯', title: '4-Class Detection', desc: 'Detects COVID-19, Pneumonia, Lung Opacity, and Normal with Grad-CAM heatmap highlighting.' },
  { icon: '📋', title: 'Detailed Reports', desc: 'Downloadable PDF reports with findings, confidence scores, and clinical recommendations.' },
  { icon: '🩺', title: 'Doctor-Assist Mode', desc: 'Designed as a second-opinion tool that augments, never replaces, clinical judgment.' },
];

const diseases = ['Pneumonia', 'Fractures', 'Pleural Effusion', 'Cardiomegaly', 'Osteoarthritis', 'Disc Herniation', 'Tuberculosis', 'Lung Nodules', 'Atelectasis', 'Scoliosis'];

export default function Home() {
  return (
    <div className="relative min-h-screen" style={{ background: '#02040f' }}>
      <OrbBg />

      {/* HERO */}
      <section className="relative z-10 min-h-screen flex items-center justify-center px-6 pt-16">
        <div className="max-w-5xl mx-auto text-center">
          <div className="animate-hero inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full mb-10" style={{ background: 'rgba(20,217,196,0.08)', border: '1px solid rgba(20,217,196,0.25)', backdropFilter: 'blur(16px)' }}>
            <span className="w-2 h-2 rounded-full bg-teal-400" style={{ boxShadow: '0 0 8px rgba(20,217,196,0.8)', animation: 'pulse 2s infinite' }} />
            <span className="text-xs font-semibold" style={{ color: '#14d9c4', letterSpacing: '0.05em' }}>AI-POWERED MEDICAL IMAGING PLATFORM</span>
          </div>

          <h1 className="animate-hero-d1 font-display leading-tight mb-6" style={{ fontSize: 'clamp(2.8rem,7vw,5.5rem)', fontWeight: 800, color: 'rgba(255,255,255,0.95)' }}>
            Detect Diseases<br />
            <span className="text-gradient">From X-Rays</span><br />
            <span style={{ color: 'rgba(255,255,255,0.65)' }}>With AI Precision</span>
          </h1>

          <p className="animate-hero-d2 text-lg md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Upload any X-ray image and receive instant deep-learning analysis with disease detection,
            infected region highlighting, and comprehensive medical reports.
          </p>

          <div className="animate-hero-d3 flex flex-col sm:flex-row gap-4 justify-center mb-20">
            <Link to="/register" className="btn-primary text-base px-8 py-4 justify-center" style={{ fontSize: '0.95rem', borderRadius: '0.875rem' }}>
              Start Free Analysis
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </Link>
            <Link to="/how-it-works" className="btn-glass text-base px-8 py-4 justify-center" style={{ fontSize: '0.95rem', borderRadius: '0.875rem' }}>
              See How It Works
            </Link>
          </div>

          <div className="animate-hero-d3 flex flex-wrap justify-center gap-4">
            {[['DenseNet-121', 'AI Model'], ['3s', 'Analysis Time'], ['4', 'Disease Classes'], ['Grad-CAM', 'Region Highlighting'], ['99.9%', 'Uptime']].map(([v, l], i) => (
              <StatPill key={l} value={v} label={l} delay={`${i * 0.1}s`} />
            ))}
          </div>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2" style={{ color: 'rgba(255,255,255,0.2)' }}>
          <span className="text-xs font-mono tracking-widest">SCROLL</span>
          <div className="w-px h-12" style={{ background: 'linear-gradient(to bottom,rgba(255,255,255,0.2),transparent)' }} />
        </div>
      </section>

      {/* DISEASE TAGS */}
      <section className="relative z-10 py-8 overflow-hidden" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex flex-wrap justify-center gap-3 px-6">
          {diseases.map(d => (
            <div key={d} className="px-4 py-2 text-xs font-semibold rounded-full" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', backdropFilter: 'blur(12px)', color: 'rgba(255,255,255,0.55)' }}>{d}</div>
          ))}
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="relative z-10 section">
        <div className="container">
          <div className="text-center mb-16">
            <span className="badge-teal mb-5 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current" />Simple Process</span>
            <h2 className="font-display text-4xl font-bold mb-4" style={{ color: 'rgba(255,255,255,0.95)' }}>Upload. Analyze. Report.</h2>
            <p style={{ color: 'rgba(255,255,255,0.45)' }}>Three steps from X-ray image to detailed AI medical report.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { n: '01', icon: '📤', title: 'Upload Chest X-ray', desc: 'Drag & drop JPEG or PNG chest X-ray images. AI detects COVID-19, Pneumonia, Lung Opacity, and Normal.' },
              { n: '02', icon: '🤖', title: 'AI Analyzes', desc: 'Deep learning CNN processes the image, detects disease patterns, highlights infected regions.' },
              { n: '03', icon: '📋', title: 'Get Report', desc: 'Download a full PDF report with diagnosis, confidence scores, findings, and clinical recommendations.' },
            ].map(s => (
              <div key={s.n} className="liquid-glass p-8 relative" style={{ minHeight: 220 }}>
                <div className="absolute top-5 right-6 font-mono font-bold" style={{ fontSize: '4rem', color: 'rgba(20,217,196,0.07)' }}>{s.n}</div>
                <div className="text-4xl mb-4">{s.icon}</div>
                <h3 className="font-display font-bold text-lg mb-2" style={{ color: 'rgba(255,255,255,0.92)' }}>{s.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="relative z-10 section-alt">
        <div className="container">
          <div className="text-center mb-16">
            <span className="badge-teal mb-5 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current" />Platform Features</span>
            <h2 className="font-display text-4xl font-bold mb-4" style={{ color: 'rgba(255,255,255,0.95)' }}>Everything You Need</h2>
            <p style={{ color: 'rgba(255,255,255,0.45)' }}>A complete AI healthcare platform for patients, doctors, and hospitals.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(f => (
              <div key={f.title} className="glass-hover p-7 cursor-default">
                <div className="h-px mb-5 w-16" style={{ background: 'linear-gradient(90deg,#14d9c4,transparent)' }} />
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-display font-bold text-base mb-2" style={{ color: 'rgba(255,255,255,0.92)' }}>{f.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 section">
        <div className="container">
          <div className="liquid-glass p-12 md:p-20 text-center relative overflow-hidden animate-liquid-pulse">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'rgba(20,217,196,0.06)', filter: 'blur(60px)' }} />
            <div className="relative z-10">
              <h2 className="font-display text-4xl md:text-5xl font-bold mb-5" style={{ color: 'rgba(255,255,255,0.95)' }}>Ready to Get Started?</h2>
              <p className="mb-10 max-w-lg mx-auto" style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1.05rem' }}>
                Join thousands of patients and doctors already using XrayAI for faster, more accurate disease detection.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register" className="btn-primary text-base px-8 py-4 justify-center" style={{ borderRadius: '0.875rem' }}>Create Free Account →</Link>
                <Link to="/contact" className="btn-glass text-base px-8 py-4 justify-center" style={{ borderRadius: '0.875rem' }}>Talk to Our Team</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
