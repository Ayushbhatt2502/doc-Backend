const Employee = require('../models/Employee');
const Document = require('../models/Document');
const generateUniqueCode = require('../utils/generateCode');
const logAudit = require('../utils/logger');
const { uploadToCloudinary } = require('../services/documentService');
const { sendVerificationEmail, sendWelcomeEmail, sendUploadConfirmation } = require('../services/emailService');

// CREATE EMPLOYEE
const createEmployee = async (req, res, next) => {
  try {
    const { firstName, lastName, email } = req.body;

    if (!firstName || !lastName || !email) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name and email are required'
      });
    }

    const existing = await Employee.exists({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Employee already exists'
      });
    }

    let verificationCode;
    for (let i = 0; i < 5; i++) {
      verificationCode = generateUniqueCode();
      const exists = await Employee.exists({ verificationCode });
      if (!exists) break;
    }

    const employee = await Employee.create({
      ...req.body,
      verificationCode
    });

    // Send Welcome Email with Verification Code
    try {
      await sendWelcomeEmail(
        employee.email,
        `${employee.firstName} ${employee.lastName}`,
        verificationCode
      );
      console.log(`Welcome email sent to ${employee.email}`);
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
      // We don't want to fail the whole creation if just the email fails, 
      // but the admin should know.
    }

    await logAudit({
      action: 'EMPLOYEE_CREATE',
      userId: req.admin?._id || null, 
      employeeId: employee._id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({ success: true, data: employee });

  } catch (error) {
    next(error);
  }
};

// GET EMPLOYEES
const getEmployees = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const [employees, total] = await Promise.all([
      Employee.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Employee.countDocuments()
    ]);

    // Attach document counts to each employee
    const employeesWithCounts = await Promise.all(employees.map(async (emp) => {
      const docCount = await Document.countDocuments({ employeeId: emp._id });
      return { ...emp._doc, docCount };
    }));

    res.json({
      success: true,
      data: employeesWithCounts,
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

// GET EMPLOYEE BY ID
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    res.json({ success: true, data: employee });

  } catch (error) {
    next(error);
  }
};

// UPDATE EMPLOYEE
const updateEmployee = async (req, res, next) => {
  try {
    delete req.body.verificationCode;
    delete req.body._id;

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    await logAudit({
      action: 'EMPLOYEE_UPDATE',
      userId: req.admin._id,
      employeeId: employee._id,
      details: req.body,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ success: true, data: employee });

  } catch (error) {
    next(error);
  }
};

// DELETE EMPLOYEE
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    await Document.deleteMany({ employeeId: employee._id });
    await employee.deleteOne(); 

    await logAudit({
      action: 'EMPLOYEE_DELETE',
      userId: req.admin._id,
      employeeId: employee._id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ success: true, message: 'Employee removed' });

  } catch (error) {
    next(error);
  }
};

// UPLOAD DOCUMENT (By Admin - with employee ID)
const uploadDocument = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const { type, documentNumber } = req.body;
    
    // Normalize fields into arrays if they're not
    const types = Array.isArray(type) ? type : [type];
    const numbers = Array.isArray(documentNumber) ? documentNumber : [documentNumber];

    const uploadedDocs = [];

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const result = await uploadToCloudinary(file.buffer, file.originalname);
      
      const document = await Document.create({
        employeeId: employee._id,
        type: types[i] || types[0] || 'Other',
        documentNumber: numbers[i] || numbers[0] || '',
        fileName: file.originalname,
        fileUrl: result.secure_url,
        cloudinaryPublicId: result.public_id,
        mimeType: file.mimetype,
        size: file.size,
        uploadedBy: req.admin?._id || null 
      });
      
      uploadedDocs.push(document);
    }

    res.status(201).json({ 
      success: true, 
      message: `${uploadedDocs.length} documents uploaded successfully`,
      data: uploadedDocs 
    });

  } catch (error) {
    next(error);
  }
};

