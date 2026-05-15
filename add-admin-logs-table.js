const pool = require('./config/db');

async function addAdminLogsTable() {
  console.log('开始添加管理员操作日志表...');
  
  try {
    // 创建管理员操作日志表
    await pool.promise().query(`
      CREATE TABLE IF NOT EXISTS admin_operation_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        admin_id INT NOT NULL,
        admin_name VARCHAR(50) NOT NULL,
        action VARCHAR(100) NOT NULL,
        details JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_admin_id (admin_id),
        INDEX idx_action (action),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    console.log('✓ 管理员操作日志表创建成功！');
    process.exit(0);
  } catch (error) {
    console.error('✗ 创建操作日志表失败:', error);
    process.exit(1);
  }
}

addAdminLogsTable();
