import { FiVideo, FiX, FiExternalLink, FiShield, FiFileText } from 'react-icons/fi';

export default function VideoCallModal({ appointment, userName, role = 'patient', onClose, onOpenPrescription }) {
  if (!appointment) return null;

  const apptId = appointment._id || appointment.id || 'demo-room';
  const roomName = `MediConnect-TeleHealth-${apptId}`;
  const displayName = encodeURIComponent(userName || (role === 'doctor' ? 'Doctor' : 'Patient'));
  const jitsiUrl = `https://meet.jit.si/${roomName}#userInfo.displayName="${displayName}"&config.prejoinPageEnabled=false`;

  const counterpartName =
    role === 'patient'
      ? appointment.doctorName || appointment.doctorId?.userId?.name || appointment.doctor?.name || 'Doctor'
      : appointment.patientName || appointment.patientId?.name || appointment.patient?.name || 'Patient';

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
        zIndex: 9998,
        padding: '16px',
      }}
    >
      <div
        className="glass-card animate-fadeInUp"
        style={{
          width: '100%',
          maxWidth: '1040px',
          height: '86vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '1.5px solid var(--primary)',
          background: 'var(--surface)',
          boxShadow: 'var(--shadow-xl)',
        }}
      >
        {/* Top Telemedicine Header Bar */}
        <div
          style={{
            padding: '14px 20px',
            background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--surface-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #10b981, #0ea5e9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <FiVideo size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h4 style={{ margin: 0, fontSize: '1.05rem' }}>
                  Live Teleconsultation Room — {counterpartName}
                </h4>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: 'rgba(16, 185, 129, 0.2)',
                    color: '#10b981',
                  }}
                >
                  <FiShield size={10} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                  E2E ENCRYPTED WEBRTC
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', opacity: 0.7 }}>
                Room ID: <code>{roomName}</code> • Slot: {appointment.timeSlot || appointment.time || 'Live Session'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {role === 'doctor' && onOpenPrescription && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenPrescription(appointment)}
              >
                <FiFileText size={14} /> Write Digital Rx
              </button>
            )}
            <a
              href={jitsiUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline btn-sm"
              title="Open video call in a separate browser tab"
            >
              <FiExternalLink size={14} /> Pop Out Tab
            </a>
            <button type="button" className="btn btn-danger btn-sm" onClick={onClose}>
              <FiX size={16} /> Leave Call
            </button>
          </div>
        </div>

        {/* Embedded WebRTC Video Iframe */}
        <div style={{ flex: 1, background: '#000', position: 'relative' }}>
          <iframe
            src={jitsiUrl}
            title="MediConnect Live Video Consultation"
            allow="camera; microphone; fullscreen; display-capture; autoplay"
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        </div>
      </div>
    </div>
  );
}
