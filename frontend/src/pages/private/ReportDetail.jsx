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
  const canvasRef = useRef();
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
    if (report?.status === 'completed' && canvasRef.current && report?.prediction?.infectedRegions?.length > 0) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        // Draw bounding boxes
        report.prediction.infectedRegions.forEach(region => {
          ctx.strokeStyle = '#14d9c4';
          ctx.lineWidth = 3;
          ctx.strokeRect(region.x, region.y, region.width, region.height);
          ctx.fillStyle = 'rgba(20,217,196,0.15)';
          ctx.fillRect(region.x, region.y, region.width, region.height);
          // Label
          ctx.fillStyle = '#14d9c4';
          ctx.font = 'bold 14px DM Sans';
          ctx.fillText(`${region.label} ${region.confidence}%`, region.x + 4, region.y - 6);
        });
      };
      img.src = report.originalImage;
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

          <div className="grid lg:grid-cols-2 gap-6">
            {/* X-ray Image */}
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">X-ray Image {p.infectedRegions?.length > 0 ? '— Regions Highlighted' : ''}</p>
              <div className="relative scan-container rounded-xl overflow-hidden bg-black">
                {p.infectedRegions?.length > 0 ? (
                  <canvas ref={canvasRef} className="w-full rounded-xl" />
                ) : (
                  <div className="aspect-square flex items-center justify-center bg-[#0a0f1e] rounded-xl border border-teal-500/10">
                    <p className="text-slate-600 text-sm">Image Preview</p>
                  </div>
                )}
                <div className="scan-line"></div>
              </div>
            </div>

            {/* Diagnosis */}
            <div className="space-y-4">
              {/* Primary Result */}
              <div className="card p-5 border-teal-500/30 bg-gradient-to-br from-teal-500/10 to-cyan-500/5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Primary Diagnosis</p>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-2xl font-bold text-white font-display">{p.disease}</p>
                  <SeverityBadge severity={p.severity} />
                </div>
                <div className="mb-2">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">AI Confidence</span>
                    <span className="text-teal-400 font-bold">{p.confidence}%</span>
                  </div>
                  <div className="h-2.5 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full" style={{ width: `${p.confidence}%` }}></div>
                  </div>
                </div>
                <p className="text-xs text-slate-500">Analyzed by: {report.aiModel}</p>
              </div>

              {/* Findings */}
              <div className="card p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Key Findings</p>
                <ul className="space-y-2">
                  {p.findings?.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <span className="text-teal-400 mt-0.5 flex-shrink-0">•</span>{f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommendations */}
              <div className="card p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Recommendations</p>
                <ul className="space-y-2">
                  {p.recommendations?.map((r, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <span className="text-cyan-400 mt-0.5 flex-shrink-0">✓</span>{r}
                    </li>
                  ))}
                </ul>
              </div>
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
