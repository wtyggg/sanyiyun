const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function updatePassword() {
  try {
    // 生成新的密码哈希值
    const password = '123456';
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('新的密码哈希值:', hashedPassword);
    
    // 更新数据库中的密码
    const connection = await pool.promise().getConnection();
    try {
      // 更新学生账号密码
      await connection.query(
        'UPDATE users SET password = ? WHERE phone = ?',
        [hashedPassword, '13700137000']
      );
      console.log('学生账号密码更新成功');
      
      // 更新教师账号密码
      await connection.query(
        'UPDATE users SET password = ? WHERE phone = ?',
        [hashedPassword, '13900139000']
      );
      console.log('教师账号密码更新成功');
      
      // 更新管理员账号密码
      await connection.query(
        'UPDATE users SET password = ? WHERE phone = ?',
        [hashedPassword, '13800138000']
      );
      console.log('管理员账号密码更新成功');
    } finally {
      connection.release();
    }
    
    console.log('所有账号密码更新完成');
  } catch (error) {
    console.error('更新密码失败:', error);
  }
}

updatePassword();
