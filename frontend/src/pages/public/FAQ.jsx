import { useState } from 'react';
import { SectionHeader } from '../../components/UI/index';

const faqs = [
  { q: 'How accurate is the AI system?', a: 'Our model achieves approximately 94.3% overall accuracy on our test dataset of 12,000 X-ray images. Accuracy varies by disease type — fracture detection reaches 96.5% while disc herniation is 87.6%. We continuously improve the model with new training data.' },
  { q: 'Is my X-ray data safe and private?', a: 'Yes. All uploaded images are encrypted using AES-256 encryption at rest and TLS 1.3 in transit. Your reports are private and only accessible to you. We never share your data with third parties. Full details in our Privacy Policy.' },
  { q: 'Can I download my analysis report?', a: 'Yes. After analysis is complete, you can download your full report as a PDF from the Reports page in your dashboard. Reports include diagnosis, confidence score, findings, recommendations, and the highlighted X-ray image.' },
  { q: 'Which body parts can be analyzed?', a: 'Currently we support: Chest (pneumonia, effusion, cardiomegaly), Hand & Wrist (fractures), Knee (osteoarthritis), Spine/Lumbar (disc herniation, scoliosis), and Skull. We are continuously adding more body parts and disease categories.' },
  { q: 'How long does the analysis take?', a: 'Our AI processes X-ray images in approximately 2-4 seconds. After uploading, you will receive a notification when your analysis is complete. You can then view the full report in your dashboard.' },
  { q: 'Can this replace a doctor\'s diagnosis?', a: 'No. XrayAI is an AI-assisted decision support tool and is NOT a replacement for professional medical diagnosis. Always consult a licensed radiologist or physician for final medical decisions. Our system is designed to assist, not replace, doctors.' },
  { q: 'What image formats are supported?', a: 'We support JPEG, PNG, and WebP image formats. Maximum file size is 10MB. For best results, upload high-resolution X-ray images with good contrast. DICOM format support is coming soon.' },
  { q: 'Is there a free plan?', a: 'Yes! You can create a free account and analyze up to 5 X-ray images per month. For unlimited analyses, premium features, and priority support, check our Pro plan.' },
  { q: 'Can doctors use this platform?', a: 'Absolutely. We have a dedicated Doctor role with features like bulk upload, patient management, report sharing, and doctor review capabilities. Register as a Doctor to access these features.' },
  { q: 'How do I report an incorrect prediction?', a: 'In every report, there is a "Report Issue" button. Click it to submit feedback about incorrect predictions. Your feedback helps us improve the AI model. You can also contact us directly via the Contact page.' },
];

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`card transition-all duration-200 ${open ? 'border-teal-500/30' : ''}`}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-5 text-left">
        <span className="font-semibold text-white pr-4 text-sm md:text-base">{q}</span>
        <span className={`text-teal-400 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-45' : ''}`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </span>
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-teal-500/10 animate-fade-in">
          <p className="text-slate-400 text-sm leading-relaxed pt-4">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function FAQ() {
  return (
    <div className="bg-[#030712]">
      <section className="section grid-bg">
        <div className="container text-center">
          <span className="badge-teal mb-6 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current"></span>FAQ</span>
          <h1 className="text-4xl md:text-6xl font-bold text-white font-display mb-6">Frequently Asked <span className="text-gradient">Questions</span></h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">Everything you need to know about XrayAI. Can't find the answer? Contact us anytime.</p>
        </div>
      </section>

      <section className="section">
        <div className="container max-w-3xl">
          <div className="space-y-3">
            {faqs.map(f => <FaqItem key={f.q} q={f.q} a={f.a} />)}
          </div>

          <div className="mt-12 rounded-2xl p-8 text-center border border-teal-500/20 bg-teal-500/5">
            <p className="text-white font-semibold text-lg mb-2">Still have questions?</p>
            <p className="text-slate-400 text-sm mb-5">Our team is here to help. Send us a message and we'll get back to you soon.</p>
            <a href="/contact" className="btn-primary inline-flex justify-center px-6">Contact Us →</a>
          </div>
        </div>
      </section>
    </div>
  );
}
