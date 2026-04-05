import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-teal-500/10 bg-[#0a0f1e] py-16 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center">
                <svg className="w-4 h-4 text-gray-900" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.12l4 4a1 1 0 01-.707 1.708H4.828a1 1 0 01-.707-1.707l4-4A3 3 0 009 8.172z" clipRule="evenodd" /></svg>
              </div>
              <span className="font-display text-white text-lg font-bold">Xray<span className="text-teal-400">AI</span></span>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed">AI-powered X-ray analysis for faster, more accurate disease detection.</p>
          </div>

          {[
            { title: 'Platform', links: [{ to: '/about', l: 'About Us' }, { to: '/how-it-works', l: 'How It Works' }, { to: '/accuracy', l: 'AI Accuracy' }, { to: '/faq', l: 'FAQ' }] },
            { title: 'Legal', links: [{ to: '/privacy', l: 'Privacy Policy' }, { to: '/terms', l: 'Terms & Conditions' }] },
            { title: 'Connect', links: [{ to: '/contact', l: 'Contact Us' }, { to: '/register', l: 'Get Started' }, { to: '/login', l: 'Sign In' }] },
          ].map(col => (
            <div key={col.title}>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">{col.title}</p>
              <ul className="space-y-2.5">
                {col.links.map(l => (
                  <li key={l.to}><Link to={l.to} className="text-slate-500 hover:text-teal-400 text-sm transition-colors">{l.l}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-teal-500/10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-slate-600 text-xs">© 2025 XrayAI Healthcare Platform. All rights reserved.</p>
          <p className="text-slate-600 text-xs">⚕️ AI predictions are for informational purposes only. Always consult a doctor.</p>
        </div>
      </div>
    </footer>
  );
}