// UPLOAD DOCUMENT BY CODE (By Employee - with verification code)
const uploadDocumentByCode = async (req, res, next) => {
  try {
    const { verificationCode, documentType, documentNumber } = req.body;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    if (!verificationCode) {
      return res.status(400).json({ success: false, message: 'Verification code is required' });
    }

    const code = verificationCode.toUpperCase();
    
    // Search for the user in both collections
    let user = await Employee.findOne({ verificationCode: code });
    let role = 'Employee';

    if (!user) {
      const Admin = require('../models/Admin');
      user = await Admin.findOne({ verificationCode: code });
      role = 'Admin';
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'Invalid verification code' });
    }

    // Normalize metadata fields into arrays
    const types = Array.isArray(documentType) ? documentType : [documentType];
    const numbers = Array.isArray(documentNumber) ? documentNumber : [documentNumber];

    const uploadedDocs = [];

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const result = await uploadToCloudinary(file.buffer, file.originalname);

      const document = await Document.create({
        employeeId: user._id, 
        type: types[i] || types[0],
        documentNumber: numbers[i] || numbers[0],
        fileName: file.originalname,
        fileUrl: result.secure_url,
        cloudinaryPublicId: result.public_id,
        mimeType: file.mimetype,
        size: file.size,
        uploadedBy: null 
      });
      
      uploadedDocs.push(document);
    }

    // Send Upload Confirmation Email (Only one email for the batch)
    try {
      const uniqueTypes = [...new Set(uploadedDocs.map(d => d.type))].join(', ');
      await sendUploadConfirmation(
        user.email,
        user.name || `${user.firstName} ${user.lastName}`,
        `${uniqueTypes} (${uploadedDocs.length} total files)`
      );
      console.log(`[EMAIL] Batch upload confirmation sent to ${role}: ${user.email}`);
    } catch (emailErr) {
      console.error('Failed to send upload confirmation email:', emailErr);
    }

    res.status(201).json({ 
      success: true, 
      message: `${uploadedDocs.length} documents uploaded successfully`,
      data: uploadedDocs 
    });

  } catch (error) {
    next(error);
  }
};

// GET DOCUMENTS
const getEmployeeDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find({ employeeId: req.params.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: documents });
  } catch (error) {
    next(error);
  }
};


// GET ALL DOCUMENTS (For Admin Dashboard)
const getAllDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find()
      .populate('employeeId', 'firstName lastName email')
      .sort({ createdAt: -1 });

    // Handle documents from self-registered users (stored in 'Admin' collection)
    const Admin = require('../models/Admin');
    const enrichedDocs = await Promise.all(documents.map(async (doc) => {
      // If populate failed (employeeId is null or missing details), check Admin collection
      if (!doc.employeeId || !doc.employeeId.email) {
        const userId = doc.employeeId?._id || doc.employeeId;
        if (userId) {
          const userFromAdmin = await Admin.findById(userId).select('name email');
          if (userFromAdmin) {
            const docObj = doc.toObject();
            docObj.employeeId = {
              firstName: userFromAdmin.name,
              lastName: '',
              email: userFromAdmin.email,
              _id: userFromAdmin._id
            };
            return docObj;
          }
        }
      }
      return doc;
    }));

    res.json({ success: true, data: enrichedDocs });
  } catch (error) {
    next(error);
  }
};

// VERIFY/REJECT DOCUMENT
const verifyDocument = async (req, res, next) => {
  try {
    const { status } = req.body; // 'verified' or 'rejected'
    const { id } = req.params;

    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const document = await Document.findById(id).populate('employeeId');
    if (!document) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    document.status = status;
    document.verifiedAt = status === 'verified' ? new Date() : null;
    await document.save();

    // Send Email
    if (document.employeeId && document.employeeId.email) {
      try {
        await sendVerificationEmail(
          document.employeeId.email,
          `${document.employeeId.firstName} ${document.employeeId.lastName}`,
          status,
          document.type
        );
        console.log(`Verification email sent to ${document.employeeId.email}`);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
      }
    }

    await logAudit({
      action: `DOCUMENT_${status.toUpperCase()}`,
      userId: req.admin._id,
      employeeId: document.employeeId._id,
      details: { documentId: document._id, type: document.type },
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ success: true, message: `Document ${status} successfully` });
  } catch (error) {
    next(error);
  }
};

// RESEND VERIFICATION CODE
const resendVerificationCode = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    // Search in both collections
    let user = await Employee.findOne({ email });
    let role = 'Employee';

    if (!user) {
      const Admin = require('../models/Admin');
      user = await Admin.findOne({ email });
      role = 'Admin';
    }

    if (!user) {
      console.log(`[AUTH] Resend failed: User not found for ${email}`);
      return res.status(404).json({ success: false, message: 'User with this email not found' });
    }

    if (!user.verificationCode) {
      // Generate one if it's an old admin account
      user.verificationCode = generateUniqueCode();
      await user.save();
    }

    // Send Welcome Email (which contains the code)
    try {
      await sendWelcomeEmail(
        user.email,
        user.name || `${user.firstName} ${user.lastName}`,
        user.verificationCode
      );
      console.log(`[AUTH] Resent ${role} verification code to: ${user.email}`);
      res.json({ success: true, message: 'Verification code sent to your email! ✅' });
    } catch (emailError) {
      console.error('Failed to resend verification code:', emailError);
      res.status(500).json({ success: false, message: 'Failed to send email. Please try again.' });
    }

  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  uploadDocument,
  uploadDocumentByCode,
  getEmployeeDocuments,
  getAllDocuments,
  verifyDocument,
  resendVerificationCode
};