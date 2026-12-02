import { useState, useEffect } from 'react';
import {
  FiActivity, FiUploadCloud, FiShield, FiFileText,
  FiDownload, FiTrash2, FiClock, FiCheckCircle, FiAlertTriangle, FiLock
} from 'react-icons/fi';
import {
  getMyHealthVault,
  logVitalsReading,
  uploadLabReport,
  downloadLabReport,
  deleteLabReport,
  toggleDoctorConsent,
  exportFhirRecord,
} from '../services/api';
import { toast } from 'react-toastify';

function MiniTrendChart({ data, valueKey, label, unit, color, highThreshold }) {
  const points = (data || []).filter((d) => typeof d[valueKey] === 'number' && !isNaN(d[valueKey]));
  if (points.length === 0) {
    return (
      <div style={{ padding: '14px', borderRadius: '10px', background: 'rgba(15,23,42,0.45)', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.8rem', opacity: 0.7 }}>
        <div style={{ fontWeight: 700, marginBottom: '4px', color }}>{label}</div>
        Log your first reading below to see trend chart.
      </div>
    );
  }

  const values = points.map((p) => p[valueKey]);
  const minVal = Math.min(...values, highThreshold ? highThreshold * 0.6 : 0);
  const maxVal = Math.max(...values, highThreshold || 100) * 1.1;
  const range = maxVal - minVal || 1;
  const width = 260;
  const height = 85;
  const latest = values[values.length - 1];
  const isHigh = highThreshold && latest >= highThreshold;

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? width / 2 : 16 + (idx / (points.length - 1)) * (width - 32);
    const y = height - 14 - ((p[valueKey] - minVal) / range) * (height - 28);
    return { x, y, val: p[valueKey] };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: '10px',
        background: 'rgba(15, 23, 42, 0.55)',
        border: `1px solid ${isHigh ? 'rgba(239, 68, 68, 0.55)' : 'rgba(255, 255, 255, 0.1)'}`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color }}>{label}</span>
        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: isHigh ? '#ef4444' : '#f8fafc' }}>
          {latest} {unit} {isHigh && '⚠️'}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '85px', display: 'block' }}>
        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke={isHigh ? '#ef4444' : color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}
        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="3.8" fill={isHigh ? '#ef4444' : color} />
            <text x={c.x} y={c.y - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
              {c.val}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function HealthVaultSection() {
  const [vault, setVault] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('vitals');

  // Vitals form
  const [vitalsForm, setVitalsForm] = useState({
    systolic: '',
    diastolic: '',
    heartRate: '',
    bloodSugar: '',
    weight: '',
    spO2: '',
  });
  const [loggingVitals, setLoggingVitals] = useState(false);

  // Lab report upload form
  const [reportTitle, setReportTitle] = useState('');
  const [reportCategory, setReportCategory] = useState('Blood Test');
  const [reportNotes, setReportNotes] = useState('');
  const [reportFile, setReportFile] = useState(null);
  const [uploadingReport, setUploadingReport] = useState(false);

  const fetchVault = async () => {
    try {
      const { data } = await getMyHealthVault();
      setVault(data?.data || null);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVault();
  }, []);

  const handleLogVitals = async (e) => {
    e.preventDefault();
    if (!vitalsForm.systolic && !vitalsForm.heartRate && !vitalsForm.bloodSugar && !vitalsForm.weight) {
      toast.warning('Enter at least one vitals measurement');
      return;
    }
    setLoggingVitals(true);
    try {
      await logVitalsReading(vitalsForm);
      toast.success('Vitals reading saved to longitudinal timeline!');
      setVitalsForm({ systolic: '', diastolic: '', heartRate: '', bloodSugar: '', weight: '', spO2: '' });
      fetchVault();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to log vitals');
    }
    setLoggingVitals(false);
  };

  const handleUploadLab = async (e) => {
    e.preventDefault();
    if (!reportTitle.trim() || !reportFile) {
      toast.warning('Please provide a report title and select a PDF or image file');
      return;
    }
    setUploadingReport(true);
    try {
      const fd = new FormData();
      fd.append('title', reportTitle.trim());
      fd.append('category', reportCategory);
      fd.append('notes', reportNotes);
      fd.append('file', reportFile);
      await uploadLabReport(fd);
      toast.success('Lab report uploaded securely to AWS S3 Vault!');
      setReportTitle('');
      setReportNotes('');
      setReportFile(null);
      fetchVault();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lab report upload failed');
    }
    setUploadingReport(false);
  };

  const handleDownloadLab = async (id) => {
    try {
      const { data } = await downloadLabReport(id);
      if (data?.data?.downloadUrl) {
        window.open(data.data.downloadUrl, '_blank');
        fetchVault();
      }
    } catch {
      toast.error('Failed to generate pre-signed S3 URL');
    }
  };

  const handleDeleteLab = async (id) => {
    try {
      await deleteLabReport(id);
      toast.info('Lab report removed from vault');
      fetchVault();
    } catch {
      toast.error('Could not delete lab report');
    }
  };

  const handleToggleConsent = async (doc, currentlyGranted) => {
    try {
      await toggleDoctorConsent({
        doctorUserId: doc.doctorUserId,
        doctorName: doc.doctorName,
        specialization: doc.specialization,
        grant: !currentlyGranted,
      });
      toast.success(
        !currentlyGranted
          ? `✅ ABDM Consent granted to ${doc.doctorName}`
          : `🔒 ABDM Consent revoked from ${doc.doctorName}`
      );
      fetchVault();
    } catch {
      toast.error('Failed to update ABDM consent');
    }
  };

  const handleExportFhir = async () => {
    try {
      const { data } = await exportFhirRecord();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/fhir+json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MediConnect-FHIR-R4-${vault?.healthId || 'record'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exported HL7 FHIR R4 Health Record Bundle (.json)!');
      fetchVault();
    } catch {
      toast.error('Failed to export FHIR health record');
    }
  };

  if (loading) {
    return (
      <div className="profile-section glass-card" style={{ padding: '24px' }}>
        Loading ABDM Health Vault & Longitudinal Vitals...
      </div>
    );
  }

  const consentedIds = new Set((vault?.consentGrantedDoctors || []).map((c) => c.doctorUserId?.toString()));
  const vitalsLog = vault?.vitalsLog || [];
  const latestVitals = vitalsLog[vitalsLog.length - 1];
  const highRiskFlag =
    latestVitals &&
    ((latestVitals.systolic && latestVitals.systolic >= 140) ||
      (latestVitals.diastolic && latestVitals.diastolic >= 90) ||
      (latestVitals.bloodSugar && latestVitals.bloodSugar >= 180));

  return (
    <div className="profile-section glass-card animate-fadeInUp" style={{ animationDelay: '0.22s' }}>
      {/* Header + ABHA Health ID Card */}
      <div className="profile-section-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div className="profile-section-title-group">
          <FiShield className="profile-section-icon" style={{ color: '#10b981' }} />
          <div>
            <h3 className="profile-section-title" style={{ margin: 0 }}>
              ABDM Health Vault, Vitals Trends & Lab Reports (AWS S3)
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', opacity: 0.78 }}>
              ABHA Health ID: <strong style={{ color: '#38bdf8' }}>{vault?.healthId || 'Pending'}</strong> • Address:{' '}
              <strong>{vault?.abhaAddress}</strong>
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleExportFhir}>
          <FiDownload size={14} /> Export HL7 FHIR JSON
        </button>
      </div>

      {/* Sub-Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {[
          { key: 'vitals', label: '📊 Vitals Trends' },
          { key: 'labs', label: `🧪 Lab Reports Vault (${vault?.labReports?.length || 0})` },
          { key: 'consent', label: `🔐 ABDM Consent (${consentedIds.size})` },
          { key: 'audit', label: `📜 Audit Log (${vault?.auditLogs?.length || 0})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            className={`btn btn-sm ${activeTab === t.key ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: VITALS TRENDS & LOGGER */}
      {activeTab === 'vitals' && (
        <div>
          {highRiskFlag && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                marginBottom: '14px',
                background: 'rgba(239, 68, 68, 0.14)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                color: '#fca5a5',
                fontSize: '0.84rem',
              }}
            >
              <FiAlertTriangle style={{ verticalAlign: 'middle', marginRight: '6px', color: '#ef4444' }} />
              <strong>Elevated Reading Detected:</strong> Your latest BP ({latestVitals.systolic}/{latestVitals.diastolic} mmHg) or Blood Sugar ({latestVitals.bloodSugar || '-'} mg/dL) is above normal range. Consider booking a follow-up.
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            <MiniTrendChart data={vitalsLog} valueKey="systolic" label="Systolic BP" unit="mmHg" color="#38bdf8" highThreshold={140} />
            <MiniTrendChart data={vitalsLog} valueKey="heartRate" label="Heart Rate" unit="bpm" color="#a855f7" highThreshold={110} />
            <MiniTrendChart data={vitalsLog} valueKey="bloodSugar" label="Blood Sugar" unit="mg/dL" color="#f59e0b" highThreshold={180} />
          </div>

          <form onSubmit={handleLogVitals} style={{ padding: '14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: '10px' }}>
              <FiActivity style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Log New Vitals Reading
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px', marginBottom: '12px' }}>
              <input type="number" className="form-input" placeholder="Systolic (120)" value={vitalsForm.systolic} onChange={(e) => setVitalsForm({ ...vitalsForm, systolic: e.target.value })} />
              <input type="number" className="form-input" placeholder="Diastolic (80)" value={vitalsForm.diastolic} onChange={(e) => setVitalsForm({ ...vitalsForm, diastolic: e.target.value })} />
              <input type="number" className="form-input" placeholder="Heart Rate (72)" value={vitalsForm.heartRate} onChange={(e) => setVitalsForm({ ...vitalsForm, heartRate: e.target.value })} />
              <input type="number" className="form-input" placeholder="Sugar mg/dL (98)" value={vitalsForm.bloodSugar} onChange={(e) => setVitalsForm({ ...vitalsForm, bloodSugar: e.target.value })} />
              <input type="number" className="form-input" placeholder="Weight kg (68)" value={vitalsForm.weight} onChange={(e) => setVitalsForm({ ...vitalsForm, weight: e.target.value })} />
              <input type="number" className="form-input" placeholder="SpO2 % (99)" value={vitalsForm.spO2} onChange={(e) => setVitalsForm({ ...vitalsForm, spO2: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={loggingVitals}>
              {loggingVitals ? 'Recording...' : '+ Add Vitals Point'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: S3 LAB REPORTS VAULT */}
      {activeTab === 'labs' && (
        <div>
          <form onSubmit={handleUploadLab} style={{ padding: '14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '16px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: '10px' }}>
              <FiUploadCloud style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Upload Past Lab Report / Scan to AWS S3 (`lab-reports/`)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '10px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Report Title (e.g., Complete Blood Count)"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                required
              />
              <select className="form-select" value={reportCategory} onChange={(e) => setReportCategory(e.target.value)}>
                {['Blood Test', 'X-Ray / Imaging', 'ECG / Cardiac', 'MRI / CT Scan', 'Pathology', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="file"
                accept="image/*,application/pdf"
                className="form-input"
                onChange={(e) => setReportFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Optional clinical note (e.g., Fasting test from Apollo Diagnostics)"
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm" style={{ whiteSpace: 'nowrap' }} disabled={uploadingReport}>
                {uploadingReport ? 'Uploading...' : 'Upload to S3 Vault'}
              </button>
            </div>
          </form>

          {(vault?.labReports || []).length === 0 ? (
            <p style={{ opacity: 0.7, fontSize: '0.88rem' }}>No lab reports uploaded yet. Upload a PDF or image scan above.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {vault.labReports.map((rep) => (
                <div
                  key={rep._id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: 'rgba(15, 23, 42, 0.5)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      <FiFileText style={{ verticalAlign: 'middle', marginRight: '6px', color: 'var(--primary-light)' }} />
                      {rep.title}{' '}
                      <span className="badge badge-approved" style={{ fontSize: '0.7rem', marginLeft: '6px' }}>{rep.category}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.72, marginTop: '2px' }}>
                      {rep.fileName} • Uploaded {new Date(rep.uploadedAt).toLocaleDateString()} {rep.notes ? `• ${rep.notes}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDownloadLab(rep._id)}>
                      <FiDownload size={13} /> View (S3)
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDeleteLab(rep._id)}>
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ABDM GRANULAR CONSENT MANAGER */}
      {activeTab === 'consent' && (
        <div>
          <p style={{ fontSize: '0.84rem', opacity: 0.82, marginTop: 0, marginBottom: '14px' }}>
            Under <strong>ABDM / DPDP Privacy Controls</strong>, doctors cannot inspect your S3 Lab Reports Vault or Longitudinal Vitals Trends unless you explicitly grant consent below. You can revoke access at any time.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
            {(vault?.availableDoctors || []).map((doc) => {
              const granted = consentedIds.has(doc.doctorUserId?.toString());
              return (
                <div
                  key={doc.doctorUserId}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: granted ? 'rgba(16, 185, 129, 0.1)' : 'rgba(15, 23, 42, 0.5)',
                    border: `1px solid ${granted ? 'rgba(16, 185, 129, 0.4)' : 'rgba(255,255,255,0.08)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{doc.doctorName}</div>
                    <div style={{ fontSize: '0.76rem', opacity: 0.72 }}>{doc.specialization}</div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${granted ? 'btn-danger' : 'btn-primary'}`}
                    onClick={() => handleToggleConsent(doc, granted)}
                  >
                    {granted ? <><FiLock size={12} /> Revoke</> : <><FiCheckCircle size={12} /> Grant Access</>}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: IMMUTABLE ACCESS AUDIT LOG */}
      {activeTab === 'audit' && (
        <div>
          <p style={{ fontSize: '0.82rem', opacity: 0.78, marginTop: 0, marginBottom: '12px' }}>
            Every vitals entry, S3 lab report view, consent change, and FHIR export is recorded in this tamper-evident security log.
          </p>
          {(vault?.auditLogs || []).length === 0 ? (
            <p style={{ opacity: 0.7, fontSize: '0.86rem' }}>No audit events logged yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
              {vault.auditLogs.map((log) => (
                <div
                  key={log._id}
                  style={{
                    padding: '9px 12px',
                    borderRadius: '8px',
                    background: 'rgba(15, 23, 42, 0.5)',
                    borderLeft: `3px solid ${log.actorRole === 'doctor' ? '#f59e0b' : '#10b981'}`,
                    fontSize: '0.8rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong style={{ color: '#38bdf8' }}>[{log.action}]</strong> {log.details}
                  </div>
                  <div style={{ opacity: 0.65, fontSize: '0.74rem' }}>
                    <FiClock size={11} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                    {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
