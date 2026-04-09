const axios = require('axios');

const verifyCaptcha = async (req, res, next) => {
  try {
    const { captchaToken } = req.body;

    
    if (!captchaToken) {
      return res.status(400).json({
        success: false,
        message: 'Captcha token is required'
      });
    }

  
    if (!process.env.RECAPTCHA_SECRET_KEY) {
      throw new Error('RECAPTCHA_SECRET_KEY not configured');
    }

    //  Send secure request (POST body, not URL)
    const response = await axios.post(
      'https://www.google.com/recaptcha/api/siteverify',
      null,
      {
        params: {
          secret: process.env.RECAPTCHA_SECRET_KEY,
          response: captchaToken,
          remoteip: req.ip 
        },
        timeout: 5000 
      }
    );

    const data = response.data;

  
    if (!data.success) {
      return res.status(400).json({
        success: false,
        message: 'Captcha verification failed'
      });
    }

    // Optional: score check (for reCAPTCHA v3)
    if (typeof data.score !== 'undefined' && data.score < 0.5) {
      return res.status(400).json({
        success: false,
        message: 'Captcha score too low (possible bot)'
      });
    }

    // Optional: action check (if using v3)
    if (data.action && data.action !== 'submit') {
      return res.status(400).json({
        success: false,
        message: 'Invalid captcha action'
      });
    }

    next();

  } catch (error) {
    console.error('Captcha error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Captcha verification failed (server error)'
    });
  }
};

module.exports = { verifyCaptcha };