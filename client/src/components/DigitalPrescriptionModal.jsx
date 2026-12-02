import { useState, useMemo, useRef, useEffect } from 'react';
import {
  FiPlus, FiTrash2, FiX, FiFileText, FiAlertTriangle,
  FiShield, FiMic, FiMicOff, FiZap
} from 'react-icons/fi';
import { generatePrescription } from '../services/api';
import { toast } from 'react-toastify';

// Clinical cross-reactivity map so prescribing a related drug class triggers an allergy alert
const ALLERGY_CROSS_REACTIVITY = {
  penicillin: ['penicillin', 'amoxicillin', 'ampicillin', 'augmentin', 'amoxyclav', 'piperacillin'],
  sulfa: ['sulfa', 'sulfamethoxazole', 'bactrim', 'septran', 'cotrimoxazole', 'sulfasalazine'],
  nsaid: ['nsaid', 'ibuprofen', 'aspirin', 'diclofenac', 'naproxen', 'ketorolac', 'aceclofenac', 'combiflam'],
  aspirin: ['aspirin', 'ecosprin', 'disprin', 'ibuprofen', 'naproxen', 'diclofenac'],
  cephalosporin: ['cefuroxime', 'cefixime', 'ceftriaxone', 'cephalexin', 'cefpodoxime'],
  paracetamol: ['paracetamol', 'acetaminophen', 'dolo', 'crocin', 'calpol'],
};

// Known common drug dictionary for smart clinical voice parsing
const KNOWN_DRUGS = [
  'Paracetamol', 'Amoxicillin', 'Azithromycin', 'Ibuprofen', 'Metformin',
  'Atorvastatin', 'Amlodipine', 'Pantoprazole', 'Cetirizine', 'Omeprazole',
  'Dolo', 'Augmentin', 'Aspirin', 'Diclofenac', 'Montelukast', 'Vitamin D3',
  'Losartan', 'Cefixime', 'Levocetirizine', 'Clopidogrel',
];

