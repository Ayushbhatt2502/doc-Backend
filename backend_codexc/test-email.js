require('dotenv').config();
const nodemailer = require('nodemailer');

async function testEmail() {
  const targetEmail = 'star.alternate.1@gmail.com';
  console.log('--- Targeted Diagnostic Test ---');
  console.log('Recipient:', targetEmail);
  console.log('Sender (USER):', process.env.EMAIL_USER);

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: `"Diagnostic Test" <${process.env.EMAIL_USER}>`,
      to: targetEmail,
      subject: 'Codex Alert: Diagnostic Test Success',
      html: `<h1>Diagnostic Success!</h1><p>Your email system is now correctly configured with your App Password.</p><p>Recipient: <b>${targetEmail}</b></p>`
    });
    console.log('✅ Success! Message sent: %s', info.messageId);
  } catch (error) {
    console.error('❌ Error occurred:');
    console.error('Message:', error.message);
  }
}

testEmail();
