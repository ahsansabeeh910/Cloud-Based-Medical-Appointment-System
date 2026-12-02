const Review = require('../models/Review');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');

/**
 * @desc    Submit a verified review for a completed appointment
 * @route   POST /api/doctors/:id/reviews
 * @access  Private (Patient only)
 */
const createDoctorReview = async (req, res, next) => {
  try {
    const doctorId = req.params.id;
    const { appointmentId, rating, comment } = req.body;

    if (!appointmentId || !rating) {
      return res.status(400).json({ success: false, message: 'appointmentId and rating (1-5) are required' });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      patientId: req.user._id,
      status: 'completed',
    });

    if (!appointment) {
      return res.status(400).json({
        success: false,
        message: 'Only patients with a completed appointment can submit a verified review',
      });
    }

    const resolvedDoctorId = appointment.doctorId || doctorId;

    const existing = await Review.findOne({ appointmentId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a review for this consultation',
      });
    }

    const review = await Review.create({
      appointmentId,
      doctorId: resolvedDoctorId,
      patientId: req.user._id,
      rating: Number(rating),
      comment: comment || '',
    });

    // Recalculate doctor's verified rating & totalRatings
    const allReviews = await Review.find({ doctorId: resolvedDoctorId });
    const avg =
      allReviews.reduce((acc, item) => acc + item.rating, 0) / (allReviews.length || 1);

    await Doctor.findByIdAndUpdate(resolvedDoctorId, {
      rating: Number(avg.toFixed(1)),
      totalRatings: allReviews.length,
    });

    res.status(201).json({
      success: true,
      message: 'Verified consultation review submitted! Thank you.',
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all verified reviews for a doctor
 * @route   GET /api/doctors/:id/reviews
 * @access  Public
 */
const getDoctorReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ doctorId: req.params.id })
      .populate('patientId', 'name')
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDoctorReview,
  getDoctorReviews,
};
