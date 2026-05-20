const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const pool = require('../config/db');

// 获取通知列表
router.get('/notifications', auth, async (req, res) => {
  try {
    const { userId } = req.user;
    const { page = 1, pageSize = 10, type } = req.query;
    const offset = (page - 1) * pageSize;
    let whereClause = 'WHERE un.user_id = ?';
    let whereParams = [userId];
    if (type) { whereClause += ' AND n.type = ?'; whereParams.push(type); }
    const [notifications] = await pool.promise().query(
      `SELECT n.id, n.title, n.content, n.type, n.publish_time, un.status FROM notifications n JOIN user_notifications un ON n.id = un.notification_id ${whereClause} ORDER BY n.publish_time DESC LIMIT ? OFFSET ?`,
      [...whereParams, parseInt(pageSize), offset]
    );
    const [totalResult] = await pool.promise().query(
      `SELECT COUNT(*) as total FROM user_notifications un JOIN notifications n ON un.notification_id = n.id ${whereClause}`,
      whereParams
    );
    const total = totalResult[0].total;
    const list = notifications.map(n => ({ notificationId: n.id.toString(), title: n.title, content: n.content, type: n.type, publishTime: n.publish_time, status: n.status }));
    res.status(200).json({ code: 200, message: '获取成功', data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) { console.error('获取通知列表失败:', error); res.status(500).json({ code: 500, message: '获取失败', error: error.message }); }
});

// 标记通知已读
router.put('/notifications/:notificationId/read', auth, async (req, res) => {
  try {
    const { userId } = req.user;
    const { notificationId } = req.params;

    // 检查通知是否存在
    const [notifications] = await pool.promise().query(
      'SELECT id FROM notifications WHERE id = ?',
      [notificationId]
    );

    if (notifications.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '标记失败',
        error: '通知不存在'
      });
    }

    // 标记通知已读
    await pool.promise().query(
      'UPDATE user_notifications SET status = ? WHERE user_id = ? AND notification_id = ?',
      ['read', userId, notificationId]
    );

    res.status(200).json({
      code: 200,
      message: '标记成功',
      data: {
        notificationId,
        status: 'read'
      }
    });
  } catch (error) {
    console.error('标记通知已读失败:', error);
    res.status(500).json({
      code: 500,
      message: '标记失败',
      error: error.message
    });
  }
});

module.exports = router;