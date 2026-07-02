const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

/**
 * Send an email.
 * @param {string}   to          - Recipient email address
 * @param {string}   subject     - Email subject
 * @param {string}   html        - HTML body content
 * @param {Array}    [attachments] - Optional Nodemailer attachments array
 *                                  e.g. [{ filename: 'letter.pdf', path: '/path/to/file.pdf' }]
 * @returns {Promise<boolean>}   - true if sent successfully, false otherwise
 */
const sendEmail = async (to, subject, html, attachments = []) => {
    try {
        const mailOptions = {
            from: `"RITES Healthcare" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            html,
        };

        if (attachments && attachments.length > 0) {
            mailOptions.attachments = attachments;
        }

        const info = await transporter.sendMail(mailOptions);

        console.log('Email sent:', info.messageId);
        return true;
    } catch (error) {
        console.error('Email error:', error);
        return false;
    }
};

module.exports = { sendEmail };