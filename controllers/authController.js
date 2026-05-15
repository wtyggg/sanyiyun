const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const redis = require('../config/redis');

// 生成随机验证码
const generateCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// 注册
const register = async (req, res) => {
  try {
    const { phone, password, code, role, name, studentId, teacherId, adminId, major, class: studentClass, department } = req.body;

    // 验证参数
    if (!phone || !password || !code || !role || !name) {
      return res.status(400).json({
        code: 400,
        message: '注册失败',
        error: '缺少必要参数'
      });
    }

    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        code: 400,
        message: '注册失败',
        error: '手机号格式错误'
      });
    }

    // 验证验证码
    const storedCode = await redis.get(`code:${phone}`);
    if (!storedCode || storedCode !== code) {
      return res.status(400).json({
        code: 400,
        message: '注册失败',
        error: '验证码错误'
      });
    }

    // 检查手机号是否已注册
    const [users] = await pool.promise().query('SELECT * FROM users WHERE phone = ?', [phone]);
    if (users.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '注册失败',
        error: '手机号已被注册'
      });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 开始事务
    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 创建用户
      const [userResult] = await connection.query(
        'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
        [phone, hashedPassword, name, role]
      );

      const userId = userResult.insertId;

      // 根据角色创建对应表记录
      if (role === 'student' && studentId) {
        await connection.query(
          'INSERT INTO students (user_id, student_id, major, class) VALUES (?, ?, ?, ?)',
          [userId, studentId, major || '', studentClass || '']
        );
      } else if (role === 'teacher' && teacherId) {
        await connection.query(
          'INSERT INTO teachers (user_id, teacher_id, department) VALUES (?, ?, ?)',
          [userId, teacherId, department || '']
        );
      } else if (role === 'admin' && adminId) {
        await connection.query(
          'INSERT INTO admins (user_id, admin_id) VALUES (?, ?)',
          [userId, adminId]
        );
      }

      await connection.commit();

      res.status(200).json({
        code: 200,
        message: '注册成功',
        data: {
          userId: userId.toString(),
          name,
          phone,
          role
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('注册失败:', error);
    res.status(500).json({
      code: 500,
      message: '注册失败',
      error: error.message
    });
  }
};

// 登录
const login = async (req, res) => {
  try {
    const { phone, password, role } = req.body;

    console.log('登录请求参数:', { phone, role });

    // 验证参数
    if (!phone || !password || !role) {
      console.log('缺少必要参数:', { phone, password, role });
      return res.status(400).json({
        code: 400,
        message: '登录失败',
        error: '缺少必要参数'
      });
    }

    // 查找用户
    const [users] = await pool.promise().query(
      'SELECT * FROM users WHERE phone = ? AND role = ?',
      [phone, role]
    );

    console.log('查询用户结果:', users);

    if (users.length === 0) {
      console.log('用户不存在:', { phone, role });
      return res.status(401).json({
        code: 401,
        message: '登录失败',
        error: '手机号或密码错误'
      });
    }

    const user = users[0];

    // 验证密码
    console.log('密码验证:', { password, storedPassword: user.password });
    console.log('bcrypt版本:', bcrypt.version);

    // 尝试直接生成哈希值进行测试
    const testHash = await bcrypt.hash('123456', 10);
    console.log('测试哈希值:', testHash);

    const isPasswordValid = await bcrypt.compare(password, user.password);
    console.log('密码验证结果:', isPasswordValid);

    // 尝试使用测试哈希值验证
    const testValid = await bcrypt.compare('123456', testHash);
    console.log('测试哈希值验证结果:', testValid);

    if (!isPasswordValid) {
      return res.status(401).json({
        code: 401,
        message: '登录失败',
        error: '手机号或密码错误'
      });
    }

    // 生成JWT令牌
    const token = jwt.sign(
      {
        userId: user.id,
        phone: user.phone,
        role: user.role,
        name: user.name
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN
      }
    );

    // 获取用户详细信息
    let userInfo = {
      userId: user.id.toString(),
      name: user.name,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar
    };

    // 根据角色获取额外信息
    if (role === 'student') {
      const [students] = await pool.promise().query(
        'SELECT student_id, major, class FROM students WHERE user_id = ?',
        [user.id]
      );
      if (students.length > 0) {
        userInfo.studentId = students[0].student_id;
        userInfo.major = students[0].major;
        userInfo.class = students[0].class;
      }
    } else if (role === 'teacher') {
      const [teachers] = await pool.promise().query(
        'SELECT teacher_id, department FROM teachers WHERE user_id = ?',
        [user.id]
      );
      if (teachers.length > 0) {
        userInfo.teacherId = teachers[0].teacher_id;
        userInfo.department = teachers[0].department;
      }
    } else if (role === 'admin') {
      const [admins] = await pool.promise().query(
        'SELECT admin_id FROM admins WHERE user_id = ?',
        [user.id]
      );
      if (admins.length > 0) {
        userInfo.adminId = admins[0].admin_id;
      }
    }

    console.log('登录成功:', userInfo);
    res.status(200).json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        userInfo
      }
    });
  } catch (error) {
    console.error('登录失败:', error);
    res.status(500).json({
      code: 500,
      message: '登录失败',
      error: error.message
    });
  }
};

// 发送验证码
const sendCode = async (req, res) => {
  try {
    const { phone } = req.body;

    // 验证手机号格式
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        code: 400,
        message: '验证码发送失败',
        error: '手机号格式错误'
      });
    }

    // 生成验证码
    const code = generateCode();

    // 存储验证码到Redis，设置5分钟过期
    await redis.set(`code:${phone}`, code, {
      EX: 300
    });

    // 模拟发送验证码（实际项目中应该调用短信服务）
    console.log(`向 ${phone} 发送验证码：${code}`);

    res.status(200).json({
      code: 200,
      message: '验证码发送成功',
      data: {
        phone
      }
    });
  } catch (error) {
    console.error('验证码发送失败:', error);
    res.status(500).json({
      code: 500,
      message: '验证码发送失败',
      error: error.message
    });
  }
};

module.exports = {
  register,
  login,
  sendCode
};