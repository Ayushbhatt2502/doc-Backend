const AuditLog = require('../models/AuditLog');

const logAudit = async ({
  action,
  userId = null,
  employeeId = null,
  requestId = null,
  details = {},
  ip = null,
  userAgent = null
} = {}) => {

  try {
    if (!action) {
      console.warn('Audit log skipped: action is required');
      return;
    }

    const logData = {
      action,
      userId,
      employeeId,
      requestId,
      details: typeof details === 'object' ? details : {},
      ip,
      userAgent
    };

    // Non-blocking
    AuditLog.create(logData).catch(err => {
      console.error('Audit log async error:', err.message);
    });

  } catch (error) {
    console.error('Audit log failed:', error.message);
  }
};

module.exports = logAudit;