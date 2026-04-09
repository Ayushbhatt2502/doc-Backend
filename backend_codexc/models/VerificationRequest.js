const mongoose = require('mongoose');

const VerificationRequestSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true
    },

    organisationName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    verifierName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    verifierEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email'
      ]
    },

    purpose: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },

    token: {
      type: String,
      required: true,
      unique: true
    },

    tokenExpiry: {
      type: Date,
      required: true
    },

    approvedAt: Date,
    rejectedAt: Date,

    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin'
    },

    ipAddress: {
      type: String
    }
  },
  {
    timestamps: true
  }
);


//  TTL index 
VerificationRequestSchema.index(
  { tokenExpiry: 1 },
  { expireAfterSeconds: 0 }
);

//  Prevent duplicate pending requests
VerificationRequestSchema.index(
  { employeeId: 1, verifierEmail: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'pending' }
  }
);

module.exports = mongoose.model('VerificationRequest', VerificationRequestSchema);