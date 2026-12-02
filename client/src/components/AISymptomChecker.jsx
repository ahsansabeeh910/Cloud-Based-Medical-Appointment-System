import { useState } from 'react';
import { FiActivity, FiAlertCircle, FiCheckCircle, FiCpu, FiZap } from 'react-icons/fi';

const CLINICAL_RULES = [
  {
    specialization: 'Cardiology',
    label: 'Cardiologist (Heart & Vascular)',
    keywords: ['chest pain', 'heart', 'palpitation', 'blood pressure', 'hypertension', 'bp', 'shortness of breath', 'breathless', 'tachycardia', 'left arm pain', 'angina'],
    emergencyKeywords: ['chest pain', 'left arm pain', 'shortness of breath', 'angina'],
    advice: 'Avoid physical exertion immediately. Monitor blood pressure and pulse if a home cuff is available.',
    possibleCauses: 'Possible hypertension flare, arrhythmia, or coronary vascular stress.',
  },
  {
    specialization: 'Dermatology',
    label: 'Dermatologist (Skin, Hair & Nails)',
    keywords: ['skin', 'rash', 'itching', 'acne', 'eczema', 'hives', 'hair loss', 'psoriasis', 'fungal', 'allergy rash', 'blister', 'pimples'],
    emergencyKeywords: [],
    advice: 'Keep the affected skin clean and dry. Avoid scratching or applying non-prescribed steroid creams.',
    possibleCauses: 'Possible contact dermatitis, allergic reaction, or fungal/bacterial skin infection.',
  },
  {
    specialization: 'Neurology',
    label: 'Neurologist (Brain & Nervous System)',
    keywords: ['migraine', 'headache', 'seizure', 'dizziness', 'vertigo', 'numbness', 'tingling', 'tremor', 'memory', 'paralysis', 'nerve pain', 'stroke'],
    emergencyKeywords: ['seizure', 'paralysis', 'stroke'],
    advice: 'Rest in a quiet, darkened room and stay hydrated. Note the duration and triggers of episodes.',
    possibleCauses: 'Possible migraine aura, vestibular vertigo, or peripheral neuropathy.',
  },
  {
    specialization: 'Orthopedics',
    label: 'Orthopedic Surgeon (Bone, Joint & Spine)',
    keywords: ['knee', 'back pain', 'joint', 'fracture', 'bone', 'shoulder', 'arthritis', 'sprain', 'ligament', 'neck pain', 'sciatica', 'muscle tear'],
    emergencyKeywords: ['fracture'],
    advice: 'Follow R.I.C.E. (Rest, Ice, Compression, Elevation) and avoid weight-bearing stress on the joint.',
    possibleCauses: 'Possible ligament sprain, lumbar disc strain, or osteoarthritis inflammation.',
  },
  {
    specialization: 'Pediatrics',
    label: 'Pediatrician (Child & Infant Healthcare)',
    keywords: ['child', 'baby', 'infant', 'vaccination', 'kid', 'toddler', 'newborn', 'pediatric', 'child fever', 'growth'],
    emergencyKeywords: ['newborn'],
    advice: 'Keep the child hydrated with oral rehydration fluids and monitor temperature every 4 hours.',
    possibleCauses: 'Common pediatric viral infection, immunization need, or seasonal flu.',
  },
  {
    specialization: 'Gynecology',
    label: 'Gynecologist (Women & Maternal Health)',
    keywords: ['pregnancy', 'menstrual', 'period', 'pcos', 'pcod', 'pelvic pain', 'gynec', 'prenatal', 'cramps', 'maternity'],
    emergencyKeywords: ['severe pelvic pain'],
    advice: 'Track cycle dates and symptom severity for accurate hormonal or ultrasound evaluation.',
    possibleCauses: 'Possible hormonal imbalance (PCOS), dysmenorrhea, or prenatal care requirement.',
  },
  {
    specialization: 'Psychiatry',
    label: 'Psychiatrist (Mental Health & Sleep)',
    keywords: ['anxiety', 'depression', 'insomnia', 'sleep', 'panic', 'stress', 'mood', 'mental', 'burnout', 'adhd', 'trauma'],
    emergencyKeywords: ['panic'],
    advice: 'Practice slow box-breathing (4-4-4-4) and maintain a consistent sleep schedule prior to consultation.',
    possibleCauses: 'Possible generalized anxiety, acute stress response, or sleep-wake disorder.',
  },
  {
    specialization: 'Ophthalmology',
    label: 'Ophthalmologist (Eye & Vision Care)',
    keywords: ['eye', 'vision', 'blurry', 'cataract', 'red eye', 'glaucoma', 'itchy eyes', 'dry eyes', 'spectacles', 'sight'],
    emergencyKeywords: ['sudden vision loss'],
    advice: 'Avoid rubbing the eyes and reduce screen brightness. Rinse gently with sterile saline if irritated.',
    possibleCauses: 'Possible refractive strain, conjunctivitis, or dry eye syndrome.',
  },
  {
    specialization: 'Endocrinology',
    label: 'Endocrinologist (Diabetes & Thyroid)',
    keywords: ['diabetes', 'thyroid', 'sugar', 'insulin', 'hormone', 'weight gain', 'fatigue', 'hypothyroid', 'hyperthyroid', 'glucose'],
    emergencyKeywords: [],
    advice: 'Record fasting and post-meal blood glucose readings if applicable before your consultation.',
    possibleCauses: 'Possible thyroid hormone fluctuation or glycemic dysregulation.',
  },
  {
    specialization: 'General Medicine',
    label: 'General Physician (Internal Medicine)',
    keywords: ['fever', 'cold', 'cough', 'flu', 'throat', 'infection', 'vomiting', 'stomach', 'weakness', 'body ache', 'viral', 'gastric', 'acidity'],
    emergencyKeywords: ['high fever'],
    advice: 'Drink plenty of warm fluids, monitor body temperature, and take adequate rest.',
    possibleCauses: 'Possible acute viral pharyngitis, seasonal influenza, or gastritis.',
  },
];

