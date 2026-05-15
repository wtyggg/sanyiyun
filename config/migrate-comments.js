const pool = require('./db');
const fs = require('fs');
const path = require('path');

const migrateComments = async () => {
  try {
    console.log('开始数据库迁移：添加打卡评论表');
    
    // 读取SQL文件
    const sqlPath = path.join(__dirname, 'add-comments-table.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // 分割SQL语句并执行
    const statements = sqlContent.split(';').filter(s => s.trim());
    
    for (const statement of statements) {
      if (statement.trim()) {
        console.log('执行SQL:', statement.trim().substring(0, 80) + '...');
        await pool.promise().query(statement);
      }
    }
    
    console.log('数据库迁移成功完成！');
    process.exit(0);
  } catch (error) {
    console.error('数据库迁移失败:', error);
    process.exit(1);
  }
};

migrateComments();
