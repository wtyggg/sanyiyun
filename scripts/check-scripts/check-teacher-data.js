const pool = require('./config/db');

async function checkTeacherData() {
  console.log('=== 检查教师数据 ===\n');
  
  try {
    // 查询所有用户
    const [users] = await pool.promise().query('SELECT * FROM users');
    console.log('所有用户:');
    users.forEach(u => {
      console.log(`  ID: ${u.id}, 姓名: ${u.name}, 手机: ${u.phone}, 角色: ${u.role}`);
    });
    
    console.log('\n=== 查询教师表 ===\n');
    const [teachers] = await pool.promise().query(`
      SELECT t.*, u.name, u.phone, u.role 
      FROM teachers t 
      JOIN users u ON t.user_id = u.id
    `);
    console.log('教师数据:');
    teachers.forEach(t => {
      console.log(`  教师ID: ${t.id}, 用户ID: ${t.user_id}, 姓名: ${t.name}, 手机: ${t.phone}, 教师工号: ${t.teacher_id}, 角色: ${t.role}`);
    });
    
    console.log('\n=== 完成 ===');
    process.exit(0);
  } catch (error) {
    console.error('查询失败:', error);
    process.exit(1);
  }
}

checkTeacherData();
