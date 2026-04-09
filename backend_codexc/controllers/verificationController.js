const VerificationRequest = require('../models/VerificationRequest');
const { createVerificationRequest, verifyRequestToken } = require('../services/verificationService');
const { sendVerificationEmail } = require('../services/emailService');
const logAudit = require('../utils/logger');

const submitVerificationRequest = async (req, res, next) => {
  try {
    const {
      organisationName,
      verifierName,
      verifierEmail,
      purpose,
      verificationCode
    } = req.body;

  
    if (!organisationName || !verifierName || !verifierEmail || !verificationCode) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

   
    const { request, employee, token } =
      await createVerificationRequest(req.body, req.ip);

  
    if (process.env.COMPANY_VERIFICATION_EMAIL) {
      const approveLink = `${process.env.BASE_URL}/api/v1/verification/approve/${token}`;
      const rejectLink = `${process.env.BASE_URL}/api/v1/verification/reject/${token}`;

      await sendVerificationEmail(
        process.env.COMPANY_VERIFICATION_EMAIL,
        approveLink,
        {
          organisationName,
          verifierName,
          verifierEmail,
          purpose,
          approveLink,
          rejectLink
        }
      );
    }

  
    await logAudit({
      action: 'VERIFICATION_REQUEST',
      requestId: request._id,
      employeeId: employee._id,
      details: { organisationName, verifierEmail },
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

   
    res.status(201).json({
      success: true,
      message: 'Verification request submitted successfully',
      token: token
    });

  } catch (error) {
    if (error.message === 'Invalid verification code') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
    next(error);
  }
};
const approveRequest = async (req, res, next) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token is required'
      });
    }

    const request = await verifyRequestToken(token);

    
    if (!request || request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Request already ${request?.status || 'invalid'}`
      });
    }

    request.status = 'approved';
    request.approvedAt = new Date();
    await request.save();

    await logAudit({
      action: 'VERIFICATION_APPROVED',
      requestId: request._id,
      employeeId: request.employeeId,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(200).json({
      success: true,
      message: 'Verification approved successfully'
    });

  } catch (error) {
    next(error); 
  }
};



// REJECT VIA TOKEN
const rejectRequest = async (req, res) => {
  try {
    const request = await verifyRequestToken(req.params.token);

    // Prevent reuse
    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Request already ${request.status}`
      });
    }

    request.status = 'rejected';
    request.rejectedAt = new Date();
    await request.save();

    await logAudit({
      action: 'VERIFICATION_REJECT',
      requestId: request._id,
      employeeId: request.employeeId,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ success: true, message: 'Verification rejected' });

  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};


// ADMIN - GET ALL REQUESTS
const getAllRequests = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { status } = req.query;
    const filter = status ? { status } : {};

    const [requests, total] = await Promise.all([
      VerificationRequest.find(filter)
        .populate('employeeId', 'firstName lastName email verificationCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      VerificationRequest.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: requests,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    next(error);
  }
};


// ADMIN - GET ONE REQUEST
const getRequestById = async (req, res, next) => {
  try {
    const request = await VerificationRequest.findById(req.params.id)
      .populate('employeeId');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    res.json({ success: true, data: request });

  } catch (error) {
    next(error);
  }
};


// ADMIN APPROVE
const adminApproveRequest = async (req, res, next) => {
  try {
    const request = await VerificationRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Request already ${request.status}`
      });
    }

    request.status = 'approved';
    request.approvedAt = new Date();
    await request.save();

    await logAudit({
      action: 'ADMIN_VERIFICATION_APPROVE',
      userId: req.admin._id,
      requestId: request._id,
      employeeId: request.employeeId,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ success: true, data: request });

  } catch (error) {
    next(error);
  }
};


// ADMIN REJECT
const adminRejectRequest = async (req, res, next) => {
  try {
    const request = await VerificationRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Request already ${request.status}`
      });
    }

    request.status = 'rejected';
    request.rejectedAt = new Date();
    await request.save();

    await logAudit({
      action: 'ADMIN_VERIFICATION_REJECT',
      userId: req.admin._id,
      requestId: request._id,
      employeeId: request.employeeId,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ success: true, data: request });

  } catch (error) {
    next(error);
  }
};


module.exports = {
  submitVerificationRequest,
  approveRequest,
  rejectRequest,
  getAllRequests,
  getRequestById,
  adminApproveRequest,
  adminRejectRequest
};