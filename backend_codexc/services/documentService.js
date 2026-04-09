const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { Readable } = require('stream');
const path = require('path');


// Allowed MIME types
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];


// Multer configuration (memory storage)
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },

  fileFilter: (req, file, cb) => {
    if (!file || !file.mimetype) {
      return cb(new Error('Invalid file'));
    }

    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPEG, PNG, DOC, DOCX allowed.'));
    }
  }
});


// Upload to Cloudinary
const uploadToCloudinary = (fileBuffer, fileName, folder = 'employee-documents') => {
  return new Promise((resolve, reject) => {

    if (!fileBuffer) {
      return reject(new Error('File buffer is missing'));
    }

    // Clean file name (remove spaces & special chars)
    const baseName = path.parse(fileName).name
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]/g, '');

    const publicId = `${baseName}-${Date.now()}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'auto'
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error('Cloudinary upload failed'));

        resolve(result);
      }
    );

    // Convert buffer → readable stream safely
    Readable.from(fileBuffer).pipe(stream);
  });
};


module.exports = {
  upload,
  uploadToCloudinary
};