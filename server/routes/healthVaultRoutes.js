const express = require('express');
const router = express.Router();
const {
  getMyVault,
  logVitals,
  uploadLabReport,
  downloadLabReport,
  deleteLabReport,
  toggleDoctorConsent,
  getPatientVaultForDoctor,
  exportFhirBundle,
} = require('../controllers/healthVaultController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.get('/my-vault', protect, authorize('patient'), getMyVault);
router.post('/vitals', protect, authorize('patient'), logVitals);
router.post('/lab-reports', protect, authorize('patient'), upload.single('file'), uploadLabReport);
router.get('/lab-reports/:id/download', protect, downloadLabReport);
router.delete('/lab-reports/:id', protect, authorize('patient'), deleteLabReport);
router.post('/consent', protect, authorize('patient'), toggleDoctorConsent);
router.get('/fhir-export', protect, authorize('patient'), exportFhirBundle);
router.get('/patient/:patientId', protect, authorize('doctor'), getPatientVaultForDoctor);

module.exports = router;
