import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { xrayAPI } from '../../utils/api';
import { LoadingSpinner, StatusBadge, SeverityBadge } from '../../components/UI/index';
import { format } from 'date-fns';

/* Color map for disease labels */
const DISEASE_COLORS = {
  'COVID-19':         { bg: 'rgba(248,113,113,0.10)', border: 'rgba(248,113,113,0.3)', text: '#f87171', glow: 'rgba(248,113,113,0.15)' },
  'Pneumonia':        { bg: 'rgba(251,191,36,0.10)',  border: 'rgba(251,191,36,0.3)',  text: '#fbbf24', glow: 'rgba(251,191,36,0.15)' },
  'Lung Opacity':     { bg: 'rgba(168,85,247,0.10)',  border: 'rgba(168,85,247,0.3)',  text: '#a855f7', glow: 'rgba(168,85,247,0.15)' },
  'Normal':           { bg: 'rgba(52,211,153,0.10)',   border: 'rgba(52,211,153,0.3)',  text: '#34d399', glow: 'rgba(52,211,153,0.15)' },
};
const DEFAULT_COLOR = { bg: 'rgba(20,217,196,0.10)', border: 'rgba(20,217,196,0.3)', text: '#14d9c4', glow: 'rgba(20,217,196,0.15)' };

function getColor(disease) {
  return DISEASE_COLORS[disease] || DEFAULT_COLOR;
}

/* Per-class confidence bar */
function ScoreBar({ label, score, isTop }) {
  const c = getColor(label);
  return (
    <div className={`flex items-center gap-3 p-2.5 rounded-xl transition-all ${isTop ? 'ring-1' : ''}`}
      style={{ background: isTop ? c.bg : 'transparent', borderColor: isTop ? c.border : 'transparent', ringColor: isTop ? c.border : 'transparent' }}>
      <span className="text-xs font-semibold w-28 truncate" style={{ color: isTop ? c.text : 'rgba(255,255,255,0.5)' }}>
        {label}
      </span>
      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: c.text, opacity: isTop ? 1 : 0.5 }} />
      </div>
      <span className="text-xs font-bold w-14 text-right" style={{ color: isTop ? c.text : 'rgba(255,255,255,0.4)' }}>
        {score}%
      </span>
    </div>
  );
}

