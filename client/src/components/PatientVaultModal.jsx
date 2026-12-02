import { useState, useEffect } from 'react';
import { FiX, FiShield, FiLock, FiDownload, FiFileText, FiActivity } from 'react-icons/fi';
import { getPatientVaultForDoctor, downloadLabReport } from '../services/api';
import { toast } from 'react-toastify';

export default function PatientVaultModal({ appointment, onClose }) {
  const [vaultState, setVaultState] = useState(null);
  const [loading, setLoading] = useState(true);

  const patientId = appointment?.patientId?._id || appointment?.patientId;
  const patientName = appointment?.patientId?.name || appointment?.patientName || 'Patient';

  useEffect(() => {
    if (!patientId) return;
    const load = async () => {
      try {
        const { data } = await getPatientVaultForDoctor(patientId);
        setVaultState(data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not inspect patient vault');
      }
      setLoading(false);
    };
    load();
  }, [patientId]);

  const handleViewLab = async (reportId) => {
    try {
      const { data } = await downloadLabReport(reportId);
      if (data?.data?.downloadUrl) {
        window.open(data.data.downloadUrl, '_blank');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not open lab report');
    }
  };

  if (!appointment) return null;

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
          maxWidth: '680px',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '26px',
          background: 'var(--surface)',
          border: '1.5px solid var(--secondary)',
          boxShadow: 'var(--shadow-xl)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FiShield size={22} style={{ color: '#10b981' }} />
            <div>
              <h3 style={{ margin: 0 }}>ABDM Patient Health Vault — {patientName}</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', opacity: 0.75 }}>
                ABHA Health ID: <strong>{vaultState?.data?.healthId || 'Checking...'}</strong> • Access Logged for Compliance
              </p>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <FiX size={18} />
          </button>
        </div>

        {loading ? (
          <p style={{ opacity: 0.75 }}>Verifying ABDM patient consent & fetching AWS S3 vault...</p>
        ) : !vaultState?.consented ? (
            <div
              style={{
                padding: '22px',
                borderRadius: '12px',
                background: 'var(--warning-bg)',
                border: '1px solid rgba(180, 83, 9, 0.35)',
                textAlign: 'center',
              }}
            >
              <FiLock size={32} style={{ color: 'var(--warning)', marginBottom: '10px', marginInline: 'auto' }} />
              <h4 style={{ margin: '0 0 6px 0', color: 'var(--warning-light)' }}>ABDM Patient Consent Required</h4>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {patientName} has not yet granted you access to their S3 Lab Reports Vault & Longitudinal Vitals History.
                Ask the patient to toggle <strong>Grant Access</strong> under <em>Profile → ABDM Consent</em>.
              </p>
            </div>
        ) : (
          <div>
            {/* Longitudinal Vitals Snapshot */}
            <div style={{ marginBottom: '18px' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.94rem', color: 'var(--primary)' }}>
                <FiActivity style={{ display: 'inline', verticalAlign: 'middle', marginRight: '6px' }} /> Recent Longitudinal Vitals
              </h4>
              {(vaultState.data.vitalsLog || []).length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No timestamped vitals logged by patient yet.</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                  {vaultState.data.vitalsLog.slice(-4).reverse().map((v, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--surface-border)',
                        fontSize: '0.8rem',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>{new Date(v.recordedAt).toLocaleDateString()}</div>
                      {v.systolic && <div><strong>BP:</strong> {v.systolic}/{v.diastolic} mmHg</div>}
                      {v.heartRate && <div><strong>HR:</strong> {v.heartRate} bpm</div>}
                      {v.bloodSugar && <div><strong>Sugar:</strong> {v.bloodSugar} mg/dL</div>}
                      {v.spO2 && <div><strong>SpO2:</strong> {v.spO2}%</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Uploaded S3 Lab Reports */}
            <div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.94rem', color: 'var(--secondary)' }}>
                <FiFileText style={{ display: 'inline', verticalAlign: 'middle', marginRight: '6px' }} /> Patient Lab Reports Vault (AWS S3)
              </h4>
              {(vaultState.data.labReports || []).length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No lab reports uploaded by this patient.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {vaultState.data.labReports.map((rep) => (
                    <div
                      key={rep._id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '8px',
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--surface-border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                          {rep.title} <span className="badge badge-approved" style={{ fontSize: '0.68rem' }}>{rep.category}</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                          {rep.fileName} • {new Date(rep.uploadedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleViewLab(rep._id)}>
                        <FiDownload size={13} /> Open Report
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
