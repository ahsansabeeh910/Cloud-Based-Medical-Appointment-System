import { Link } from 'react-router-dom';
import {
  FiSearch, FiCalendar, FiShield, FiVideo,
  FiArrowRight, FiHeart, FiCpu, FiCheckCircle, FiStar
} from 'react-icons/fi';
import './Home.css';

export default function Home() {
  return (
    <div className="home-page page">
      {/* Hero — Social Proof-Focused Clinical Healthcare Pattern */}
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <div className="hero-orb hero-orb-1" />
          <div className="hero-orb hero-orb-2" />
          <div className="hero-grid" />
        </div>

        <div className="hero-content">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            ABDM-Ready Cloud Healthcare Platform on AWS
          </div>

          <h1 className="hero-title">
            Trusted Clinical Care,<br />
            <span className="hero-title-accent">On Your Schedule</span>
          </h1>

          <p className="hero-subtitle">
            Discover verified specialists with AI symptom triage, book conflict-free slots,
            join encrypted video consultations, and manage QR-verified digital prescriptions
            and ABDM lab records in one accessible portal.
          </p>

          <div className="hero-actions">
            <Link to="/register" className="btn btn-secondary btn-lg">
              Book Consultation Now <FiArrowRight />
            </Link>
            <Link to="/doctors" className="btn btn-outline btn-lg">
              <FiSearch size={18} /> Try AI Symptom Triage
            </Link>
          </div>

          {/* Above-the-fold Trust & Social Proof Strip */}
          <div className="hero-stats-row">
            <div className="hero-stat">
              <div className="hero-stat-value">1,200+</div>
              <div className="hero-stat-label">Verified Specialists</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value">50K+</div>
              <div className="hero-stat-label">Consultations Completed</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value">99.9%</div>
              <div className="hero-stat-label">AWS Cloud Uptime</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                4.9 <FiStar size={20} fill="var(--warning)" color="var(--warning)" />
              </div>
              <div className="hero-stat-label">Verified Patient Rating</div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Clinical Capabilities */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <span className="section-label">Clinical Excellence</span>
            <h2 className="section-title">
              Built for Modern <span className="gradient-text">Digital Healthcare</span>
            </h2>
            <p className="section-subtitle">
              Designed for WCAG AAA clarity, clinical accuracy, and end-to-end AWS cloud security.
            </p>
          </div>

          <div className="features-grid">
            {[
              {
                icon: <FiCpu />,
                bg: 'var(--primary)',
                title: 'AI Symptom Triage',
                desc: 'Describe symptoms in plain language to evaluate urgency and automatically match with available specialists.',
              },
              {
                icon: <FiVideo />,
                bg: 'var(--secondary)',
                title: 'Encrypted Video Calls',
                desc: 'Join 1-click WebRTC teleconsultations directly inside approved appointment cards with live digital Rx.',
              },
              {
                icon: <FiShield />,
                bg: 'var(--accent)',
                title: 'ABDM Vault & Consent',
                desc: 'Store lab reports on private Amazon S3, export HL7 FHIR R4 bundles, and control doctor access with audit logs.',
              },
              {
                icon: <FiCalendar />,
                bg: 'var(--primary-dark)',
                title: 'Conflict-Free Slots',
                desc: 'Real-time 30-minute availability with automatic double-booking prevention and smart leave alternatives.',
              },
            ].map((f, i) => (
              <div key={i} className="feature-card glass-card glass-card-hover">
                <div className="feature-icon" style={{ background: f.bg }}>
                  {f.icon}
                </div>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-section">
        <div className="container">
          <div className="section-header" style={{ textAlign: 'center', marginBottom: 0 }}>
            <span className="section-label">Simple Care Journey</span>
            <h2 className="section-title">
              Three Steps to <span className="gradient-text-secondary">Better Health</span>
            </h2>
          </div>

          <div className="how-steps">
            {[
              {
                num: '1',
                bg: 'var(--primary)',
                title: 'Triage & Discover',
                desc: 'Use AI symptom triage or filter specialists by department, hospital, and real-time leave availability.',
              },
              {
                num: '2',
                bg: 'var(--secondary)',
                title: 'Book & Consult',
                desc: 'Lock a conflict-free 30-minute slot, share ABDM lab consent, and attend in-clinic or via live video call.',
              },
              {
                num: '3',
                bg: 'var(--primary-dark)',
                title: 'QR E-Prescription',
                desc: 'Receive allergy-checked, QR-verifiable digital prescriptions securely archived on Amazon S3.',
              },
            ].map((s, i) => (
              <div key={i} className="how-step">
                <div className="how-step-number" style={{ background: s.bg }}>
                  {s.num}
                </div>
                <h3 className="how-step-title">{s.title}</h3>
                <p className="how-step-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof / Patient Trust Section */}
      <section className="trust-section">
        <div className="container">
          <div className="trust-grid">
            {[
              {
                quote: 'When my regular cardiologist was on leave, MediConnect immediately suggested an available specialist and transferred my vitals seamlessly.',
                author: 'Priya Deshmukh',
                role: 'Verified Patient • Cardiology',
              },
              {
                quote: 'The Ambient Voice Scribe and automatic drug-allergy alert cut my prescription writing time in half while improving patient safety.',
                author: 'Dr. Arjun Reddy',
                role: 'Senior Pediatrician • Rainbow Hospital',
              },
              {
                quote: 'Having my blood reports in the S3 Vault with ABDM consent toggles and HL7 FHIR export gives me complete peace of mind.',
                author: 'Rahul Mehta',
                role: 'Verified Patient • Internal Medicine',
              },
            ].map((item, idx) => (
              <div key={idx} className="trust-card glass-card">
                <div className="trust-stars" aria-label="5 out of 5 stars">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <FiStar key={s} size={15} fill="var(--warning)" color="var(--warning)" />
                  ))}
                </div>
                <p className="trust-quote">“{item.quote}”</p>
                <div className="trust-author">
                  <FiCheckCircle size={15} color="var(--secondary)" />
                  <div>
                    <strong>{item.author}</strong>
                    <span>{item.role}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card glass-card">
            <h2 className="cta-title">
              Ready to Take Control of <span className="gradient-text">Your Health?</span>
            </h2>
            <p className="cta-subtitle">
              Join patients and doctors using MediConnect for accessible, cloud-secured clinical care.
            </p>
            <div className="cta-actions">
              <Link to="/register" className="btn btn-secondary btn-lg">
                Create Free Account <FiArrowRight />
              </Link>
              <Link to="/doctors" className="btn btn-outline btn-lg">
                Explore Doctors
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="container">
          <p>
            © 2026 <strong style={{ color: 'var(--primary)' }}>MediConnect</strong> Cloud Healthcare Platform. Built with{' '}
            <FiHeart style={{ display: 'inline', verticalAlign: 'middle', color: 'var(--error)' }} size={14} aria-hidden="true" />{' '}
            on AWS Two-Tier Architecture.
          </p>
        </div>
      </footer>
    </div>
  );
}
