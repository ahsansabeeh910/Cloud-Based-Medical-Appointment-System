import { useState } from 'react';
import { FiStar, FiX, FiCheckCircle } from 'react-icons/fi';
import { submitDoctorReview } from '../services/api';
import { toast } from 'react-toastify';

export default function ReviewModal({ appointment, onClose, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!appointment) return null;

  const doctorName =
    appointment.doctorName || appointment.doctorId?.userId?.name || appointment.doctor?.name || 'Doctor';
  const doctorId = appointment.doctorId?._id || appointment.doctorId || appointment.doctor?._id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!doctorId) {
      toast.error('Doctor information unavailable');
      return;
    }
    setSubmitting(true);
    try {
      await submitDoctorReview(doctorId, {
        appointmentId: appointment._id || appointment.id,
        rating,
        comment,
      });
      toast.success('⭐ Verified consultation review published! Doctor rating updated.');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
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
          maxWidth: '480px',
          padding: '26px',
          border: '1.5px solid var(--primary)',
          background: 'var(--surface)',
          boxShadow: 'var(--shadow-xl)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Rate Your Consultation</h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.84rem', opacity: 0.75 }}>
              Verified visit with <strong>{doctorName}</strong>
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ textAlign: 'center', marginBottom: '18px' }}>
            <div style={{ display: 'inline-flex', gap: '8px', marginBottom: '6px' }}>
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hovered || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHovered(star)}
                    onMouseLeave={() => setHovered(0)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: active ? 'var(--warning)' : 'var(--surface-border)',
                      transform: active ? 'scale(1.12)' : 'scale(1)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <FiStar size={32} fill={active ? 'var(--warning)' : 'none'} />
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--warning)' }}>
              {rating === 5
                ? 'Excellent Care (5/5)'
                : rating === 4
                ? 'Very Good (4/5)'
                : rating === 3
                ? 'Good (3/5)'
                : rating === 2
                ? 'Fair (2/5)'
                : 'Needs Improvement (1/5)'}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '18px' }}>
            <label className="form-label">Your Feedback (Optional)</label>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Share how the consultation, diagnosis clarity, and wait time were..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <FiCheckCircle size={15} /> {submitting ? 'Submitting...' : 'Submit Verified Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
