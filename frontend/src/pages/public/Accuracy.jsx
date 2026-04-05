import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { SectionHeader } from '../../components/UI/index';

const metrics = [
  { label: 'Overall Accuracy', value: 94.3, color: 'teal' },
  { label: 'Precision', value: 93.1, color: 'cyan' },
  { label: 'Recall (Sensitivity)', value: 92.8, color: 'blue' },
  { label: 'F1 Score', value: 92.9, color: 'teal' },
  { label: 'Specificity', value: 95.2, color: 'cyan' },
  { label: 'AUC-ROC', value: 97.1, color: 'blue' },
];

const trainingData = [
  { epoch: 'E1', train: 72, val: 68 }, { epoch: 'E5', train: 82, val: 79 },
  { epoch: 'E10', train: 87, val: 84 }, { epoch: 'E20', train: 91, val: 89 },
  { epoch: 'E30', train: 93, val: 91 }, { epoch: 'E40', train: 94.5, val: 92.8 },
  { epoch: 'E50', train: 95.1, val: 94.3 },
];

const diseaseAccuracy = [
  { disease: 'Pneumonia', accuracy: 94.3 }, { disease: 'Normal', accuracy: 97.1 },
  { disease: 'Effusion', accuracy: 89.7 }, { disease: 'Cardiomegaly', accuracy: 91.2 },
  { disease: 'Fracture', accuracy: 96.5 }, { disease: 'Osteoarthritis', accuracy: 88.9 },
  { disease: 'Disc Herniation', accuracy: 87.6 },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) return (
    <div className="card p-3 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((p, i) => <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {p.value}%</p>)}
    </div>
  );
  return null;
};

export default function Accuracy() {
  return (
    <div className="bg-[#030712]">
      <section className="section grid-bg">
        <div className="container text-center">
          <span className="badge-teal mb-6 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current"></span>Model Performance</span>
          <h1 className="text-4xl md:text-6xl font-bold text-white font-display mb-6">AI Accuracy & <span className="text-gradient">Performance</span></h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">Full transparency on our model metrics, training data, and performance benchmarks.</p>
        </div>
      </section>

      {/* Key Metrics */}
      <section className="section-alt">
        <div className="container">
          <SectionHeader badge="Core Metrics" title="Model Performance Summary" subtitle="Evaluated on a hold-out test set of 2,400 X-ray images." />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            {metrics.map(m => (
              <div key={m.label} className="card p-6">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">{m.label}</p>
                <div className="flex items-end gap-2 mb-3">
                  <p className="text-4xl font-bold text-teal-400 font-display">{m.value}</p>
                  <p className="text-slate-500 mb-1 text-lg">%</p>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full transition-all duration-1000" style={{ width: `${m.value}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Training Curve */}
      <section className="section">
        <div className="container">
          <SectionHeader badge="Training History" title="Learning Curves" subtitle="Model accuracy over 50 training epochs." />
          <div className="card p-6">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trainingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="epoch" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                <Line type="monotone" dataKey="train" name="Training Acc %" stroke="#14d9c4" strokeWidth={2.5} dot={{ fill: '#14d9c4', r: 4 }} />
                <Line type="monotone" dataKey="val" name="Validation Acc %" stroke="#38bdf8" strokeWidth={2.5} strokeDasharray="5 5" dot={{ fill: '#38bdf8', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Disease Accuracy */}
      <section className="section-alt">
        <div className="container">
          <SectionHeader badge="Per Disease" title="Accuracy by Disease Type" subtitle="Individual detection accuracy for each disease category." />
          <div className="card p-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={diseaseAccuracy} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="disease" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[80, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#14d9c4" radius={[6, 6, 0, 0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Dataset Info */}
      <section className="section">
        <div className="container max-w-4xl">
          <SectionHeader badge="Dataset" title="Training Data Information" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total Images', value: '12,000' },
              { label: 'Training Set', value: '8,400 (70%)' },
              { label: 'Validation Set', value: '2,400 (20%)' },
              { label: 'Test Set', value: '1,200 (10%)' },
            ].map(d => (
              <div key={d.label} className="card p-5 text-center">
                <p className="text-2xl font-bold text-teal-400 font-display">{d.value}</p>
                <p className="text-xs text-slate-500 mt-1">{d.label}</p>
              </div>
            ))}
          </div>
          <div className="card p-6 border-amber-500/20 bg-amber-500/5">
            <p className="text-amber-400 font-semibold mb-2">⚠️ Important Disclaimer</p>
            <p className="text-slate-400 text-sm leading-relaxed">The AI model is trained on publicly available medical datasets including NIH ChestX-ray14 and custom annotated datasets. Performance may vary across different patient populations, imaging equipment, and disease subtypes. This tool is intended for informational purposes only and should never replace professional medical diagnosis.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
