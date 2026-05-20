const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/statisticsController');
const auth = require('../middlewares/auth');

// Admin
router.get('/admin/overview', auth, ctrl.getAdminOverview);
router.get('/admin/checkin-trend', auth, ctrl.getAdminCheckinTrend);
router.get('/admin/major-coverage', auth, ctrl.getAdminMajorCoverage);
router.get('/admin/document-completion', auth, ctrl.getAdminDocumentCompletion);
router.get('/admin/notification-read-rate', auth, ctrl.getAdminNotificationReadRate);

// Teacher
router.get('/teacher/overview', auth, ctrl.getTeacherOverview);
router.get('/teacher/checkin-stats', auth, ctrl.getTeacherCheckinStats);
router.get('/teacher/student-checkin-detail', auth, ctrl.getTeacherStudentCheckinDetail);
router.get('/teacher/document-progress', auth, ctrl.getTeacherDocumentProgress);
router.get('/teacher/score-distribution', auth, ctrl.getTeacherScoreDistribution);

// Student
router.get('/student/overview', auth, ctrl.getStudentOverview);
router.get('/student/checkin-heatmap', auth, ctrl.getStudentCheckinHeatmap);
router.get('/student/document-progress', auth, ctrl.getStudentDocumentProgress);
router.get('/student/scores-summary', auth, ctrl.getStudentScoresSummary);

module.exports = router;
