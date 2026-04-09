const crypto = require('crypto');

const generateUniqueCode = (length = 8, prefix = '') => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = crypto.randomBytes(length);

  let result = '';

  for (let i = 0; i < length; i++) {
    result += characters[bytes[i] % characters.length];
  }

  return prefix + result;
};

module.exports = generateUniqueCode;