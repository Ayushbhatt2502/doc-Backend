const VerificationRequest = require('../models/VerificationRequest');
const Employee = require('../models/Employee');
const crypto = require('crypto');

// Generate token
const createVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Hash token
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// CREATE REQUEST
const createVerificationRequest = async (data, ip) => {
  const {
    organisationName,
    verifierName,
    verifierEmail,
    purpose,
    verificationCode
  } = data;

  if (!organisationName || !verifierName || !verifierEmail || !verificationCode) {
    throw new Error('Missing required fields');
  }

  const normalizedEmail = verifierEmail.toLowerCase().trim();

  const employee = await Employee.findOne({ verificationCode });
  if (!employee) {
    throw new Error('Invalid verification code');
  }

  const existing = await VerificationRequest.exists({
    employeeId: employee._id,
    verifierEmail: normalizedEmail,
    status: 'pending'
  });

  if (existing) {
    throw new Error('A pending request already exists for this email');
  }

  let rawToken, hashedToken;

  for (let i = 0; i < 3; i++) {
    rawToken = createVerificationToken();
    hashedToken = hashToken(rawToken);

    const exists = await VerificationRequest.exists({ token: hashedToken });
    if (!exists) break;
  }

  const tokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const request = await VerificationRequest.create({
    employeeId: employee._id,
    organisationName: organisationName.trim(),
    verifierName: verifierName.trim(),
    verifierEmail: normalizedEmail,
    purpose: purpose?.trim(),
    token: hashedToken, 
    tokenExpiry,
    ipAddress: ip
  });

  return {
    request,
    employee,
    token: rawToken 
  };
};


const verifyRequestToken = async (token) => {
  if (!token) throw new Error('Token is required');

  const hashedToken = hashToken(token);

  const request = await VerificationRequest.findOne({ token: hashedToken })
    .populate('employeeId');

  if (!request) throw new Error('Invalid token');

  if (request.status !== 'pending') {
    throw new Error(`Request already ${request.status}`);
  }

  if (request.tokenExpiry < new Date()) {
    throw new Error('Token expired');
  }

  return request;
};

module.exports = {
  createVerificationRequest,
  verifyRequestToken
};