import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { xrayAPI } from '../../utils/api';
import { LoadingSpinner, StatusBadge, SeverityBadge } from '../../components/UI/index';
import { format } from 'date-fns';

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
      // 1. Draw Original Image with Bounding Boxes
      if (originalCanvasRef.current) {
        const canvas = originalCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          if (report.prediction?.infectedRegions?.length > 0) {
            report.prediction.infectedRegions.forEach(region => {
              ctx.strokeStyle = '#14d9c4';
              ctx.lineWidth = 3;
              ctx.strokeRect(region.x, region.y, region.width, region.height);
              ctx.fillStyle = 'rgba(20,217,196,0.15)';
              ctx.fillRect(region.x, region.y, region.width, region.height);
              ctx.fillStyle = '#14d9c4';
              ctx.font = 'bold 14px DM Sans';
              ctx.fillText(`${region.label} ${region.confidence}%`, region.x + 4, region.y - 6);
            });
          }
        };
        img.src = report.originalImage;
      }

      // 2. Draw ML Heatmap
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
          <p className="text-slate-400 text-sm">Our deep learning model is processing your X-ray. This usually takes 3-5 seconds.</p>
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
                  <h1 className="text-2xl font-bold text-white font-display capitalize">{report.bodyPart} X-ray Analysis</h1>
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

          {/* 1. Header & Diagnosis Summary */}
          <div className="grid lg:grid-cols-[1fr_2fr] gap-6">
            <div className="card p-6 border-teal-500/30 bg-gradient-to-br from-teal-500/10 to-teal-500/5">
              <p className="text-[10px] font-bold text-teal-400 uppercase tracking-widest mb-3">AI Diagnostic Result</p>
              <div className="flex items-center justify-between mb-3">
                <p className="text-3xl font-bold text-white font-display leading-tight">{p.disease}</p>
                <div className="flex flex-col items-end gap-2">
                  <SeverityBadge severity={p.severity} />
                  <span className="text-teal-400 text-sm font-bold">{p.confidence}% AI Confidence</span>
                </div>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                <div className="h-full bg-teal-400 rounded-full" style={{ width: `${p.confidence}%` }}></div>
              </div>
              <p className="text-[10px] text-slate-500 italic">Analyzed by: {report.aiModel} (Deep DenseNet-121)</p>
            </div>
            
            <div className="card p-6 flex flex-col justify-center">
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Body Part</p>
                  <p className="text-white font-semibold uppercase">{report.bodyPart}</p>
                </div>
                <div className="w-px h-10 bg-slate-800"></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Status</p>
                  <StatusBadge status={report.status} />
                </div>
                <div className="w-px h-10 bg-slate-800"></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Analysis Speed</p>
                  <p className="text-white font-semibold">⚡ {report.processingTime}ms</p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Side-by-Side Analysis (Original Left, Highlighted Right) */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-4 bg-slate-950/40">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">📷 1. Original Radiology</p>
                <span className="text-[10px] text-slate-600 bg-slate-800 px-2 py-0.5 rounded">Raw Image + Bounding Boxes</span>
              </div>
              <div className="relative scan-container rounded-2xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center">
                <canvas ref={originalCanvasRef} className="max-w-full max-h-full object-contain" />
                <div className="scan-line"></div>
              </div>
            </div>

            <div className="card p-4 border-teal-500/20 bg-teal-500/5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold text-teal-400 uppercase tracking-widest">🤖 2. AI Highlighted Output</p>
                <span className="text-[10px] text-teal-400/60 bg-teal-400/10 px-2 py-0.5 rounded">ML Generated Grad-CAM Heatmap</span>
              </div>
              <div className="relative scan-container rounded-2xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center">
                {p.heatmap ? (
                  <canvas ref={heatmapCanvasRef} className="max-w-full max-h-full object-contain" />
                ) : (
                  <div className="text-center p-10">
                    <p className="text-3xl mb-2 opacity-20">🩻</p>
                    <p className="text-slate-600 text-xs italic">Processing Heatmap Visualization...</p>
                  </div>
                )}
                <div className="scan-line"></div>
              </div>
            </div>
          </div>

          {/* 3. Detailed Findings & Recommendations */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-6">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">🩺 AI Observations & Findings</p>
              <ul className="space-y-3">
                {p.findings?.map((f, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-1.5 flex-shrink-0"></span>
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
                    <span className="text-teal-400 font-bold">🗹</span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="card p-5 border-amber-500/20 bg-amber-500/5">
            <p className="text-amber-400 text-sm font-semibold mb-1">⚠️ Important Medical Disclaimer</p>
            <p className="text-slate-400 text-xs leading-relaxed">This AI analysis is for informational purposes only and does not constitute a medical diagnosis. Please consult a qualified radiologist or physician to review these results and make any medical decisions. AI confidence scores indicate model certainty, not clinical certainty.</p>
          </div>
        </>
      )}

      {/* Failed */}
      {report.status === 'failed' && (
        <div className="card p-12 text-center border-red-500/20">
          <p className="text-4xl mb-3">❌</p>
          <h2 className="text-xl font-bold text-white font-display mb-2">Analysis Failed</h2>
          <p className="text-slate-400 text-sm mb-5">The AI could not process this image. Please try uploading a clearer X-ray.</p>
          <Link to="/upload" className="btn-primary inline-flex">Try Again →</Link>
        </div>
      )}
    </div>
  );
}
