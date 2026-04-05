import { SectionHeader } from '../../components/UI/index';

const team = [
  { name: 'Dr. Aryan Sharma', role: 'Lead AI Researcher', emoji: '👨‍🔬' },
  { name: 'Dr. Priya Verma', role: 'Radiologist Advisor', emoji: '👩‍⚕️' },
  { name: 'Rahul Gupta', role: 'ML Engineer', emoji: '👨‍💻' },
  { name: 'Sneha Patel', role: 'Backend Developer', emoji: '👩‍💻' },
];

const tech = [
  { label: 'AI/ML', items: ['Python', 'TensorFlow', 'PyTorch', 'Keras', 'OpenCV'] },
  { label: 'Frontend', items: ['React', 'Vite', 'Tailwind CSS', 'Recharts'] },
  { label: 'Backend', items: ['Node.js', 'Express', 'MongoDB', 'JWT', 'Multer'] },
  { label: 'Infrastructure', items: ['Docker', 'NGINX', 'REST API', 'Swagger'] },
];

export default function About() {
  return (
    <div className="bg-[#030712]">
      {/* Hero */}
      <section className="section grid-bg">
        <div className="container text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold mb-8 uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-teal-400"></span>
            About XrayAI
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-white font-display mb-6">
            Making AI Healthcare<br /><span className="text-gradient">Accessible to All</span>
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed">
            XrayAI was built with a single mission — to democratize medical imaging and help doctors detect diseases earlier, faster, and more accurately using the power of artificial intelligence.
          </p>
        </div>
      </section>

      {/* Problem Statement */}
      <section className="section-alt">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <span className="badge-teal mb-4 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current"></span>The Problem</span>
              <h2 className="text-3xl font-bold text-white font-display mb-5">Early Detection Saves Lives</h2>
              <p className="text-slate-400 leading-relaxed mb-4">
                Every year, millions of patients suffer from delayed or missed diagnoses because radiologists are overworked, understaffed, or simply unavailable in remote areas.
              </p>
              <p className="text-slate-400 leading-relaxed mb-4">
                Diseases like pneumonia, tuberculosis, and early-stage cancers are highly treatable when detected early — but often go unnoticed until it's too late.
              </p>
              <p className="text-slate-400 leading-relaxed">
                XrayAI uses deep learning models trained on over 12,000 annotated X-ray images to assist doctors and provide patients with instant preliminary analysis.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { v: '94.3%', l: 'Detection Accuracy' },
                { v: '< 3s', l: 'Analysis Speed' },
                { v: '12K+', l: 'Training Images' },
                { v: '8+', l: 'Disease Types' },
              ].map(s => (
                <div key={s.l} className="card p-6 text-center">
                  <p className="text-3xl font-bold text-teal-400 font-display mb-1">{s.v}</p>
                  <p className="text-slate-500 text-sm">{s.l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="section">
        <div className="container">
          <SectionHeader badge="Our Mission" title="What We Stand For" subtitle="Three core principles guide everything we build." />
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: '🎯', title: 'Accuracy First', desc: 'We benchmark our models against clinical standards and continuously improve performance through active learning.' },
              { icon: '🌍', title: 'Universal Access', desc: 'Quality healthcare AI should not be limited to wealthy hospitals. We aim to make it available to clinics worldwide.' },
              { icon: '🤝', title: 'Doctor Partnership', desc: 'AI is a tool, not a replacement. We build systems that augment doctor capabilities, not replace human judgment.' },
            ].map(m => (
              <div key={m.title} className="card-hover p-8 text-center">
                <div className="text-4xl mb-4">{m.icon}</div>
                <h3 className="text-white font-bold text-lg mb-3 font-display">{m.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="section-alt">
        <div className="container">
          <SectionHeader badge="Technology" title="Built With Modern Tech" subtitle="Our platform uses industry-leading tools for reliability and performance." />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {tech.map(t => (
              <div key={t.label} className="card p-6">
                <p className="text-xs font-bold text-teal-400 uppercase tracking-widest mb-4">{t.label}</p>
                <ul className="space-y-2">
                  {t.items.map(i => (
                    <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 flex-shrink-0"></span>
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="section">
        <div className="container">
          <SectionHeader badge="Our Team" title="The People Behind XrayAI" subtitle="A team of AI researchers, doctors, and engineers working together." />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {team.map(m => (
              <div key={m.name} className="card-hover p-6 text-center">
                <div className="text-5xl mb-4">{m.emoji}</div>
                <p className="text-white font-semibold">{m.name}</p>
                <p className="text-teal-400 text-xs mt-1">{m.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
