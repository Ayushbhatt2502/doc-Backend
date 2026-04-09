require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('./models/Admin');
const generateUniqueCode = require('./utils/generateCode');

async function fixAdmins() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to DB');

  const emails = ['star.alternate.1@gmail.com', 'sgesportsblizzy@gmail.com'];
  
  for (const email of emails) {
    let admin = await Admin.findOne({ email });
    if (admin) {
      admin.role = 'admin'; // Force admin role for test accounts
      if (!admin.verificationCode) {
        admin.verificationCode = generateUniqueCode();
      }
      await admin.save();
      console.log(`✅ Success! ${email} updated to ADMIN with code: ${admin.verificationCode}`);
    } else {
      console.log(`❌ Admin ${email} not found.`);
    }
  }

  await mongoose.disconnect();
}

fixAdmins();
