const pool = require('./config/db');
const bcrypt = require('bcryptjs');

async function initAllAccounts() {
  console.log('========================================');
  console.log('  开始初始化所有账号...');
  console.log('========================================\n');

  const hashedPassword = await bcrypt.hash('123456', 10);
  let successCount = 0;
  let skipCount = 0;

  // 1. 创建管理员账号
  console.log('【1/3】创建管理员账号...');
  try {
    const admin = {
      phone: '13800138000',
      name: '管理员',
      adminId: 'ADMIN001'
    };

    // 检查是否已存在
    const [existingAdmins] = await pool.promise().query(
      'SELECT id FROM users WHERE phone = ? AND role = ?',
      [admin.phone, 'admin']
    );

    if (existingAdmins.length > 0) {
      console.log(`  跳过: 管理员 ${admin.phone} 已存在`);
      skipCount++;
    } else {
      // 开始事务
      const connection = await pool.promise().getConnection();
      try {
        await connection.beginTransaction();

        // 创建用户
        const [userResult] = await connection.query(
          'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
          [admin.phone, hashedPassword, admin.name, 'admin']
        );

        const userId = userResult.insertId;

        // 创建管理员记录
        await connection.query(
          'INSERT INTO admins (user_id, admin_id) VALUES (?, ?)',
          [userId, admin.adminId]
        );

        await connection.commit();
        console.log(`  ✓ 成功创建管理员: ${admin.name} (${admin.phone})`);
        successCount++;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }
  } catch (error) {
    console.error(`  ✗ 创建管理员失败:`, error.message);
  }

  console.log('');

  // 2. 创建教师账号
  console.log('【2/3】创建教师账号...');
  try {
    const teacher = {
      phone: '13900139000',
      name: '李老师',
      teacherId: 'TEACHER001',
      department: '计算机学院'
    };

    // 检查是否已存在
    const [existingTeachers] = await pool.promise().query(
      'SELECT id FROM users WHERE phone = ? AND role = ?',
      [teacher.phone, 'teacher']
    );

    if (existingTeachers.length > 0) {
      console.log(`  跳过: 教师 ${teacher.phone} 已存在`);
      skipCount++;
    } else {
      // 开始事务
      const connection = await pool.promise().getConnection();
      try {
        await connection.beginTransaction();

        // 创建用户
        const [userResult] = await connection.query(
          'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
          [teacher.phone, hashedPassword, teacher.name, 'teacher']
        );

        const userId = userResult.insertId;

        // 创建教师记录
        await connection.query(
          'INSERT INTO teachers (user_id, teacher_id, department) VALUES (?, ?, ?)',
          [userId, teacher.teacherId, teacher.department]
        );

        await connection.commit();
        console.log(`  ✓ 成功创建教师: ${teacher.name} (${teacher.phone})`);
        successCount++;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }
  } catch (error) {
    console.error(`  ✗ 创建教师失败:`, error.message);
  }

  console.log('');

  // 3. 创建学生账号
  console.log('【3/3】创建学生账号...');
  const students = [
    {
      phone: '13700137000',
      name: '张三',
      studentId: '2020010101',
      major: '计算机科学与技术',
      class: '2020级计算机1班'
    },
    {
      phone: '13700137001',
      name: '李四',
      studentId: '2020010102',
      major: '计算机科学与技术',
      class: '2020级计算机1班'
    },
    {
      phone: '13700137002',
      name: '王五',
      studentId: '2020010103',
      major: '软件工程',
      class: '2020级软件工程1班'
    },
    {
      phone: '13700137003',
      name: '赵六',
      studentId: '2020010104',
      major: '网络工程',
      class: '2020级网络工程1班'
    },
    {
      phone: '13700137004',
      name: '钱七',
      studentId: '2020010105',
      major: '数据科学与大数据技术',
      class: '2020级大数据1班'
    },
    {
      phone: '13700137005',
      name: '孙八',
      studentId: '2020010106',
      major: '人工智能',
      class: '2020级人工智能1班'
    }
  ];

  for (const student of students) {
    try {
      console.log(`  正在创建学生: ${student.name} (${student.phone})`);

      // 检查是否已存在
      const [existingUsers] = await pool.promise().query(
        'SELECT id FROM users WHERE phone = ? AND role = ?',
        [student.phone, 'student']
      );

      if (existingUsers.length > 0) {
        console.log(`    跳过: 学生 ${student.phone} 已存在`);
        skipCount++;
        continue;
      }

      // 检查学号是否已存在
      const [existingStudents] = await pool.promise().query(
        'SELECT id FROM students WHERE student_id = ?',
        [student.studentId]
      );

      if (existingStudents.length > 0) {
        console.log(`    跳过: 学号 ${student.studentId} 已存在`);
        skipCount++;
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
        console.log(`    ✓ 成功创建学生: ${student.name}`);
        successCount++;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error(`    ✗ 创建失败: ${student.name}`, error.message);
    }
  }

  console.log('');
  console.log('========================================');
  console.log('  账号初始化完成！');
  console.log(`  成功创建: ${successCount} 个账号`);
  console.log(`  跳过已有: ${skipCount} 个账号`);
  console.log('========================================');
  console.log('');
  console.log('【账号清单】');
  console.log('- 管理员: 13800138000 / 123456');
  console.log('- 教师: 13900139000 / 123456');
  console.log('- 学生: 13700137000 ~ 13700137005 / 123456');
  console.log('');

  process.exit(0);
}

initAllAccounts().catch(error => {
  console.error('执行失败:', error);
  process.exit(1);
});
