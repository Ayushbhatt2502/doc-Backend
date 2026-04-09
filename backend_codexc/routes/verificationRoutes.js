const express = require('express');

const {
  submitVerificationRequest,
  approveRequest,
  rejectRequest,
  getAllRequests,
  getRequestById,
  adminApproveRequest,
  adminRejectRequest,
} = require('../controllers/verificationController');

const { protect } = require('../middleware/authMiddleware');
const { limiter, verificationLimiter } = require('../middleware/rateLimiter');
const { verifyCaptcha } = require('../middleware/captchaMiddleware');

const router = express.Router();




router.post(
  '/',
  verificationLimiter,
  submitVerificationRequest
);

router.get(
  '/approve/:token',
  verificationLimiter,
  approveRequest
);

router.get(
  '/reject/:token',
  verificationLimiter,
  rejectRequest
);




router.use('/admin', limiter, protect);

router.get('/admin/requests', getAllRequests);
router.get('/admin/requests/:id', getRequestById);
router.put('/admin/requests/:id/approve', adminApproveRequest);
router.put('/admin/requests/:id/reject', adminRejectRequest);

module.exports = router;