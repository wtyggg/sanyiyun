const pool = require('./config/db');

async function testDatabase() {
  console.log('=== 数据库检查 ===\n');
  
  try {
    // 1. 检查operation_logs表是否存在
    console.log('1. 检查operation_logs表...');
    const [tables] = await pool.promise().query(`
      SHOW TABLES LIKE 'operation_logs'
    `);
    
    if (tables.length === 0) {
      console.log('❌ operation_logs表不存在，创建表...');
      await pool.promise().query(`
        CREATE TABLE operation_logs (
          id INT PRIMARY KEY AUTO_INCREMENT,
          operator_id INT NOT NULL,
          operator_name VARCHAR(50) NOT NULL,
          student_id INT NOT NULL,
          student_name VARCHAR(50) NOT NULL,
          operation_type ENUM('delete_single', 'delete_batch', 'delete_all_by_date', 'delete_all') NOT NULL,
          deleted_checkin_ids TEXT,
          deleted_date DATE,
          deleted_content TEXT,
          deleted_count INT NOT NULL DEFAULT 1,
          operation_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_operator_id (operator_id),
          INDEX idx_student_id (student_id),
          INDEX idx_operation_time (operation_time),
          INDEX idx_operation_type (operation_type)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      console.log('✅ operation_logs表创建成功');
    } else {
      console.log('✅ operation_logs表已存在');
    }
    
    // 2. 检查checkins表是否有数据
    console.log('\n2. 检查打卡记录...');
    const [checkins] = await pool.promise().query(`
      SELECT c.id, c.student_id, c.content FROM checkins c LIMIT 5
    `);
    console.log(`✅ 找到 ${checkins.length} 条打卡记录`);
    checkins.forEach(c => {
      console.log(`   - ID: ${c.id}, Student: ${c.student_id}, Content: ${(c.content || '').substring(0, 30)}...`);
    });
    
    // 3. 检查学生-教师关系表
    console.log('\n3. 检查学生-教师分配关系...');
    const [relations] = await pool.promise().query(`
      SELECT st.student_id, st.teacher_id, u.name as teacher_name
      FROM student_teacher st
      JOIN teachers t ON st.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      LIMIT 5
    `);
    console.log(`✅ 找到 ${relations.length} 条分配记录`);
    relations.forEach(r => {
      console.log(`   - Student: ${r.student_id} -> Teacher: ${r.teacher_id} (${r.teacher_name})`);
    });
    
    // 4. 检查teachers表结构
    console.log('\n4. 检查teachers表...');
    const [teachers] = await pool.promise().query(`
      SELECT t.id as teacher_id, t.user_id, u.name
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      LIMIT 3
    `);
    console.log(`✅ 找到 ${teachers.length} 个教师`);
    teachers.forEach(t => {
      console.log(`   - Teacher ID: ${t.teacher_id}, User ID: ${t.user_id}, Name: ${t.name}`);
    });
    
    console.log('\n=== 数据库检查完成 ===');
    
  } catch (error) {
    console.error('❌ 数据库检查失败:', error);
  }
  
  process.exit(0);
}

testDatabase();
