const pool = require('./config/db');

async function checkRelations() {
  console.log('=== 检查关联表 ===\n');
  
  try {
    // 检查student_teacher表
    console.log('1. student_teacher表结构:');
    const [stColumns] = await pool.promise().query(`DESCRIBE student_teacher`);
    stColumns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type}`);
    });
    
    const [stData] = await pool.promise().query(`SELECT * FROM student_teacher`);
    console.log('\n   数据:');
    stData.forEach(d => {
      console.log('  ', JSON.stringify(d));
    });
    
    // 检查students表
    console.log('\n2. students表结构:');
    const [sColumns] = await pool.promise().query(`DESCRIBE students`);
    sColumns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type}`);
    });
    
    const [sData] = await pool.promise().query(`SELECT * FROM students LIMIT 3`);
    console.log('\n   数据:');
    sData.forEach(d => {
      console.log('  ', JSON.stringify(d));
    });
    
  } catch (error) {
    console.error('❌ 检查失败:', error);
  }
  
  process.exit(0);
}

checkRelations();
