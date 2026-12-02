const mongoose = require('mongoose');

const labReportSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: [true, 'Report title is required'],
    trim: true,
    maxlength: 150,
  },
  category: {
    type: String,
    enum: ['Blood Test', 'X-Ray / Imaging', 'ECG / Cardiac', 'MRI / CT Scan', 'Pathology', 'Other'],
    default: 'Blood Test',
  },
  fileUrl: {
    type: String,
    required: true, // S3 object key under lab-reports/
  },
  fileName: {
    type: String,
    required: true,
  },
  fileType: {
    type: String,
    required: true,
  },
  notes: {
    type: String,
    trim: true,
    default: '',
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('LabReport', labReportSchema);