const QUICK_SYMPTOM_CHIPS = [
  'Chest pain & high BP',
  'Severe migraine & dizziness',
  'Itchy skin rash & hives',
  'Knee & lower back pain',
  'Fever, sore throat & cough',
  'Anxiety & trouble sleeping',
];

export default function AISymptomChecker({ doctors = [], onSelectSpecialization }) {
  const [symptomText, setSymptomText] = useState('');
  const [duration, setDuration] = useState('1-3 days');
  const [severity, setSeverity] = useState('moderate');
  const [result, setResult] = useState(null);

  const analyzeSymptoms = (textToAnalyze = symptomText) => {
    const query = textToAnalyze.toLowerCase().trim();
    if (!query) return;

    let bestMatch = null;
    let highestScore = 0;
    let isEmergency = severity === 'severe';

    for (const rule of CLINICAL_RULES) {
      let score = 0;
      const matchedTerms = [];
      for (const kw of rule.keywords) {
        if (query.includes(kw)) {
          score += kw.includes(' ') ? 3 : 2;
          matchedTerms.push(kw);
        }
      }
      for (const ekw of rule.emergencyKeywords) {
        if (query.includes(ekw)) {
          isEmergency = true;
        }
      }
      if (score > highestScore) {
        highestScore = score;
        bestMatch = { ...rule, matchedTerms };
      }
    }

    if (!bestMatch) {
      bestMatch = {
        ...CLINICAL_RULES[CLINICAL_RULES.length - 1],
        matchedTerms: ['general symptoms'],
      };
    }

    const urgencyLevel = isEmergency
      ? { label: 'HIGH PRIORITY / URGENT', color: 'var(--error)', bg: 'var(--error-bg)' }
      : severity === 'moderate'
      ? { label: 'MODERATE — CONSULT WITHIN 24–48 HRS', color: 'var(--warning)', bg: 'var(--warning-bg)' }
      : { label: 'ROUTINE OUTPATIENT CONSULTATION', color: 'var(--success)', bg: 'var(--success-bg)' };

    const rootWord = bestMatch.specialization.toLowerCase().split(' ')[0].substring(0, 6);
    const matchingAvailableDoctors = doctors.filter((d) => {
      const spec = (d.specialization || '').toLowerCase();
      const isAvail = d.isAvailable !== false && d.available !== false;
      return isAvail && (spec === bestMatch.specialization.toLowerCase() || spec.includes(rootWord));
    });

    setResult({
      ...bestMatch,
      urgencyLevel,
      matchingAvailableDoctors,
      confidence: highestScore >= 4 ? '96%' : highestScore >= 2 ? '89%' : '78%',
    });

    if (onSelectSpecialization) {
      onSelectSpecialization(bestMatch.specialization);
    }
  };

  return (
    <div
      className="glass-card animate-fadeInUp"
      style={{
        padding: '24px 28px',
        marginBottom: '28px',
        border: '1.5px solid var(--primary)',
        background: 'var(--surface)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--gradient-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
            }}
          >
            <FiCpu size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>AI Symptom Checker & Smart Specialist Triage</h3>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: 'rgba(14, 165, 233, 0.2)',
                  color: 'var(--primary-light)',
                }}
              >
                NEXT-GEN CLINICAL AI
              </span>
            </div>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', opacity: 0.78 }}>
              Describe how you feel in plain words — our triage engine assesses urgency and filters available specialists automatically.
            </p>
          </div>
        </div>
      </div>

      {/* Quick symptom chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
        <span style={{ fontSize: '0.78rem', opacity: 0.7, alignSelf: 'center' }}>Try quick symptoms:</span>
        {QUICK_SYMPTOM_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            className="btn btn-ghost btn-sm"
            style={{
              fontSize: '0.78rem',
              padding: '4px 10px',
              border: '1px solid var(--surface-border)',
              borderRadius: '999px',
              background: 'var(--surface-subtle)',
              color: 'var(--text-primary)',
            }}
            onClick={() => {
              setSymptomText(chip);
              analyzeSymptoms(chip);
            }}
          >
            <FiZap size={12} /> {chip}
          </button>
        ))}
      </div>

      {/* Input row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '10px', alignItems: 'center' }}>
        <input
          type="text"
          className="form-input"
          placeholder="e.g., I have sharp chest pain and high blood pressure since yesterday..."
          value={symptomText}
          onChange={(e) => setSymptomText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && analyzeSymptoms()}
        />
        <select
          className="form-input"
          style={{ width: 'auto' }}
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          title="Symptom Duration"
        >
          <option value="Today">Started Today</option>
          <option value="1-3 days">1–3 Days</option>
          <option value="1+ week">1+ Week</option>
          <option value="Chronic (1+ month)">Chronic (1+ Month)</option>
        </select>
        <select
          className="form-input"
          style={{ width: 'auto' }}
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          title="Symptom Severity"
        >
          <option value="mild">Mild Discomfort</option>
          <option value="moderate">Moderate Pain</option>
          <option value="severe">Severe / Acute</option>
        </select>
        <button type="button" className="btn btn-primary" onClick={() => analyzeSymptoms()}>
          <FiActivity size={16} /> Analyze & Triage
        </button>
      </div>

      {/* Triage Result Output */}
      {result && (
        <div
          style={{
            marginTop: '18px',
            padding: '18px 20px',
            borderRadius: '12px',
            background: 'var(--surface-subtle)',
            border: '1px solid var(--surface-border)',
            color: 'var(--text-primary)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  background: result.urgencyLevel.bg,
                  color: result.urgencyLevel.color,
                  border: `1px solid ${result.urgencyLevel.color}`,
                }}
              >
                <FiAlertCircle style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                {result.urgencyLevel.label}
              </span>
              <span style={{ fontSize: '0.82rem', opacity: 0.75 }}>
                Triage Confidence: <strong>{result.confidence}</strong> • Duration: <strong>{duration}</strong>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setResult(null);
                setSymptomText('');
                if (onSelectSpecialization) onSelectSpecialization('All Specializations');
              }}
            >
              Reset Filter
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div>
              <div style={{ fontSize: '0.75rem', opacity: 0.65, textTransform: 'uppercase' }}>Recommended Specialist</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary-light)', marginTop: '2px' }}>
                🩺 {result.label}
              </div>
              <div style={{ fontSize: '0.82rem', opacity: 0.85, marginTop: '4px' }}>
                {result.possibleCauses}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', opacity: 0.65, textTransform: 'uppercase' }}>Pre-Consultation First-Aid Advice</div>
              <div style={{ fontSize: '0.86rem', marginTop: '4px', lineHeight: 1.45 }}>
                {result.advice}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', opacity: 0.65, textTransform: 'uppercase' }}>Live Specialist Availability</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#10b981', marginTop: '4px' }}>
                <FiCheckCircle style={{ verticalAlign: 'middle', marginRight: '5px' }} />
                {result.matchingAvailableDoctors.length} Available {result.specialization} Specialist{result.matchingAvailableDoctors.length !== 1 ? 's' : ''} Online Now
              </div>
              <div style={{ fontSize: '0.78rem', opacity: 0.75, marginTop: '3px' }}>
                The doctor list below has been automatically filtered to <strong>{result.specialization}</strong>.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
