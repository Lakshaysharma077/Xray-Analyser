import { SectionHeader } from '../../components/UI/index';

const steps = [
  { n: '01', icon: '📤', title: 'Upload Chest X-ray Image', desc: 'User uploads a JPEG or PNG chest X-ray image through the secure upload portal. The AI specializes in detecting COVID-19, Pneumonia, Lung Opacity, and Normal patterns.', detail: 'Max file size: 10MB • Formats: JPEG, PNG, WebP' },
  { n: '02', icon: '🔐', title: 'Secure Transmission', desc: 'Image is encrypted using TLS 1.3 and securely transmitted to our backend servers. Your data is never shared with third parties.', detail: 'AES-256 encryption • Zero-knowledge storage' },
  { n: '03', icon: '🤖', title: 'AI Image Processing', desc: 'Our Python ML model pre-processes the image: normalization, contrast enhancement, and noise reduction for optimal analysis.', detail: 'OpenCV preprocessing • 224×224 resolution' },
  { n: '04', icon: '🧠', title: 'Deep Learning Analysis', desc: 'A Convolutional Neural Network (CNN) analyzes the processed image across multiple layers to detect abnormal patterns.', detail: 'DenseNet-121 architecture • Trained on 21K images' },
  { n: '05', icon: '🎯', title: 'Disease Detection', desc: 'The AI classifies the X-ray into COVID-19, Pneumonia, Lung Opacity, or Normal with per-class confidence scores and severity levels.', detail: '4 disease categories • Grad-CAM highlighting' },
  { n: '06', icon: '🔴', title: 'Region Highlighting', desc: 'Infected or abnormal regions are highlighted with bounding boxes directly on the X-ray image for clear visualization.', detail: 'Grad-CAM visualization • Bounding box overlay' },
  { n: '07', icon: '📋', title: 'Report Generation', desc: 'A comprehensive report is auto-generated with findings, recommendations, confidence scores, and suggested next steps.', detail: 'PDF export • Downloadable report' },
  { n: '08', icon: '💾', title: 'Secure Storage', desc: 'Report is saved to the user\'s encrypted account history for future reference and doctor consultation.', detail: 'Permanent storage • Access anytime' },
];

export default function HowItWorks() {
  return (
    <div className="bg-[#030712]">
      {/* Hero */}
      <section className="section grid-bg">
        <div className="container text-center">
          <span className="badge-teal mb-6 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current"></span>Workflow</span>
          <h1 className="text-4xl md:text-6xl font-bold text-white font-display mb-6">How XrayAI <span className="text-gradient">Works</span></h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">From upload to report in under 3 seconds. Here's exactly how our AI processes your X-ray images.</p>
        </div>
      </section>

      {/* Flow Diagram */}
      <section className="section-alt">
        <div className="container max-w-4xl">
          <SectionHeader badge="Step by Step" title="Complete Workflow" subtitle="8 steps from image upload to final report generation." />
          <div className="space-y-4">
            {steps.map((step, i) => (
              <div key={step.n} className="flex gap-6 items-start group">
                <div className="flex flex-col items-center flex-shrink-0">
                  <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-xl group-hover:border-teal-500/60 transition-colors">
                    {step.icon}
                  </div>
                  {i < steps.length - 1 && <div className="w-px h-8 bg-teal-500/20 mt-2"></div>}
                </div>
                <div className="card-hover p-5 flex-1 mb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-teal-500 font-bold">{step.n}</span>
                        <h3 className="text-white font-bold font-display">{step.title}</h3>
                      </div>
                      <p className="text-slate-400 text-sm leading-relaxed">{step.desc}</p>
                    </div>
                    <span className="badge-teal text-xs flex-shrink-0 hidden md:inline-flex">{step.detail}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Visual Flow */}
      <section className="section">
        <div className="container">
          <SectionHeader badge="Visual Summary" title="At a Glance" subtitle="The complete pipeline from upload to diagnosis." />
          <div className="flex flex-wrap justify-center items-center gap-3">
            {['Upload X-ray', 'Encrypt & Send', 'Preprocess', 'AI Analysis', 'Disease Detection', 'Highlight Regions', 'Generate Report', 'Save to History'].map((s, i) => (
              <div key={s} className="flex items-center gap-3">
                <div className="card px-4 py-2.5 text-sm font-medium text-teal-300">{s}</div>
                {i < 7 && <span className="text-teal-500/40 text-lg">→</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Python ML Note */}
      <section className="section-alt">
        <div className="container max-w-3xl">
          <div className="card p-8 border-teal-500/20">
            <h2 className="text-2xl font-bold text-white font-display mb-4">🐍 Python ML Integration</h2>
            <p className="text-slate-400 leading-relaxed mb-4">The AI analysis is powered by a Python machine learning service running separately from the Node.js backend. The Node.js backend communicates with the Python service via REST API calls.</p>
            <div className="bg-[#030712] rounded-xl p-4 font-mono text-xs text-teal-300 border border-teal-500/20">
              <p className="text-slate-500 mb-2"># Python ML Model Flow</p>
              <p>POST /api/xray/upload → Node.js</p>
              <p>         ↓ calls</p>
              <p>POST http://ml-service:8000/analyze → Python FastAPI</p>
              <p>         ↓ returns</p>
              <p>{'{ disease, confidence, regions, recommendations }'}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
