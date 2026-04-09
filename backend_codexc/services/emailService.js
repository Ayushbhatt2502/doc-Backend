const nodemailer = require('nodemailer');

const sendVerificationEmail = async (to, employeeName, status, documentType) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const isVerified = status === 'verified';
    const subject = isVerified 
      ? `Document Verified: ${documentType}` 
      : `Document Rejected: ${documentType}`;

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 20px auto; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: ${isVerified ? '#1abc9c' : '#e74c3c'}; padding: 30px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 2px;">Document ${status.toUpperCase()}</h1>
        </div>
        <div style="padding: 40px; line-height: 1.6; color: #333;">
          <h2 style="color: #2c3e50; margin-top: 0;">Hello ${employeeName},</h2>
          <p>Your <strong>${documentType}</strong> submission has been processed by our verification team.</p>
          
          <div style="background-color: #f8f9fa; border-left: 4px solid ${isVerified ? '#1abc9c' : '#e74c3c'}; padding: 20px; margin: 25px 0;">
            <p style="margin: 0; font-size: 16px;">
              <strong>Status:</strong> <span style="color: ${isVerified ? '#1abc9c' : '#e74c3c'}; font-weight: bold;">${status.toUpperCase()}</span>
            </p>
          </div>

          <p>${isVerified 
            ? 'Great news! Your document meets all requirements and has been officially verified.' 
            : 'Unfortunately, your document was rejected. This is usually due to poor image quality or missing information. Please re-upload a clear copy using the portal.'}</p>
        </div>
        <div style="background-color: #f1f2f6; padding: 20px; text-align: center; font-size: 12px; color: #7f8c8d;">
          &copy; ${new Date().getFullYear()} Codex Team. This is a security notification.
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"Codex Verification" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('[EMAIL] Verification email sent: ' + info.response);
    return true;
  } catch (error) {
    console.error('[EMAIL] Verification email error: ', error);
    return false;
  }
};

const sendWelcomeEmail = async (to, employeeName, verificationCode) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const subject = `Welcome to Codex! Your Verification Code Inside`;
    const uploadUrl = `${process.env.BASE_URL?.replace(':5000', ':5173')}/upload`; 

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 20px auto; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
        <div style="background-color: #2c3e50; padding: 30px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 24px; letter-spacing: 1px;">Welcome to Codex</h1>
        </div>
        <div style="padding: 40px; line-height: 1.6; color: #333;">
          <h2 style="color: #2c3e50; margin-top: 0;">Hello ${employeeName},</h2>
          <p>Your profile has been created. To complete your onboarding, please upload your required documents.</p>
          
          <div style="background-color: #f8f9fa; border-left: 4px solid #1abc9c; padding: 20px; margin: 30px 0; text-align: center;">
            <p style="margin: 0; color: #7f8c8d; text-transform: uppercase; font-size: 12px; font-weight: bold; letter-spacing: 1px;">Your Unique Verification Code</p>
            <h1 style="margin: 10px 0 0; color: #1abc9c; font-size: 36px; letter-spacing: 4px;">${verificationCode}</h1>
          </div>

          <p>Go to the portal to upload your documents:</p>
          <div style="text-align: center; margin: 35px 0;">
            <a href="${uploadUrl}" style="background-color: #1abc9c; color: white; padding: 15px 35px; text-decoration: none; border-radius: 30px; font-weight: bold; font-size: 16px; display: inline-block;">Portal Upload</a>
          </div>
        </div>
        <div style="background-color: #f1f2f6; padding: 20px; text-align: center; font-size: 12px; color: #7f8c8d;">
          &copy; ${new Date().getFullYear()} Codex Team.
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"Codex Onboarding" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('[EMAIL] Welcome Email sent: ' + info.response);
    return true;
  } catch (error) {
    console.error('[EMAIL] Welcome Email error: ', error);
    return false;
  }
};

const sendUploadConfirmation = async (to, employeeName, documentType) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const subject = `Document Received: ${documentType}`;

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 20px auto; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #2c3e50; padding: 20px; text-align: center; color: white;">
          <h2 style="margin: 0;">Upload Success</h2>
        </div>
        <div style="padding: 40px; line-height: 1.6; color: #333;">
          <h3 style="color: #2c3e50; margin-top: 0;">Hello ${employeeName},</h3>
          <p>We've successfully received your <strong>${documentType}</strong>. Our admin team will review it shortly.</p>
          
          <div style="margin: 30px 0; padding: 20px; background-color: #f9f9f9; border-radius: 8px;">
            <p style="margin: 0;"><strong>Document:</strong> ${documentType}</p>
            <p style="margin: 5px 0 0;"><strong>Status:</strong> <span style="color: #f39c12; font-weight: bold;">PENDING REVIEW</span></p>
          </div>

          <p>You will receive another email once your document has been verified.</p>
        </div>
        <div style="background-color: #f1f2f6; padding: 20px; text-align: center; font-size: 11px; color: #95a5a6;">
          Codex Verification System - Automated Confirmation
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"Codex Verification" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('[EMAIL] Upload Confirmation sent: ' + info.response);
    return true;
  } catch (error) {
    console.error('[EMAIL] Upload Confirmation error: ', error);
    return false;
  }
};

const sendLoginAlert = async (to, userName, securityCode) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const subject = `Security Alert: New Login to Codex Portal`;
    const time = new Date().toLocaleString();

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 10px; padding: 30px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #2c3e50;">Recent Sign-in</h2>
        </div>
        <p>Hello <strong>${userName}</strong>,</p>
        <p>Your Codex account was just accessed from a new session.</p>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Time:</strong> ${time}</p>
          <p style="margin: 5px 0;"><strong>Security Code:</strong> <span style="font-family: monospace; background: #eee; padding: 2px 5px; border-radius: 3px;">${securityCode}</span></p>
        </div>

        <p style="color: #666; font-size: 14px;">If this wasn't you, please contact the security team immediately.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eeeeee; font-size: 12px; color: #777777; text-align: center;">
          &copy; ${new Date().getFullYear()} Codex Verification System.
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"Codex Security" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('[EMAIL] Login Alert sent: ' + info.response);
    return true;
  } catch (error) {
    console.error('[EMAIL] Login Alert error: ', error);
    return false;
  }
};

module.exports = { 
  sendVerificationEmail,
  sendWelcomeEmail,
  sendLoginAlert,
  sendUploadConfirmation
};