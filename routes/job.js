const express = require('express');
const router = express.Router();
const jobController = require('../controllers/jobController');
const auth = require('../middlewares/auth');

// 所有路由都需要认证
router.use(auth);

// ==================== 管理员端 ====================
router.post('/', jobController.createJob);                        // 发布招聘
router.get('/admin/list', jobController.getAdminJobs);            // 管理员招聘列表
router.put('/:id', jobController.updateJob);                      // 编辑招聘
router.put('/:id/toggle', jobController.toggleJobStatus);         // 上架/下架
router.get('/:jobId/applications', jobController.getJobApplications);  // 查看投递列表
router.put('/applications/:applicationId/status', jobController.updateApplicationStatus);  // 更新投递状态

// ==================== 学生端 ====================
router.get('/student/list', jobController.getStudentJobs);        // 学生浏览招聘列表
router.get('/student/detail/:jobId', jobController.getJobDetail);  // 招聘详情
router.post('/student/:jobId/apply', jobController.applyJob);     // 投递岗位
router.get('/student/my-applications', jobController.getMyApplications);  // 我的投递

// ==================== 教师端 ====================
router.get('/teacher/applications', jobController.getTeacherApplications);  // 教师查看学生投递

module.exports = router;
