const cloudinary = require('cloudinary').v2;

const requiredEnv = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET'
];

requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
});

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dmtnkenai',
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true 
});

// If CLOUDINARY_URL is present, the SDK handles it automatically.
// We just log it for verification.
if (process.env.CLOUDINARY_URL) {
  console.log(' [CLOUDINARY] Using full CLOUDINARY_URL for configuration');
}


if (process.env.NODE_ENV === 'development') {
  console.log(' Cloudinary configured successfully');
}

module.exports = cloudinary;