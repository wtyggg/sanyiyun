const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middlewares/auth');

// 获取个人信息
router.get('/profile', auth, adminController.getProfile);

// 获取仪表板数据
router.get('/dashboard', auth, adminController.getDashboard);

// 设置权限
router.put('/roles', auth, adminController.setRoles);

// 管理账号（添加账号）
router.post('/accounts', auth, adminController.addAccount);

// 更新账号
router.put('/accounts/:userId', auth, adminController.updateAccount);

// 删除账号
router.delete('/accounts/:userId', auth, adminController.deleteAccount);

// 发布通知
router.post('/notifications', auth, adminController.publishNotification);

// 学生管理
router.get('/students', auth, adminController.getStudents);
router.post('/students', auth, adminController.addStudent);
router.put('/students/:studentId', auth, adminController.updateStudent);
router.delete('/students/:studentId', auth, adminController.deleteStudent);
router.post('/students/:studentId/reset-password', auth, adminController.resetStudentPassword);

// 管理员操作日志
router.get('/logs', auth, adminController.getAdminLogs);

// 学生分配管理
router.get('/teachers', auth, adminController.getTeachers);
router.get('/assignments', auth, adminController.getAssignments);
router.get('/students/unassigned', auth, adminController.getUnassignedStudents);
router.post('/assignments', auth, adminController.assignStudent);
router.delete('/assignments/:assignmentId', auth, adminController.unassignStudent);

// 企业管理
router.get('/companies', auth, adminController.getCompanies);
router.put('/companies/:companyId/review', auth, adminController.reviewCompany);

module.exports = router;