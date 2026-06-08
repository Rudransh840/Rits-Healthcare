const express = require('express');
const router = express.Router();
const { sendEmail } = require('../utils/emailService');

router.get('/test-email', async (req, res) => {
    const success = await sendEmail(
        process.env.EMAIL_USER,
        'RITES Healthcare Test',
        `
        <h2>Email Service Working ✅</h2>
        <p>This email was sent from the RITES Healthcare backend.</p>
        `
    );

    if (success) {
        res.json({ success: true, message: 'Email sent successfully' });
    } else {
        res.status(500).json({ success: false, message: 'Email failed' });
    }
});

module.exports = router;