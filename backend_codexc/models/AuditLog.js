const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: [true, 'Action is required'],
      trim: true,
      maxlength: [100, 'Action cannot exceed 100 characters']
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    },

    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null
    },

    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VerificationRequest',
      default: null
    },

    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    ip: {
      type: String,
      trim: true,
      default: null
    },

    userAgent: {
      type: String,
      trim: true,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'auditlogs'
  }
);


AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ userId: 1 });
AuditLogSchema.index({ employeeId: 1 });
AuditLogSchema.index({ requestId: 1 });


module.exports = mongoose.model('AuditLog', AuditLogSchema);