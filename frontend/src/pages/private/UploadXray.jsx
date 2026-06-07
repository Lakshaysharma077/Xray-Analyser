import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { xrayAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function UploadXray() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [notes, setNotes] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef();
  const navigate = useNavigate();

  const handleFile = (f) => {
    if (!f) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(f.type)) return toast.error('Only JPEG, PNG, and WebP images are allowed.');
    if (f.size > 10 * 1024 * 1024) return toast.error('File size must be under 10MB.');
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select an X-ray image first.');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('xray', file);
      fd.append('bodyPart', 'chest');
      fd.append('patientNotes', notes);
      const { data } = await xrayAPI.upload(fd, setProgress);
      toast.success('X-ray uploaded! AI analysis in progress...');
      navigate(`/reports/${data.data.reportId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed. Try again.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="max-w-3xl space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Upload Chest X-ray</h1>
        <p className="text-slate-500 text-sm mt-1">Upload a chest X-ray image for AI-powered detection of <span className="text-teal-400 font-medium">COVID-19</span>, <span className="text-amber-400 font-medium">Pneumonia</span>, <span className="text-purple-400 font-medium">Lung Opacity</span>, or <span className="text-green-400 font-medium">Normal</span> classification.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Upload Zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !file && fileRef.current.click()}
          className={`relative border-2 border-dashed rounded-2xl transition-all duration-300 cursor-pointer ${dragging ? 'border-teal-500 bg-teal-500/10' : preview ? 'border-teal-500/40 bg-[#0a0f1e]' : 'border-slate-700 hover:border-teal-500/50 hover:bg-teal-500/5 bg-[#0a0f1e]'}`}
        >
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => handleFile(e.target.files[0])} />

          {preview ? (
            <div className="relative p-4">
              <img src={preview} alt="X-ray preview" className="w-full max-h-72 object-contain rounded-xl" />
              {/* Scan line effect */}
              <div className="absolute inset-4 overflow-hidden rounded-xl pointer-events-none">
                <div className="scan-line"></div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🩻</span>
                  <div>
                    <p className="text-sm font-medium text-white">{file?.name}</p>
                    <p className="text-xs text-slate-500">{(file?.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>
                <button type="button" onClick={e => { e.stopPropagation(); setFile(null); setPreview(null); }} className="btn-danger text-xs py-1.5 px-3">Remove</button>
              </div>
            </div>
          ) : (
            <div className="p-16 text-center">
              <div className="text-5xl mb-4">🫁</div>
              <p className="text-white font-semibold mb-1">Drop your chest X-ray here</p>
              <p className="text-slate-500 text-sm mb-4">or click to browse files</p>
              <div className="flex flex-wrap justify-center gap-2">
                {['JPEG', 'PNG', 'WebP', 'Max 10MB'].map(t => <span key={t} className="badge-gray text-xs">{t}</span>)}
              </div>
            </div>
          )}
        </div>

        {/* Detected Classes Info */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'COVID-19', color: 'text-red-400 border-red-500/30 bg-red-500/5', icon: '🦠' },
            { label: 'Pneumonia', color: 'text-amber-400 border-amber-500/30 bg-amber-500/5', icon: '🫁' },
            { label: 'Lung Opacity', color: 'text-purple-400 border-purple-500/30 bg-purple-500/5', icon: '💨' },
            { label: 'Normal', color: 'text-green-400 border-green-500/30 bg-green-500/5', icon: '✅' },
          ].map(c => (
            <div key={c.label} className={`p-3 rounded-xl border text-center ${c.color}`}>
              <div className="text-lg mb-1">{c.icon}</div>
              <p className="text-xs font-semibold">{c.label}</p>
            </div>
          ))}
        </div>

        {/* Notes */}
        <div>
          <label className="label">Patient Notes (Optional)</label>
          <textarea className="input resize-none h-24" placeholder="Describe symptoms, medical history, or any relevant notes..." value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        {/* Progress */}
        {uploading && (
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1.5">
              <span>{progress < 100 ? 'Uploading...' : 'AI Processing...'}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
        )}

        <button type="submit" disabled={!file || uploading} className="btn-primary w-full justify-center py-3.5 text-base">
          {uploading ? (
            <><span className="w-4 h-4 border-2 border-gray-800/30 border-t-gray-900 rounded-full animate-spin"></span>Analyzing X-ray...</>
          ) : '🤖 Analyze with AI →'}
        </button>
      </form>

      {/* Info boxes */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: '⚡', t: 'Fast', d: 'Results in ~3 seconds' },
          { icon: '🔒', t: 'Secure', d: 'AES-256 encrypted' },
          { icon: '🎯', t: 'AI Powered', d: 'DenseNet-121 + Grad-CAM' },
        ].map(i => (
          <div key={i.t} className="card p-4 text-center">
            <div className="text-2xl mb-1">{i.icon}</div>
            <p className="text-xs font-semibold text-white">{i.t}</p>
            <p className="text-xs text-slate-500">{i.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
