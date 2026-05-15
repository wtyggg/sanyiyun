const jwt = require('jsonwebtoken');

// JWT认证中间件
const auth = (req, res, next) => {
  console.log('认证中间件被调用:', req.method, req.path);
  console.log('Authorization头:', req.headers.authorization ? '存在' : '缺失');

  try {
    // 从请求头获取token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('认证失败：缺少或无效的Authorization头');
      return res.status(401).json({
        code: 401,
        message: '未授权访问',
        error: '缺少认证令牌'
      });
    }

    // 提取token
    const token = authHeader.split(' ')[1];
    console.log('Token存在，开始验证...');

    // 验证token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Token验证成功:', decoded);

    // 将用户信息存储到请求对象中
    req.user = decoded;

    next();
  } catch (error) {
    console.log('Token验证失败:', error.message);
    return res.status(401).json({
      code: 401,
      message: '未授权访问',
      error: '无效的认证令牌'
    });
  }
};

module.exports = auth;