const pool = require('./config/db');
const bcrypt = require('bcryptjs');

async function addStudents() {
  console.log('开始添加5个学生账号...\n');
  
  const students = [
    {
      phone: '13700137001',
      password: '123456',
      name: '李四',
      studentId: '2020010102',
      major: '计算机科学与技术',
      class: '2020级计算机1班'
    },
    {
      phone: '13700137002',
      password: '123456',
      name: '王五',
      studentId: '2020010103',
      major: '软件工程',
      class: '2020级软件工程1班'
    },
    {
      phone: '13700137003',
      password: '123456',
      name: '赵六',
      studentId: '2020010104',
      major: '网络工程',
      class: '2020级网络工程1班'
    },
    {
      phone: '13700137004',
      password: '123456',
      name: '钱七',
      studentId: '2020010105',
      major: '数据科学与大数据技术',
      class: '2020级大数据1班'
    },
    {
      phone: '13700137005',
      password: '123456',
      name: '孙八',
      studentId: '2020010106',
      major: '人工智能',
      class: '2020级人工智能1班'
    }
  ];
  
  const hashedPassword = await bcrypt.hash('123456', 10);
  let successCount = 0;
  
  for (const student of students) {
    try {
      console.log(`正在添加学生: ${student.name} (${student.phone})`);
      
      // 检查手机号是否已存在
      const [existingUsers] = await pool.promise().query(
        'SELECT id FROM users WHERE phone = ?',
        [student.phone]
      );
      
      if (existingUsers.length > 0) {
        console.log(`  跳过: 手机号 ${student.phone} 已存在`);
        continue;
      }
      
      // 检查学号是否已存在
      const [existingStudents] = await pool.promise().query(
        'SELECT id FROM students WHERE student_id = ?',
        [student.studentId]
      );
      
      if (existingStudents.length > 0) {
        console.log(`  跳过: 学号 ${student.studentId} 已存在`);
        continue;
      }
      
      // 开始事务
      const connection = await pool.promise().getConnection();
      try {
        await connection.beginTransaction();
        
        // 创建用户
        const [userResult] = await connection.query(
          'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
          [student.phone, hashedPassword, student.name, 'student']
        );
        
        const userId = userResult.insertId;
        
        // 创建学生记录
        await connection.query(
          'INSERT INTO students (user_id, student_id, major, class) VALUES (?, ?, ?, ?)',
          [userId, student.studentId, student.major, student.class]
        );
        
        await connection.commit();
        
        console.log(`  ✓ 成功添加学生: ${student.name}, 用户ID: ${userId}`);
        successCount++;
        
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
      
    } catch (error) {
      console.error(`  ✗ 添加失败: ${student.name}`, error.message);
    }
  }
  
  console.log(`\n完成! 成功添加 ${successCount} 个学生账号。`);
  process.exit(0);
}

addStudents().catch(error => {
  console.error('执行失败:', error);
  process.exit(1);
});
