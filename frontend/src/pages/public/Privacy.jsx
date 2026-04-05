export default function Privacy() {
  const sections = [
    { title: '1. Data We Collect', content: 'We collect the following information when you use XrayAI:\n\n• Account information: Name, email address, phone number\n• Uploaded medical images (X-rays)\n• Usage data: Pages visited, features used, timestamps\n• Device information: Browser type, IP address, operating system\n\nWe do NOT collect payment information directly (handled by payment processors).' },
    { title: '2. How We Use Your Data', content: 'Your data is used exclusively for:\n\n• Providing AI X-ray analysis services\n• Improving our machine learning models (anonymized only)\n• Sending analysis completion notifications\n• Technical support and bug resolution\n• Compliance with legal obligations\n\nWe NEVER sell your personal data or medical information to third parties.' },
    { title: '3. Medical Image Storage', content: 'All uploaded X-ray images are:\n\n• Encrypted at rest using AES-256 encryption\n• Transmitted over TLS 1.3 encrypted connections\n• Stored on secure, access-controlled servers\n• Accessible only to you (the account owner)\n• Retained for 2 years unless you request deletion\n\nYou can delete your images and reports at any time from your dashboard.' },
    { title: '4. Data Security', content: 'We implement industry-standard security measures:\n\n• End-to-end encryption for all transmissions\n• Regular security audits and penetration testing\n• Multi-factor authentication for staff access\n• HIPAA-compliant data handling procedures\n• Automated intrusion detection systems\n• Regular backups with encrypted storage' },
    { title: '5. Third-Party Services', content: 'We use trusted third-party services for:\n\n• Cloud hosting: AWS / Google Cloud (data processing agreements in place)\n• Email notifications: SendGrid (no medical data shared)\n• Analytics: Self-hosted, privacy-preserving only\n\nAll third-party providers are contractually bound to protect your data and comply with applicable privacy laws.' },
    { title: '6. Your Rights', content: 'You have the following rights regarding your data:\n\n• Access: Request a copy of all data we hold about you\n• Correction: Update inaccurate personal information\n• Deletion: Request permanent deletion of your account and data\n• Portability: Export your reports and data\n• Objection: Opt out of anonymized ML training data use\n\nContact privacy@xrayai.com to exercise any of these rights.' },
    { title: '7. Cookies', content: 'We use only essential cookies necessary for authentication and session management. We do not use tracking cookies, advertising cookies, or any third-party analytics cookies that compromise your privacy.' },
    { title: '8. Contact for Privacy Concerns', content: 'For privacy-related questions or concerns:\n\nEmail: privacy@xrayai.com\nAddress: XrayAI Healthcare Pvt. Ltd., Tech Park, Bangalore 560001, India\n\nWe will respond to all privacy requests within 72 hours.' },
  ];

  return (
    <div className="bg-[#030712]">
      <section className="section grid-bg">
        <div className="container text-center">
          <span className="badge-teal mb-6 inline-flex"><span className="w-1.5 h-1.5 rounded-full bg-current"></span>Legal</span>
          <h1 className="text-4xl md:text-5xl font-bold text-white font-display mb-4">Privacy Policy</h1>
          <p className="text-slate-500 text-sm">Last updated: January 1, 2025</p>
        </div>
      </section>
      <section className="section">
        <div className="container max-w-3xl space-y-6">
          <div className="card p-6 border-teal-500/20 bg-teal-500/5 mb-8">
            <p className="text-teal-300 text-sm leading-relaxed">
              <strong>Summary:</strong> We take your privacy seriously. Your medical images and reports are encrypted, private, and never shared with third parties. You have full control over your data.
            </p>
          </div>
          {sections.map(s => (
            <div key={s.title} className="card p-6">
              <h2 className="text-lg font-bold text-white font-display mb-4">{s.title}</h2>
              <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-line">{s.content}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
