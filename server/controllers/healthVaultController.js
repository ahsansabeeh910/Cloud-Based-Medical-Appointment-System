const User = require('../models/User');
const Doctor = require('../models/Doctor');
const LabReport = require('../models/LabReport');
const AuditLog = require('../models/AuditLog');
const Prescription = require('../models/Prescription');
const { uploadToS3, getSignedUrl } = require('../utils/s3');

/**
 * Generate a deterministic-looking 14-digit ABHA-style Health ID (e.g., 91-4821-7390-1124)
 */
const generateAbhaHealthId = () => {
  const rand4 = () => Math.floor(1000 + Math.random() * 9000);
  return `91-${rand4()}-${rand4()}-${rand4()}`;
};

const ensureHealthId = async (user) => {
  if (!user.healthId) {
    user.healthId = generateAbhaHealthId();
    await user.save();
  }
  return user.healthId;
};

/**
 * @desc    Get patient's Health Vault (ABHA ID, vitalsLog, labReports, consentGrantedDoctors, auditLogs)
 * @route   GET /api/health-vault/my-vault
 * @access  Private (Patient)
 */
const getMyVault = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const healthId = await ensureHealthId(user);
    const labReports = await LabReport.find({ patientId: user._id }).sort({ uploadedAt: -1 });
    const auditLogs = await AuditLog.find({ patientId: user._id }).sort({ timestamp: -1 }).limit(25);
    const allDoctors = await Doctor.find().populate('userId', 'name email').select('userId specialization hospital');

    res.status(200).json({
      success: true,
      data: {
        healthId,
        abhaAddress: `${user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}@abdm`,
        vitalsLog: (user.vitalsLog || []).slice(-12),
        consentGrantedDoctors: user.consentGrantedDoctors || [],
        labReports,
        auditLogs,
        availableDoctors: allDoctors
          .filter((d) => d.userId)
          .map((d) => ({
            doctorProfileId: d._id,
            doctorUserId: d.userId._id,
            doctorName: d.userId.name,
            specialization: d.specialization,
            hospital: d.hospital,
          })),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Log a timestamped vitals reading
 * @route   POST /api/health-vault/vitals
 * @access  Private (Patient)
 */
const logVitals = async (req, res, next) => {
  try {
    const { systolic, diastolic, heartRate, bloodSugar, weight, spO2 } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const entry = {
      recordedAt: new Date(),
      systolic: systolic ? Number(systolic) : undefined,
      diastolic: diastolic ? Number(diastolic) : undefined,
      heartRate: heartRate ? Number(heartRate) : undefined,
      bloodSugar: bloodSugar ? Number(bloodSugar) : undefined,
      weight: weight ? Number(weight) : undefined,
      spO2: spO2 ? Number(spO2) : undefined,
    };

    user.vitalsLog.push(entry);

    // Sync latest snapshot into medicalHistory for quick doctor viewing
    if (entry.systolic && entry.diastolic) {
      user.medicalHistory.bloodPressure = `${entry.systolic}/${entry.diastolic} mmHg`;
    }
    if (entry.weight) {
      user.medicalHistory.weight = `${entry.weight} kg`;
    }
    await user.save();

    await AuditLog.create({
      patientId: user._id,
      actorId: user._id,
      actorName: user.name,
      actorRole: 'patient',
      action: 'VITALS_LOGGED',
      details: `Recorded BP: ${entry.systolic || '-'}/${entry.diastolic || '-'}, HR: ${entry.heartRate || '-'}, Sugar: ${entry.bloodSugar || '-'}`,
    });

    res.status(201).json({
      success: true,
      message: 'Vitals reading logged to longitudinal timeline',
      data: user.vitalsLog.slice(-12),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload a Patient Lab Report to Amazon S3 (lab-reports/ prefix)
 * @route   POST /api/health-vault/lab-reports
 * @access  Private (Patient)
 */
const uploadLabReport = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF or image lab report' });
    }
    const { title, category, notes } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Report title is required' });
    }

    const { key } = await uploadToS3(req.file, 'lab-reports');

    const report = await LabReport.create({
      patientId: req.user._id,
      title: title.trim(),
      category: category || 'Blood Test',
      fileUrl: key,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      notes: notes || '',
    });

    await AuditLog.create({
      patientId: req.user._id,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'patient',
      action: 'LAB_REPORT_UPLOADED',
      details: `Uploaded "${report.title}" (${report.category}) to AWS S3 Vault`,
    });

    res.status(201).json({
      success: true,
      message: 'Lab report uploaded securely to AWS S3 Vault!',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download Lab Report via 1-hour Pre-Signed S3 URL (checks ABDM Consent for Doctors)
 * @route   GET /api/health-vault/lab-reports/:id/download
 * @access  Private (Patient owner or Consented Doctor)
 */
const downloadLabReport = async (req, res, next) => {
  try {
    const report = await LabReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Lab report not found' });
    }

    const isOwner = report.patientId.toString() === req.user._id.toString();
    let isConsentedDoctor = false;

    if (!isOwner && req.user.role === 'doctor') {
      const patient = await User.findById(report.patientId).select('consentGrantedDoctors');
      isConsentedDoctor = (patient?.consentGrantedDoctors || []).some(
        (c) => c.doctorUserId?.toString() === req.user._id.toString()
      );
    }

    if (!isOwner && !isConsentedDoctor) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied — Patient has not granted ABDM consent to view their Lab Vault',
      });
    }

    const signedUrl = await getSignedUrl(report.fileUrl, 3600);

    await AuditLog.create({
      patientId: report.patientId,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'LAB_REPORT_VIEWED',
      details: `${req.user.role === 'doctor' ? 'Doctor' : 'Patient'} accessed "${report.title}" via 1-hr S3 Pre-Signed URL`,
    });

    res.status(200).json({
      success: true,
      data: {
        _id: report._id,
        title: report.title,
        fileName: report.fileName,
        downloadUrl: signedUrl,
        expiresIn: '1 hour',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a Lab Report from Patient's Vault
 * @route   DELETE /api/health-vault/lab-reports/:id
 * @access  Private (Patient owner)
 */
const deleteLabReport = async (req, res, next) => {
  try {
    const report = await LabReport.findOneAndDelete({
      _id: req.params.id,
      patientId: req.user._id,
    });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Lab report not found' });
    }
    res.status(200).json({ success: true, message: 'Lab report removed from vault' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Grant or Revoke ABDM Record Access Consent for a Doctor
 * @route   POST /api/health-vault/consent
 * @access  Private (Patient)
 */
const toggleDoctorConsent = async (req, res, next) => {
  try {
    const { doctorUserId, doctorName, specialization, grant } = req.body;
    if (!doctorUserId) {
      return res.status(400).json({ success: false, message: 'doctorUserId is required' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const existingIdx = (user.consentGrantedDoctors || []).findIndex(
      (c) => c.doctorUserId?.toString() === doctorUserId.toString()
    );

    if (grant) {
      if (existingIdx === -1) {
        user.consentGrantedDoctors.push({
          doctorUserId,
          doctorName: doctorName || 'Doctor',
          specialization: specialization || '',
          grantedAt: new Date(),
        });
      }
    } else if (existingIdx !== -1) {
      user.consentGrantedDoctors.splice(existingIdx, 1);
    }

    await user.save();

    await AuditLog.create({
      patientId: user._id,
      actorId: user._id,
      actorName: user.name,
      actorRole: 'patient',
      action: grant ? 'CONSENT_GRANTED' : 'CONSENT_REVOKED',
      details: grant
        ? `Granted ABDM Lab Vault & Vitals access to ${doctorName || 'Doctor'}`
        : `Revoked ABDM Lab Vault & Vitals access from ${doctorName || 'Doctor'}`,
    });

    res.status(200).json({
      success: true,
      message: grant ? `ABDM Consent granted to ${doctorName}` : `ABDM Consent revoked from ${doctorName}`,
      data: user.consentGrantedDoctors,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Doctor views Patient's Health Vault (ABDM Consent Enforced)
 * @route   GET /api/health-vault/patient/:patientId
 * @access  Private (Doctor)
 */
const getPatientVaultForDoctor = async (req, res, next) => {
  try {
    const patient = await User.findById(req.params.patientId).select(
      'name email healthId medicalHistory vitalsLog consentGrantedDoctors'
    );
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    const isConsented = (patient.consentGrantedDoctors || []).some(
      (c) => c.doctorUserId?.toString() === req.user._id.toString()
    );

    if (!isConsented) {
      return res.status(200).json({
        success: true,
        consented: false,
        message: 'Patient has not granted ABDM consent to view their Lab Reports & Vitals History.',
        data: {
          patientName: patient.name,
          healthId: patient.healthId || 'Not Linked',
        },
      });
    }

    const labReports = await LabReport.find({ patientId: patient._id }).sort({ uploadedAt: -1 });

    await AuditLog.create({
      patientId: patient._id,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: 'doctor',
      action: 'VAULT_INSPECTED',
      details: `Dr. ${req.user.name} inspected longitudinal vitals & ${labReports.length} lab report(s) under ABDM consent`,
    });

    res.status(200).json({
      success: true,
      consented: true,
      data: {
        patientName: patient.name,
        healthId: patient.healthId || 'Not Linked',
        medicalHistory: patient.medicalHistory,
        vitalsLog: (patient.vitalsLog || []).slice(-12),
        labReports,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export Patient's Health Record in HL7 FHIR R4 Bundle JSON format
 * @route   GET /api/health-vault/fhir-export
 * @access  Private (Patient)
 */
const exportFhirBundle = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const healthId = await ensureHealthId(user);
    const prescriptions = await Prescription.find({ patientId: user._id }).sort({ uploadedAt: -1 });

    const entries = [
      {
        resource: {
          resourceType: 'Patient',
          id: user._id.toString(),
          identifier: [
            {
              system: 'https://healthid.ndhm.gov.in',
              value: healthId,
            },
          ],
          name: [{ text: user.name }],
          telecom: [
            { system: 'email', value: user.email },
            ...(user.phone ? [{ system: 'phone', value: user.phone }] : []),
          ],
        },
      },
      ...(user.vitalsLog || []).map((v, idx) => ({
        resource: {
          resourceType: 'Observation',
          id: `vitals-${idx + 1}`,
          status: 'final',
          category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] }],
          effectiveDateTime: v.recordedAt,
          component: [
            ...(v.systolic ? [{ code: { text: 'Systolic Blood Pressure' }, valueQuantity: { value: v.systolic, unit: 'mmHg' } }] : []),
            ...(v.diastolic ? [{ code: { text: 'Diastolic Blood Pressure' }, valueQuantity: { value: v.diastolic, unit: 'mmHg' } }] : []),
            ...(v.heartRate ? [{ code: { text: 'Heart Rate' }, valueQuantity: { value: v.heartRate, unit: 'bpm' } }] : []),
            ...(v.bloodSugar ? [{ code: { text: 'Blood Glucose' }, valueQuantity: { value: v.bloodSugar, unit: 'mg/dL' } }] : []),
            ...(v.weight ? [{ code: { text: 'Body Weight' }, valueQuantity: { value: v.weight, unit: 'kg' } }] : []),
            ...(v.spO2 ? [{ code: { text: 'Oxygen Saturation (SpO2)' }, valueQuantity: { value: v.spO2, unit: '%' } }] : []),
          ],
        },
      })),
      ...prescriptions.map((rx) => ({
        resource: {
          resourceType: 'MedicationRequest',
          id: rx._id.toString(),
          status: 'completed',
          intent: 'order',
          authoredOn: rx.uploadedAt,
          reasonCode: rx.diagnosis ? [{ text: rx.diagnosis }] : [],
          dosageInstruction: (rx.medicines || []).map((m) => ({
            text: `${m.name} ${m.dosage} — ${m.frequency} for ${m.duration}`,
          })),
        },
      })),
    ];

    await AuditLog.create({
      patientId: user._id,
      actorId: user._id,
      actorName: user.name,
      actorRole: 'patient',
      action: 'FHIR_EXPORTED',
      details: `Exported HL7 FHIR R4 Health Record Bundle (${entries.length} resources)`,
    });

    res.status(200).json({
      resourceType: 'Bundle',
      type: 'collection',
      timestamp: new Date().toISOString(),
      meta: {
        profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle'],
        source: 'MediConnect Cloud Healthcare Platform',
      },
      entry: entries,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyVault,
  logVitals,
  uploadLabReport,
  downloadLabReport,
  deleteLabReport,
  toggleDoctorConsent,
  getPatientVaultForDoctor,
  exportFhirBundle,
};
