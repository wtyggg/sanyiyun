const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const pool = require('./config/db');
const path = require('path');
const fs = require('fs');

// 加载环境变量
dotenv.config();

// 创建Express应用
const app = express();

// 中间件配置
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志中间件
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// 确保必要的目录存在
const ensureDirectories = () => {
  const directories = [
    path.join(__dirname, 'temp'),
    path.join(__dirname, 'public', 'uploads'),
    path.join(__dirname, 'public', 'uploads', 'checkins'),
    path.join(__dirname, 'public', 'uploads', 'documents'),
    path.join(__dirname, 'public', 'uploads', 'avatars')
  ];

  directories.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log('创建目录:', dir);
    }
  });
};



// 路由配置 - API路由应该在静态文件服务之前
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const teacherRoutes = require('./routes/teacher');
const adminRoutes = require('./routes/admin');
const commonRoutes = require('./routes/common');
const companyRoutes = require('./routes/company');
const statisticsRoutes = require('./routes/statistics');
const avatarRoutes = require('./routes/avatar');
const jobRoutes = require('./routes/job');
const auth = require('./middlewares/auth');

app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api', commonRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/avatar', auth, avatarRoutes);
app.use('/api/jobs', jobRoutes);

// 静态文件服务 - 在API路由之后
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));
app.use(express.static(__dirname + '/public'));
console.log('静态文件服务目录:', __dirname + '/public');
console.log('上传文件服务目录:', path.join(__dirname, 'public', 'uploads'));

// 设置默认路由，重定向到登录页面
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

// 404处理 - API路由返回JSON，其他返回404页面
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    console.log('API 404:', req.method, req.path);
    return res.status(404).json({
      code: 404,
      message: 'API接口不存在',
      error: `无法找到 ${req.method} ${req.path}`
    });
  }
  next();
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    code: 500,
    message: '服务器内部错误',
    error: err.message
  });
});

// 启动服务器
const PORT = process.env.PORT || 8080;

// 先确保目录存在，再启动服务器
ensureDirectories();
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log('日志输出已启用');
});

module.exports = app;