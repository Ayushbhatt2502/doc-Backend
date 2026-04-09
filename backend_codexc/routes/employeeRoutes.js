const express = require('express');
const {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  uploadDocument,
  getEmployeeDocuments,
  uploadDocumentByCode,
  getAllDocuments,
  verifyDocument,
  resendVerificationCode
} = require('../controllers/employeeController');

const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../services/documentService');
const { limiter, verificationLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(limiter);

// Public route for employees to upload docs via verification code
router.post(
  '/upload-by-code',
  verificationLimiter,
  upload.array('files', 10),
  uploadDocumentByCode
);

router.post(
  '/request-code',
  verificationLimiter,
  resendVerificationCode
);

router.use(protect);

router.get('/documents', getAllDocuments);
router.patch('/documents/:id/verify', verifyDocument);

router.post('/', createEmployee);




router.get('/', getEmployees);

router.post(
  '/:id/documents',
  verificationLimiter,
  upload.array('files', 10),
  uploadDocument
);

// Get documents
router.get('/:id/documents', getEmployeeDocuments);


router.route('/:id')
  .get(getEmployeeById)
  .put(updateEmployee)
  .delete(deleteEmployee);

module.exports = router;