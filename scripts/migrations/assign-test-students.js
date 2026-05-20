const pool = require('./config/db');

async function assignTestStudents() {
  console.log('=== 开始给教师分配测试学生 ===\n');
  
  try {
    // 获取教师ID
    const [teachers] = await pool.promise().query('SELECT id, user_id FROM teachers');
    console.log('找到教师:');
    teachers.forEach(t => console.log(`  教师ID: ${t.id}, 用户ID: ${t.user_id}`));
    
    if (teachers.length === 0) {
      console.log('\n没有找到教师！');
      return;
    }
    
    const teacherId = teachers[0].id;
    
    // 获取学生列表
    const [students] = await pool.promise().query('SELECT id, user_id FROM students');
    console.log('\n找到学生:');
    students.forEach(s => console.log(`  学生ID: ${s.id}, 用户ID: ${s.user_id}`));
    
    if (students.length === 0) {
      console.log('\n没有找到学生！');
      return;
    }
    
    // 先检查是否已经有分配
    const [existingAssignments] = await pool.promise().query(
      'SELECT * FROM student_teacher WHERE teacher_id = ?',
      [teacherId]
    );
    
    console.log(`\n已有 ${existingAssignments.length} 个分配记录`);
    
    // 给教师分配所有学生（作为测试）
    console.log('\n正在给教师分配学生...');
    
    for (const student of students) {
      // 检查是否已分配
      const [check] = await pool.promise().query(
        'SELECT * FROM student_teacher WHERE teacher_id = ? AND student_id = ?',
        [teacherId, student.id]
      );
      
      if (check.length === 0) {
        await pool.promise().query(
          'INSERT INTO student_teacher (teacher_id, student_id) VALUES (?, ?)',
          [teacherId, student.id]
        );
        console.log(`  已分配学生ID ${student.id} 给教师`);
      } else {
        console.log(`  学生ID ${student.id} 已分配，跳过`);
      }
    }
    
    // 验证分配
    const [assignments] = await pool.promise().query(`
      SELECT st.*, s.student_id, u.name as student_name
      FROM student_teacher st
      JOIN students s ON st.student_id = s.id
      JOIN users u ON s.user_id = u.id
      WHERE st.teacher_id = ?
    `, [teacherId]);
    
    console.log(`\n=== 分配完成！共 ${assignments.length} 个学生 ===`);
    assignments.forEach(a => {
      console.log(`  学生: ${a.student_name} (学号: ${a.student_id})`);
    });
    
  } catch (error) {
    console.error('分配失败:', error);
  }
  
  process.exit(0);
}

assignTestStudents();