export default function ReportDetail() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const originalCanvasRef = useRef();
  const heatmapCanvasRef = useRef();
  const intervalRef = useRef();

  const fetchReport = async () => {
    try {
      const { data } = await xrayAPI.getReport(id);
      setReport(data.data);
      if (data.data.status === 'completed' || data.data.status === 'failed') {
        clearInterval(intervalRef.current);
        setPolling(false);
      }
    } catch {}
  };

  useEffect(() => {
    fetchReport().finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (report?.status === 'processing') {
      setPolling(true);
      intervalRef.current = setInterval(fetchReport, 3000);
    }
    return () => clearInterval(intervalRef.current);
  }, [report?.status]);

  useEffect(() => {
    if (report?.status === 'completed') {
      // Draw Original Image
      if (originalCanvasRef.current) {
        const canvas = originalCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
        };
        img.src = report.originalImage;
      }

      // Draw Grad-CAM Heatmap
      if (heatmapCanvasRef.current && report.prediction.heatmap) {
        const canvas = heatmapCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
        };
        img.src = report.prediction.heatmap;
      }
    }
  }, [report]);

  if (loading) return <LoadingSpinner size="lg" className="h-64" />;
  if (!report) return <div className="text-slate-400 text-center py-20">Report not found.</div>;

  const p = report.prediction;
  const dc = p ? getColor(p.disease) : DEFAULT_COLOR;

  // Parse allScores from the prediction — may be a Map or plain object
  const allScores = p?.allScores instanceof Map
    ? Object.fromEntries(p.allScores)
    : (p?.allScores || {});

  // Sort by score descending
  const sortedScores = Object.entries(allScores).sort(([, a], [, b]) => b - a);

  return (
    <div className="max-w-5xl space-y-6 animate-slide-up">
      {/* Back */}
      <div className="flex items-center gap-2 text-sm">
        <Link to="/reports" className="text-slate-500 hover:text-teal-400 transition-colors">Reports</Link>
        <span className="text-slate-700">/</span>
        <span className="text-slate-300 font-mono">{report.reportId}</span>
      </div>

      {/* Processing State */}
      {report.status === 'processing' && (
        <div className="card p-12 text-center border-teal-500/30">
          <div className="w-16 h-16 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-xl font-bold text-white font-display mb-2">AI Analysis in Progress...</h2>
          <p className="text-slate-400 text-sm">Our DenseNet-121 model is analyzing your X-ray for COVID-19, Pneumonia, Lung Opacity, and Normal patterns.</p>
          <div className="flex justify-center gap-1 mt-4">
            {[0, 1, 2].map(i => <span key={i} className="w-2 h-2 rounded-full bg-teal-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }}></span>)}
          </div>
        </div>
      )}

      {/* Completed Report */}
      {report.status === 'completed' && p && (
        <>
          {/* Header Card */}
          <div className="card p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-2xl font-bold text-white font-display">Chest X-ray Analysis</h1>
                  <StatusBadge status={report.status} />
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono text-sm text-teal-400 bg-teal-500/10 px-3 py-1 rounded-lg">{report.reportId}</span>
                  <span className="text-slate-500 text-sm">{format(new Date(report.createdAt), 'MMMM d, yyyy, h:mm a')}</span>
                  {report.processingTime && <span className="text-slate-500 text-sm">⚡ {report.processingTime}ms</span>}
                </div>
              </div>
              <button onClick={() => window.print()} className="btn-outline text-sm self-start">📄 Download PDF</button>
            </div>
          </div>

          {/* 1. Diagnosis Summary + Class Scores */}
          <div className="grid lg:grid-cols-[1fr_1.5fr] gap-6">
            {/* Diagnosis Card */}
            <div className="card p-6" style={{ borderColor: dc.border, background: `linear-gradient(135deg, ${dc.bg}, transparent)` }}>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: dc.text }}>AI Diagnostic Result</p>
              <p className="text-3xl font-bold text-white font-display leading-tight mb-2">{p.disease}</p>
              <div className="flex items-center gap-3 mb-3">
                <SeverityBadge severity={p.severity} />
                <span className="text-sm font-bold" style={{ color: dc.text }}>{p.confidence}% Confidence</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-4">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p.confidence}%`, background: dc.text }}></div>
              </div>
              <p className="text-[10px] text-slate-500 italic">Analyzed by: {report.aiModel} (DenseNet-121 + Grad-CAM)</p>
            </div>

            {/* All Class Scores */}
            <div className="card p-6">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">📊 Per-Class Confidence Breakdown</p>
              {sortedScores.length > 0 ? (
                <div className="space-y-1.5">
                  {sortedScores.map(([label, score], idx) => (
                    <ScoreBar key={label} label={label} score={score} isTop={idx === 0} />
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Disease</p>
                    <p className="text-white font-semibold">{p.disease}</p>
                  </div>
                  <div className="w-px h-10 bg-slate-800"></div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Confidence</p>
                    <p className="font-semibold" style={{ color: dc.text }}>{p.confidence}%</p>
                  </div>
                  <div className="w-px h-10 bg-slate-800"></div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Speed</p>
                    <p className="text-white font-semibold">⚡ {report.processingTime}ms</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Side-by-Side: Original + Grad-CAM Heatmap */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-4 bg-slate-950/40">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">📷 Original Radiology</p>
                <span className="text-[10px] text-slate-600 bg-slate-800 px-2 py-0.5 rounded">Raw X-ray Image</span>
              </div>
              <div className="relative scan-container rounded-2xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center">
                <canvas ref={originalCanvasRef} className="max-w-full max-h-full object-contain" />
                <div className="scan-line"></div>
              </div>
            </div>

            <div className="card p-4" style={{ borderColor: dc.border, background: dc.bg }}>
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: dc.text }}>🔥 Grad-CAM Heatmap</p>
                <span className="text-[10px] px-2 py-0.5 rounded" style={{ color: dc.text, background: `${dc.text}15` }}>AI Region Highlighting</span>
              </div>
              <div className="relative scan-container rounded-2xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center">
                {p.heatmap ? (
                  <canvas ref={heatmapCanvasRef} className="max-w-full max-h-full object-contain" />
                ) : (
                  <div className="text-center p-10">
                    <p className="text-3xl mb-2 opacity-20">🩻</p>
                    <p className="text-slate-600 text-xs italic">Heatmap not available for this scan</p>
                  </div>
                )}
                <div className="scan-line"></div>
              </div>
              {p.heatmap && (
                <p className="text-[10px] text-center mt-3 italic" style={{ color: `${dc.text}80` }}>
                  Warmer colors (red/yellow) indicate regions the AI model focused on for its {p.disease} prediction
                </p>
              )}
            </div>
          </div>

          {/* 3. Detailed Findings & Recommendations */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-6">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">🩺 AI Observations & Findings</p>
              <ul className="space-y-3">
                {p.findings?.map((f, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: dc.text }}></span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card p-6">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">✅ Clinician Recommendations</p>
              <ul className="space-y-3">
                {p.recommendations?.map((r, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                    <span className="font-bold" style={{ color: dc.text }}>🗹</span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="card p-5 border-amber-500/20 bg-amber-500/5">
            <p className="text-amber-400 text-sm font-semibold mb-1">⚠️ Important Medical Disclaimer</p>
            <p className="text-slate-400 text-xs leading-relaxed">This AI analysis is for informational purposes only and does not constitute a medical diagnosis. The Grad-CAM heatmap shows regions the AI model focused on, which may not correspond exactly to pathological findings. Please consult a qualified radiologist or physician to review these results and make any medical decisions.</p>
          </div>
        </>
      )}

      {/* Failed */}
      {report.status === 'failed' && (
        <div className="card p-12 text-center border-red-500/20">
          <p className="text-4xl mb-3">❌</p>
          <h2 className="text-xl font-bold text-white font-display mb-2">Analysis Rejection</h2>
          <p className="text-slate-400 text-sm mb-5">
            {report.failureReason || "The AI model could not process this image. Please ensure you've uploaded a valid chest X-ray and that the ML service is active."}
          </p>
          <Link to="/upload" className="btn-primary inline-flex">Try Again →</Link>
        </div>
      )}
    </div>
  );
}
