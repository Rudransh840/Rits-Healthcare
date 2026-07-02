const express = require('express');
const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/notifications
 * @desc    Get paginated notifications for the authenticated user
 * @access  Private
 */
router.get('/', verifyToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;
    const page = parseInt(req.query.page, 10) || 1;
    const offset = (page - 1) * limit;

    const [rows] = await db.promise().query(
      `SELECT * FROM notifications 
       WHERE recipient_id = ? 
       ORDER BY created_at DESC, id DESC 
       LIMIT ? OFFSET ?`,
      [req.user.id, limit, offset]
    );

    const mapped = rows.map(r => ({
      id: r.id,
      title: r.title,
      message: r.message,
      notificationType: r.notification_type,
      actionUrl: r.action_url,
      claimId: r.claim_id,
      isRead: r.is_read === 1,
      createdAt: r.created_at,
      readAt: r.read_at
    }));

    res.json(mapped);
  } catch (error) {
    console.error('Fetch notifications error:', error);
    res.status(500).json({ message: 'Server error retrieving notifications' });
  }
});

/**
 * @route   GET /api/notifications/count
 * @desc    Get count of unread notifications for currently logged-in user
 * @access  Private
 */
router.get('/count', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      'SELECT COUNT(*) AS unread FROM notifications WHERE recipient_id = ? AND is_read = 0',
      [req.user.id]
    );
    res.json({ unread: rows[0].unread || 0 });
  } catch (error) {
    console.error('Fetch count error:', error);
    res.status(500).json({ message: 'Server error retrieving notification count' });
  }
});

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get count of unread notifications (legacy compatibility)
 * @access  Private
 */
router.get('/unread-count', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      'SELECT COUNT(*) AS unreadCount FROM notifications WHERE recipient_id = ? AND is_read = 0',
      [req.user.id]
    );
    res.json({ unreadCount: rows[0].unreadCount || 0 });
  } catch (error) {
    console.error('Fetch unreadCount error:', error);
    res.status(500).json({ message: 'Server error retrieving unread count' });
  }
});

/**
 * @route   PUT /api/notifications/:id/read
 * @desc    Mark a single notification as read (with recipient ownership validation)
 * @access  Private
 */
router.put('/:id/read', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Check ownership of the notification
    const [rows] = await db.promise().query(
      'SELECT recipient_id FROM notifications WHERE id = ?',
      [id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (rows[0].recipient_id !== req.user.id) {
      return res.status(403).json({ message: 'Access Denied: You do not own this notification' });
    }

    await db.promise().query(
      'UPDATE notifications SET is_read = 1, read_at = UTC_TIMESTAMP() WHERE id = ?',
      [id]
    );

    res.json({ message: 'Notification marked as read successfully' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ message: 'Server error marking notification as read' });
  }
});

/**
 * @route   PUT /api/notifications/read-all
 * @desc    Mark all unread notifications for the authenticated user as read
 * @access  Private
 */
router.put('/read-all', verifyToken, async (req, res) => {
  try {
    await db.promise().query(
      'UPDATE notifications SET is_read = 1, read_at = UTC_TIMESTAMP() WHERE recipient_id = ? AND is_read = 0',
      [req.user.id]
    );
    res.json({ message: 'All notifications marked as read successfully' });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ message: 'Server error marking all notifications as read' });
  }
});

module.exports = router;
