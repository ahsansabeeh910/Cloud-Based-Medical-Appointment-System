import { useNavigate } from 'react-router-dom';
import { FiMapPin, FiBriefcase, FiStar, FiAward } from 'react-icons/fi';
import './DoctorCard.css';

export default function DoctorCard({ doctor, index = 0 }) {
  const navigate = useNavigate();

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'DR';
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <FiStar
          key={i}
          className={`star ${i <= Math.round(rating) ? '' : 'empty'}`}
          fill={i <= Math.round(rating) ? 'var(--accent)' : 'none'}
          size={14}
        />
      );
    }
    return stars;
  };

  const gradients = [
    'linear-gradient(135deg, #0891B2, #0E7490)',
    'linear-gradient(135deg, #16A34A, #0891B2)',
    'linear-gradient(135deg, #0284C7, #0891B2)',
    'linear-gradient(135deg, #0F766E, #0891B2)',
    'linear-gradient(135deg, #0E7490, #15803D)',
  ];

  const isAvailable = doctor.isAvailable !== false && doctor.available !== false;

  return (
    <div
      className="doctor-card glass-card glass-card-hover animate-fadeInUp"
      style={{
        animationDelay: `${index * 0.1}s`,
        animationFillMode: 'both',
        opacity: isAvailable ? 1 : 0.85,
      }}
    >
      <div className="doctor-card-header">
        <div
          className="doctor-card-avatar"
          style={{ background: gradients[index % gradients.length] }}
        >
          {getInitials(doctor.name)}
          {isAvailable && <span className="availability-dot" />}
        </div>
        <div className="doctor-card-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h3 className="doctor-card-name" style={{ margin: 0 }}>{doctor.name}</h3>
            <span
              style={{
                fontSize: '0.72rem',
                padding: '2px 9px',
                borderRadius: '999px',
                fontWeight: 700,
                background: isAvailable ? 'var(--success-bg)' : 'var(--warning-bg)',
                color: isAvailable ? 'var(--success-light)' : 'var(--warning-light)',
                border: `1px solid ${isAvailable ? 'rgba(21, 128, 61, 0.28)' : 'rgba(180, 83, 9, 0.28)'}`,
              }}
            >
              {isAvailable ? 'Available' : 'On Leave'}
            </span>
          </div>
          <p className="doctor-card-specialization">{doctor.specialization}</p>
          <div className="doctor-card-rating">
            {renderStars(doctor.rating || 0)}
            <span>({doctor.rating?.toFixed(1) || '0.0'})</span>
          </div>
        </div>
      </div>

      <div className="doctor-card-details">
        <div className="doctor-card-detail">
          <FiBriefcase size={14} />
          <span>{doctor.experience || 0} years experience</span>
        </div>
        <div className="doctor-card-detail">
          <FiMapPin size={14} />
          <span>{doctor.hospital || 'Not specified'}</span>
        </div>
        <div className="doctor-card-detail">
          <FiAward size={14} />
          <span>{doctor.qualification || 'MBBS'}</span>
        </div>
      </div>

      <div className="doctor-card-footer">
        <div className="doctor-card-fee">
          <span className="doctor-card-fee-label">Consultation</span>
          <span className="doctor-card-fee-amount">₹{doctor.fee || 500}</span>
        </div>
        <button
          className={`btn ${isAvailable ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => navigate(`/doctors/${doctor._id || doctor.id}/book`)}
        >
          {isAvailable ? 'Book Appointment' : 'View Alternatives'}
        </button>
      </div>
    </div>
  );
}
