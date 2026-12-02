const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema
 * Represents both patients and doctors in the system.
 * Contains authentication credentials and basic profile information.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['patient', 'doctor', 'admin'],
        message: 'Role must be either patient, doctor, or admin',
      },
      default: 'patient',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    profilePicture: {
      type: String,
      default: '',
    },
    medicalHistory: {
      bloodGroup: { type: String, default: '' },
      allergies: { type: String, default: '' },
      chronicConditions: { type: String, default: '' },
      currentMedications: { type: String, default: '' },
      bloodPressure: { type: String, default: '' },
      weight: { type: String, default: '' },
      emergencyContact: { type: String, default: '' },
    },
    healthId: {
      type: String,
      trim: true,
      default: '',
    },
    vitalsLog: [
      {
        recordedAt: { type: Date, default: Date.now },
        systolic: { type: Number },
        diastolic: { type: Number },
        heartRate: { type: Number },
        bloodSugar: { type: Number },
        weight: { type: Number },
        spO2: { type: Number },
      },
    ],
    consentGrantedDoctors: [
      {
        doctorUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        doctorName: { type: String, default: '' },
        specialization: { type: String, default: '' },
        grantedAt: { type: Date, default: Date.now },
      },
    ],
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

/**
 * Pre-save hook to hash the password before saving to the database.
 * Only hashes if the password field has been modified.
 */
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Compare an entered password with the hashed password in the database.
 * @param {string} enteredPassword - The plain text password to compare.
 * @returns {Promise<boolean>} True if the passwords match, false otherwise.
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
