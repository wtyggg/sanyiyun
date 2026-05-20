const pool = require('./config/db');

async function checkTeachers() {
  console.log('=== 检查teachers表结构 ===\n');
  
  try {
    // 检查表结构
    const [columns] = await pool.promise().query(`DESCRIBE teachers`);
    console.log('teachers表结构:');
    columns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type} ${col.Key ? `(${col.Key})` : ''}`);
    });
    
    // 查看数据
    const [teachers] = await pool.promise().query(`SELECT * FROM teachers`);
    console.log('\nteachers表数据:');
    teachers.forEach(t => {
      console.log('  ', JSON.stringify(t));
    });
    
  } catch (error) {
    console.error('❌ 检查失败:', error);
  }
  
  process.exit(0);
}

checkTeachers();
