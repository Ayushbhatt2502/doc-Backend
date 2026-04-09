const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const logAudit = require('../utils/logger');
const TokenBlacklist = require('../models/TokenBlacklist');
const { sendLoginAlert, sendWelcomeEmail } = require('../services/emailService');
const generateUniqueCode = require('../utils/generateCode');



const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined');
  }

  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};


// Register
const registerAdmin = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    const existingAdmin = await Admin.findOne({ email });

    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Admin already exists'
      });
    }

    const verificationCode = generateUniqueCode();
    
    // EVERYONE who registers via the public form is an employee. 
    // Admin status can NO LONGER be gained by registration.
    const role = 'employee';

    const admin = await Admin.create({ 
      name, 
      email, 
      password,
      verificationCode,
      role
    });


    try {
      await sendWelcomeEmail(admin.email, admin.name, verificationCode);
      console.log(`[AUTH] Welcome email sent to new ${role}: ${admin.email}`);
    } catch (emailErr) {
      console.error('Failed to send welcome email:', emailErr);
    }

    await logAudit({
      action: (role === 'admin' ? 'ADMIN_REGISTER' : 'EMPLOYEE_REGISTER'),
      userId: admin._id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({
      success: true,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        token: generateToken(admin._id)
      }
    });

  } catch (error) {
    next(error);
  }
};


// Login
const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Check against .env credentials
    const isEnvAdmin = 
      email === process.env.ADMIN_LOGIN_EMAIL && 
      password === process.env.ADMIN_LOGIN_PASSWORD;

    let admin;
    if (isEnvAdmin) {
      admin = await Admin.findOne({ email });
      if (!admin) {
        admin = await Admin.create({ 
          name: 'System Admin', 
          email: process.env.ADMIN_LOGIN_EMAIL, 
          password: process.env.ADMIN_LOGIN_PASSWORD,
          role: 'admin'
        });
      }
    } else {
      admin = await Admin.findOne({ email }).select('+password');
      if (!admin || !(await admin.comparePassword(password))) {
        console.warn(`[AUTH] Login Failed: email=${email} (Invalid Credentials or Not Found)`);
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }
      console.log(`[AUTH] Login matched database record for ${email}`);
    }

    await logAudit({
      action: 'ADMIN_LOGIN',
      userId: admin._id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    admin.password = undefined; // Hide password in response
    
    console.log(`[AUTH] Login Success: email=${email}, isAdmin=${isEnvAdmin}, userId=${admin._id}`);

    console.log(`[AUTH] Login Success: email=${email}, isAdmin=${isEnvAdmin}, userId=${admin._id}`);

    res.status(200).json({
      success: true,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        token: generateToken(admin._id),
        isAdmin: isEnvAdmin 
      }
    });

  } catch (error) {
    console.error(`[AUTH] Login Process Error: ${error.message}`);
    next(error);
  }
};


// Get Profile
const getMe = async (req, res, next) => {
  try {
    if (!req.admin?._id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const admin = await Admin.findById(req.admin._id).select('-password');

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    res.status(200).json({
      success: true,
      data: admin
    });

  } catch (error) {
    next(error);
  }
};


// Logout
const logoutAdmin = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'No token provided'
      });
    }

    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    await TokenBlacklist.create({
      token,
      expiresAt: new Date(decoded.exp * 1000)
    });

    await logAudit({
      action: 'ADMIN_LOGOUT',
      userId: req.admin._id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    next(error);
  }
};


module.exports = {
  registerAdmin,
  loginAdmin,
  getMe,
  logoutAdmin
};