export default function DigitalPrescriptionModal({ appointment, onClose, onSuccess }) {
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [medicines, setMedicines] = useState([
    { name: '', dosage: '500mg', frequency: '1-0-1 (After meals)', duration: '5 Days' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [overrideAllergyWarning, setOverrideAllergyWarning] = useState(false);

  // Ambient AI Voice Scribe state
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  if (!appointment) return null;

  const patientName =
    appointment.patientName || appointment.patientId?.name || appointment.patient?.name || 'Patient';
  const medHist = appointment.patientId?.medicalHistory || {};
  const recordedAllergies = (medHist.allergies || '').trim();

  // Parse spoken clinical dictation into Diagnosis, Medicines, and Advice
  const parseTranscriptToRx = (rawText) => {
    const text = (rawText || voiceTranscript).trim();
    if (!text) {
      toast.info('Speak or enter clinical dictation first');
      return;
    }

    // 1. Extract Diagnosis
    const diagMatch = text.match(/diagnosis[:\s]+([^.;,\n]+)/i);
    if (diagMatch && diagMatch[1]) {
      setDiagnosis(diagMatch[1].trim());
    } else if (!diagnosis) {
      setDiagnosis(text.split(/[.,]/)[0].trim().slice(0, 80));
    }

    // 2. Extract Advice / Notes
    const adviceMatch = text.match(/(?:advice|instructions|notes|follow[- ]?up)[:\s]+(.+)$/i);
    if (adviceMatch && adviceMatch[1]) {
      setNotes(adviceMatch[1].trim());
    }

    // 3. Extract Medications
    const extractedMeds = [];
    const lower = text.toLowerCase();
    for (const drug of KNOWN_DRUGS) {
      const idx = lower.indexOf(drug.toLowerCase());
      if (idx !== -1) {
        const snippet = text.slice(idx, idx + 70);
        const doseMatch = snippet.match(/(\d+\s?(?:mg|mcg|ml|g|iu))/i);
        const durMatch = snippet.match(/for\s+(\d+\s+(?:days?|weeks?|months?))/i);
        let freq = '1-0-1 (After meals)';
        if (/once\s+daily|1-0-0|at\s+night|od\b/i.test(snippet)) freq = '1-0-0 (Once daily)';
        else if (/thrice|three\s+times|1-1-1|tds\b/i.test(snippet)) freq = '1-1-1 (3x daily)';
        else if (/twice|two\s+times|1-0-1|bd\b/i.test(snippet)) freq = '1-0-1 (Twice daily)';
        else if (/sos|as\s+needed/i.test(snippet)) freq = 'SOS (As needed)';

        extractedMeds.push({
          name: drug,
          dosage: doseMatch ? doseMatch[1].replace(/\s+/g, '') : '500mg',
          frequency: freq,
          duration: durMatch ? durMatch[1] : '5 Days',
        });
      }
    }

    if (extractedMeds.length > 0) {
      setMedicines(extractedMeds);
      setOverrideAllergyWarning(false);
    }

    toast.success(`🎙️ Ambient Scribe auto-filled Diagnosis${extractedMeds.length ? ` & ${extractedMeds.length} medicine(s)` : ''}!`);
  };

  const toggleVoiceScribe = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.warning('Live microphone API not supported in this browser. Click "Simulate Dictation" to test!');
      return;
    }

    if (isRecording) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-IN';

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        setVoiceTranscript(combined.trim());
      };

      recognition.onerror = () => {
        setIsRecording(false);
        toast.info('Mic requires HTTPS/localhost permission. You can also click "Simulate Dictation" to preview.');
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
      toast.info('🎙️ Ambient Scribe listening... Speak diagnosis, medicines & advice.');
    } catch {
      setIsRecording(false);
      toast.error('Could not start microphone');
    }
  };

  const handleSimulateDictation = () => {
    const sample =
      'Diagnosis Acute Viral Pharyngitis with mild fever. Prescribe Paracetamol 650mg twice daily for 5 days and Cetirizine 10mg once daily at night for 5 days. Advice Drink plenty of warm fluids, gargle with warm saline water, and review after 5 days if fever persists.';
    setVoiceTranscript(sample);
    parseTranscriptToRx(sample);
  };

  // Detect any drug-allergy conflicts in real time
  const allergyConflicts = useMemo(() => {
    if (!recordedAllergies) return [];
    const allergyLower = recordedAllergies.toLowerCase();
    const rawTokens = allergyLower
      .split(/[,;/]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const conflicts = [];
    for (const med of medicines) {
      const medName = (med.name || '').trim().toLowerCase();
      if (!medName || medName.length < 3) continue;

      for (const token of rawTokens) {
        if (medName.includes(token) || token.includes(medName)) {
          conflicts.push({
            medicine: med.name,
            allergy: token,
            reason: `Direct match with patient's recorded allergy "${token}"`,
          });
          break;
        }
        for (const [allergyClass, drugs] of Object.entries(ALLERGY_CROSS_REACTIVITY)) {
          if (token.includes(allergyClass) && drugs.some((d) => medName.includes(d))) {
            conflicts.push({
              medicine: med.name,
              allergy: token,
              reason: `Cross-reactive with ${allergyClass.toUpperCase()} allergy class (${token})`,
            });
            break;
          }
        }
      }
    }
    return conflicts;
  }, [medicines, recordedAllergies]);

  const handleAddMedicine = () => {
    setMedicines([...medicines, { name: '', dosage: '', frequency: '', duration: '' }]);
  };

  const handleRemoveMedicine = (idx) => {
    if (medicines.length === 1) return;
    setMedicines(medicines.filter((_, i) => i !== idx));
  };

  const handleChangeMedicine = (idx, field, val) => {
    const updated = [...medicines];
    updated[idx][field] = val;
    setMedicines(updated);
    setOverrideAllergyWarning(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!diagnosis.trim()) {
      toast.warning('Please enter a clinical diagnosis');
      return;
    }
    if (allergyConflicts.length > 0 && !overrideAllergyWarning) {
      toast.error('⚠️ Drug-Allergy Conflict detected! Please replace the medication or confirm clinical override.');
      return;
    }
    const validMeds = medicines.filter((m) => m.name.trim() !== '');
    setSubmitting(true);
    try {
      await generatePrescription({
        appointmentId: appointment._id || appointment.id,
        diagnosis,
        medicines: validMeds,
        notes,
      });
      toast.success('QR-Verifiable Digital Prescription generated & saved to AWS S3!');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to generate digital prescription');
    }
    setSubmitting(false);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--modal-backdrop)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
    >
      <div
        className="glass-card animate-fadeInUp"
        style={{
          width: '100%',
          maxWidth: '750px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '26px',
          background: 'var(--surface)',
          border: '1.5px solid var(--primary)',
          boxShadow: 'var(--shadow-xl)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FiFileText size={22} style={{ color: 'var(--primary-light)' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>Smart Digital Prescription Generator</h3>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: 'rgba(16, 185, 129, 0.18)',
                    color: '#10b981',
                  }}
                >
                  <FiShield size={11} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                  AI SCRIBE + QR + ALLERGY GUARD
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', opacity: 0.75 }}>
                Patient: <strong>{patientName}</strong> • Auto-embeds QR Code & uploads to AWS S3
              </p>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <FiX size={18} />
          </button>
        </div>

        {/* Ambient AI Voice-to-Prescription Scribe Panel */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            marginBottom: '14px',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--surface-border)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <FiMic size={15} /> Ambient Voice-to-Prescription Clinical Scribe
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${isRecording ? 'btn-danger' : 'btn-primary'}`}
                onClick={toggleVoiceScribe}
              >
                {isRecording ? <><FiMicOff size={13} /> Stop Recording</> : <><FiMic size={13} /> Start Voice Scribe</>}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleSimulateDictation}
                title="Preview AI clinical dictation parsing without a microphone"
              >
                <FiZap size={13} /> Simulate Dictation
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              className="form-input"
              style={{ fontSize: '0.82rem', padding: '8px 10px' }}
              placeholder='Speak or type: "Diagnosis viral fever. Prescribe Paracetamol 650mg twice daily for 5 days. Advice rest..."'
              value={voiceTranscript}
              onChange={(e) => setVoiceTranscript(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ whiteSpace: 'nowrap' }}
              onClick={() => parseTranscriptToRx(voiceTranscript)}
            >
              Auto-Fill Rx
            </button>
          </div>
        </div>

        {/* Patient Vitals & Allergy Banner */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '14px',
            background: recordedAllergies ? 'var(--warning-bg)' : 'var(--surface-subtle)',
            border: `1px solid ${recordedAllergies ? 'rgba(180, 83, 9, 0.35)' : 'var(--surface-border)'}`,
            fontSize: '0.84rem',
            color: 'var(--text-primary)',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div>
            <strong>Patient Allergies on File:</strong>{' '}
            <span style={{ color: recordedAllergies ? 'var(--warning-light)' : 'var(--success)', fontWeight: 700 }}>
              {recordedAllergies || 'None reported'}
            </span>
          </div>
          <div>
            <strong>Blood Group:</strong> {medHist.bloodGroup || 'N/A'} • <strong>BP:</strong> {medHist.bloodPressure || 'N/A'}
          </div>
        </div>

        {/* Real-Time Drug-Allergy Conflict Alert */}
        {allergyConflicts.length > 0 && (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '10px',
              marginBottom: '16px',
              background: 'var(--error-bg)',
              border: '1.5px solid var(--error)',
              color: 'var(--error-light)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: 'var(--error)', marginBottom: '6px' }}>
              <FiAlertTriangle size={18} /> CLINICAL DRUG-ALLERGY INTERACTION ALERT!
            </div>
            <ul style={{ margin: '0 0 10px 18px', padding: 0, fontSize: '0.85rem' }}>
              {allergyConflicts.map((c, i) => (
                <li key={i}>
                  <strong>{c.medicine}</strong> conflicts with patient allergy (<em>{c.reason}</em>)
                </li>
              ))}
            </ul>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', cursor: 'pointer', color: 'var(--text-primary)', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={overrideAllergyWarning}
                onChange={(e) => setOverrideAllergyWarning(e.target.checked)}
              />
              I acknowledge this allergy risk and authorize clinical override.
            </label>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '14px' }}>
            <label className="form-label">Clinical Diagnosis *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Acute Viral Pharyngitis / Hypertension Stage 1"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              required
            />
          </div>

          <div style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label className="form-label" style={{ margin: 0 }}>℞ Medications</label>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleAddMedicine}>
                <FiPlus size={14} /> Add Medicine
              </button>
            </div>

            {medicines.map((med, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr 1.5fr 1fr auto',
                  gap: '8px',
                  marginBottom: '8px',
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  className="form-input"
                  placeholder="Medicine Name (e.g. Amoxicillin)"
                  value={med.name}
                  onChange={(e) => handleChangeMedicine(idx, 'name', e.target.value)}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Dosage (500mg)"
                  value={med.dosage}
                  onChange={(e) => handleChangeMedicine(idx, 'dosage', e.target.value)}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Frequency (1-0-1)"
                  value={med.frequency}
                  onChange={(e) => handleChangeMedicine(idx, 'frequency', e.target.value)}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Duration (5 Days)"
                  value={med.duration}
                  onChange={(e) => handleChangeMedicine(idx, 'duration', e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleRemoveMedicine(idx)}
                  style={{ color: 'var(--danger)' }}
                >
                  <FiTrash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <div className="form-group" style={{ marginBottom: '18px' }}>
            <label className="form-label">Doctor's Advice / Follow-up Instructions</label>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="e.g., Drink plenty of warm fluids, take rest, and review after 5 days."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Generating QR Rx & Uploading to S3...' : 'Generate QR-Verified Prescription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
