const pool = require('./config/db');

async function addOperationLogTable() {
    console.log('开始添加操作日志表...');
    
    try {
        // 创建操作日志表
        await pool.promise().query(`
            CREATE TABLE IF NOT EXISTS operation_logs (
                id INT PRIMARY KEY AUTO_INCREMENT,
                operator_id INT NOT NULL COMMENT '操作者ID（教师ID）',
                operator_name VARCHAR(50) NOT NULL COMMENT '操作者姓名',
                student_id INT NOT NULL COMMENT '被操作学生ID',
                student_name VARCHAR(50) NOT NULL COMMENT '学生姓名',
                operation_type ENUM('delete_single', 'delete_batch', 'delete_all_by_date', 'delete_all') NOT NULL COMMENT '操作类型',
                deleted_checkin_ids TEXT COMMENT '被删除的打卡ID列表，逗号分隔',
                deleted_date DATE COMMENT '删除的日期（针对按日期删除）',
                deleted_content TEXT COMMENT '被删除的打卡内容摘要，每条用 | 分隔',
                deleted_count INT NOT NULL DEFAULT 1 COMMENT '删除的记录数量',
                operation_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                
                INDEX idx_operator_id (operator_id),
                INDEX idx_student_id (student_id),
                INDEX idx_operation_time (operation_time),
                INDEX idx_operation_type (operation_type)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        
        console.log('✅ 操作日志表创建成功！');
        process.exit(0);
    } catch (error) {
        console.error('❌ 创建操作日志表失败:', error);
        process.exit(1);
    }
}

addOperationLogTable();
