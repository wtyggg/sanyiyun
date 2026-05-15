const express = require('express');
const router = express.Router();
const teacherController = require('../controllers/teacherController');
const authMiddleware = require('../middlewares/auth');

// 应用认证中间件
router.use(authMiddleware);

// 测试路由 - 验证路由是否工作
router.get('/test', (req, res) => {
  res.json({ code: 200, message: '路由正常工作', user: req.user });
});

// 获取教师个人信息
router.get('/profile', teacherController.getProfile);

// 更新教师个人信息
router.put('/profile', teacherController.updateProfile);

// 获取教师分配的学生列表
router.get('/students', teacherController.getStudents);

// 获取学生打卡记录
router.get('/students/:studentId/checkins', teacherController.getStudentCheckins);

// 为打卡记录添加评论
router.post('/checkins/:checkinId/comments', teacherController.addComment);

// 获取学生实习资料列表
router.get('/students/:studentId/documents', teacherController.getStudentDocuments);

// 鉴定实习资料
router.post('/documents/:documentId/appraise', teacherController.appraiseDocument);

// 批量删除打卡记录
router.post('/checkins/batch-delete', teacherController.deleteCheckinsBatch);

// 按日期删除打卡记录
router.post('/checkins/delete-by-date', teacherController.deleteCheckinsByDate);

// 删除学生所有打卡记录
router.post('/checkins/delete-all', teacherController.deleteAllCheckins);

// 获取操作日志
router.get('/operation-logs', teacherController.getOperationLogs);

// 删除单个打卡记录
router.delete('/checkins/delete/:checkinId', teacherController.deleteCheckin);

module.exports = router;
