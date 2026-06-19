const express = require('express');
const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get count of unread notifications for currently logged-in employee
 * @access  Private
 */
router.get('/unread-count', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      'SELECT COUNT(*) AS unreadCount FROM notifications WHERE employee_id = ? AND is_read = 0',
      [req.user.employee_id]
    );
    res.json({ unreadCount: rows[0].unreadCount || 0 });
  } catch (error) {
    console.error('Fetch unread notifications count error:', error);
    res.status(500).json({ message: 'Server error retrieving unread count' });
  }
});

module.exports = router;
