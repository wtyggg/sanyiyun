const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const auth = require('../middlewares/auth');
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 企业注册（需管理员审核）
router.post('/register', async (req, res) => {
  try {
    const { phone, password, name, companyName, industry, scale, address, contactPerson, position } = req.body;
    if (!phone || !password || !name || !companyName) {
      return res.status(400).json({ code: 400, message: '缺少必要参数', error: '手机号、密码、姓名、企业名称为必填' });
    }
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ code: 400, message: '手机号格式错误' });
    }
    const [exist] = await pool.promise().query('SELECT id FROM users WHERE phone = ?', [phone]);
    if (exist.length > 0) return res.status(400).json({ code: 400, message: '手机号已注册' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const conn = await pool.promise().getConnection();
    try {
      await conn.beginTransaction();
      const [userR] = await conn.query('INSERT INTO users (phone, password, name, role) VALUES (?,?,?,?)', [phone, hashedPassword, name, 'company']);
      const userId = userR.insertId;
      const [compR] = await conn.query(
        'INSERT INTO companies (name, industry, scale, address, contact_person, contact_phone, status) VALUES (?,?,?,?,?,?,?)',
        [companyName, industry || '', scale || '', address || '', contactPerson || name, phone, 'pending']
      );
      const companyId = compR.insertId;
      await conn.query('INSERT INTO company_users (user_id, company_id, position) VALUES (?,?,?)', [userId, companyId, position || '']);
      await conn.commit();
      res.status(200).json({ code: 200, message: '注册成功，等待管理员审核' });
    } catch (e) { await conn.rollback(); throw e; }
    finally { conn.release(); }
  } catch (error) {
    console.error('企业注册失败:', error);
    res.status(500).json({ code: 500, message: '注册失败', error: error.message });
  }
});

// 企业登录
router.post('/login', async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) return res.status(400).json({ code: 400, message: '缺少必要参数' });
    const [users] = await pool.promise().query('SELECT * FROM users WHERE phone = ? AND role = ?', [phone, 'company']);
    if (users.length === 0) return res.status(401).json({ code: 401, message: '手机号或密码错误' });
    const user = users[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ code: 401, message: '手机号或密码错误' });
    const [cu] = await pool.promise().query('SELECT company_id, position FROM company_users WHERE user_id = ?', [user.id]);
    if (cu.length === 0) return res.status(403).json({ code: 403, message: '未关联企业' });
    const companyId = cu[0].company_id;
    const [comp] = await pool.promise().query('SELECT * FROM companies WHERE id = ?', [companyId]);
    if (comp.length === 0) return res.status(403).json({ code: 403, message: '企业不存在' });
    if (comp[0].status !== 'approved') {
      return res.status(403).json({ code: 403, message: '企业账号尚未通过审核', status: comp[0].status });
    }
    const token = jwt.sign({ userId: user.id, phone: user.phone, role: 'company', name: user.name }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.status(200).json({
      code: 200, message: '登录成功',
      data: {
        token,
        userInfo: {
          userId: user.id.toString(), name: user.name, phone: user.phone, role: 'company', avatar: user.avatar,
          companyId: companyId, companyName: comp[0].name, companyStatus: comp[0].status, position: cu[0].position
        }
      }
    });
  } catch (error) {
    console.error('企业登录失败:', error);
    res.status(500).json({ code: 500, message: '登录失败', error: error.message });
  }
});

// 需要认证的路由
router.use(auth);
router.get('/profile', companyController.getProfile);
router.put('/profile', companyController.updateProfile);
router.get('/students', companyController.getStudents);
router.post('/evaluations', companyController.evaluateStudent);
router.get('/evaluations', companyController.getEvaluations);
router.post('/jobs', companyController.postJob);
router.get('/jobs', companyController.getJobs);
router.put('/jobs/:jobId', companyController.updateJob);
router.get('/jobs/:jobId/applications', companyController.getApplications);
router.put('/applications/:applicationId', companyController.updateApplication);

// 企业发布通知
router.post('/notifications', companyController.publishNotification);

module.exports = router;
