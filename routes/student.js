const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const auth = require('../middlewares/auth');
const multer = require('multer');
const path = require('path');

// 配置文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../temp'));
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '_' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// 获取个人信息
router.get('/profile', auth, studentController.getProfile);

// 更新个人信息
router.put('/profile', auth, studentController.updateProfile);

// 提交实习信息
router.post('/internship', auth, studentController.submitInternship);

// 上传实习资料
router.post('/upload', auth, upload.single('file'), studentController.uploadDocument);

// 获取实习资料列表
router.get('/documents', auth, studentController.getDocuments);

// 打卡
router.post('/checkin', auth, upload.array('images', 10), studentController.checkin);

// 获取打卡历史
router.get('/checkin-history', auth, studentController.getCheckinHistory);

// 发送消息
router.post('/messages', auth, studentController.sendMessage);

// 获取消息列表
router.get('/messages', auth, studentController.getMessages);

// 测试打卡功能
router.get('/test-checkin', auth, studentController.testCheckin);

module.exports = router;