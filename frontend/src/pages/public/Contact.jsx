import { useState } from 'react';
import { contactAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const subjects = ['General Inquiry', 'Technical Support', 'Medical Collaboration', 'Feedback', 'Partnership', 'Other'];

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await contactAPI.submit(form);
      setSubmitted(true);
      toast.success('Message sent successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#030712]">
      <section className="section grid-bg">
        <div className="container text-center">
          <span className="badge-teal mb-6 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current"></span>Contact</span>
          <h1 className="text-4xl md:text-6xl font-bold text-white font-display mb-6">Get in <span className="text-gradient">Touch</span></h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">Have questions or need support? We'd love to hear from you. Our team responds within 24 hours.</p>
        </div>
      </section>

      <section className="section">
        <div className="container max-w-5xl">
          <div className="grid md:grid-cols-5 gap-10">
            {/* Contact Info */}
            <div className="md:col-span-2 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white font-display mb-6">Contact Information</h2>
                {[
                  { icon: '📧', label: 'Email', value: 'support@xrayai.com' },
                  { icon: '📞', label: 'Phone', value: '+91 (800) 123-4567' },
                  { icon: '🏢', label: 'Office', value: 'Tech Park, Bangalore, India 560001' },
                  { icon: '⏰', label: 'Hours', value: 'Mon–Fri, 9 AM – 6 PM IST' },
                ].map(c => (
                  <div key={c.label} className="flex items-start gap-4 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-lg flex-shrink-0">{c.icon}</div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">{c.label}</p>
                      <p className="text-slate-200 text-sm mt-0.5">{c.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="card p-5 border-teal-500/20 bg-teal-500/5">
                <p className="text-teal-400 font-semibold text-sm mb-2">🩺 Medical Professionals</p>
                <p className="text-slate-400 text-xs leading-relaxed">For hospital integrations, bulk licensing, or clinical partnership inquiries, please mention "Medical Partnership" in your subject line.</p>
              </div>
            </div>

            {/* Contact Form */}
            <div className="md:col-span-3">
              {submitted ? (
                <div className="card p-12 text-center border-teal-500/30">
                  <div className="text-5xl mb-4">✅</div>
                  <h2 className="text-2xl font-bold text-white font-display mb-3">Message Sent!</h2>
                  <p className="text-slate-400 mb-2">Your message has been submitted successfully.</p>
                  <p className="text-teal-400 font-medium">Our team will contact you within 24 hours.</p>
                  <button onClick={() => { setSubmitted(false); setForm({ name: '', email: '', phone: '', subject: '', message: '' }); }} className="btn-outline mt-6 mx-auto">Send Another</button>
                </div>
              ) : (
                <div className="card p-8">
                  <h2 className="text-xl font-bold text-white font-display mb-6">Send Us a Message</h2>
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="label">Your Name *</label>
                        <input className="input" placeholder="John Doe" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                      </div>
                      <div>
                        <label className="label">Email Address *</label>
                        <input type="email" className="input" placeholder="john@email.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="label">Phone (Optional)</label>
                        <input className="input" placeholder="+91 99999 99999" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                      </div>
                      <div>
                        <label className="label">Subject *</label>
                        <select className="input" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required>
                          <option value="">Select subject</option>
                          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="label">Message *</label>
                      <textarea className="input min-h-32 resize-none" placeholder="Describe your query in detail..." value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required />
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3">
                      {loading ? <><span className="w-4 h-4 border-2 border-gray-800/30 border-t-gray-900 rounded-full animate-spin"></span>Sending...</> : 'Send Message →'}
                    </button>
                    <p className="text-xs text-slate-600 text-center">By submitting this form, you agree to our Privacy Policy.</p>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
