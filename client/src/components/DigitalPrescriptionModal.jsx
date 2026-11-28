import { useState, useMemo } from 'react';
import { FiPlus, FiTrash2, FiX, FiFileText, FiAlertTriangle, FiShield } from 'react-icons/fi';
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

export default function DigitalPrescriptionModal({ appointment, onClose, onSuccess }) {
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [medicines, setMedicines] = useState([
    { name: '', dosage: '500mg', frequency: '1-0-1 (After meals)', duration: '5 Days' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [overrideAllergyWarning, setOverrideAllergyWarning] = useState(false);

  if (!appointment) return null;

  const patientName =
    appointment.patientName || appointment.patientId?.name || appointment.patient?.name || 'Patient';
  const medHist = appointment.patientId?.medicalHistory || {};
  const recordedAllergies = (medHist.allergies || '').trim();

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
        // Check drug class cross-reactivity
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
        background: 'rgba(15, 23, 42, 0.82)',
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
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '28px',
          border: '1px solid rgba(14, 165, 233, 0.35)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FiFileText size={22} style={{ color: 'var(--primary-light)' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                  QR + ALLERGY GUARD
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.75 }}>
                Patient: <strong>{patientName}</strong> • Auto-embeds QR Code & uploads to AWS S3
              </p>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <FiX size={18} />
          </button>
        </div>

        {/* Patient Vitals & Allergy Banner */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '16px',
            background: recordedAllergies ? 'rgba(245, 158, 11, 0.12)' : 'rgba(14, 165, 233, 0.08)',
            border: `1px solid ${recordedAllergies ? 'rgba(245, 158, 11, 0.35)' : 'rgba(14, 165, 233, 0.2)'}`,
            fontSize: '0.82rem',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div>
            <strong>Patient Allergies on File:</strong>{' '}
            <span style={{ color: recordedAllergies ? '#fbbf24' : '#10b981', fontWeight: 700 }}>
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
              background: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid #ef4444',
              color: '#fca5a5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#ef4444', marginBottom: '6px' }}>
              <FiAlertTriangle size={18} /> CLINICAL DRUG-ALLERGY INTERACTION ALERT!
            </div>
            <ul style={{ margin: '0 0 10px 18px', padding: 0, fontSize: '0.85rem' }}>
              {allergyConflicts.map((c, i) => (
                <li key={i}>
                  <strong>{c.medicine}</strong> conflicts with patient allergy (<em>{c.reason}</em>)
                </li>
              ))}
            </ul>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', cursor: 'pointer', color: '#fff' }}>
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
          <div className="form-group" style={{ marginBottom: '16px' }}>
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

          <div style={{ marginBottom: '16px' }}>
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

          <div className="form-group" style={{ marginBottom: '20px' }}>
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
