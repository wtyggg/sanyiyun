const pool = require('./config/db');
const bcrypt = require('bcryptjs');

async function oneClickInit() {
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║         三一职院云就业平台 - 一键初始化          ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  const hashedPassword = await bcrypt.hash('123456', 10);
  let successCount = 0;
  let skipCount = 0;
  let teacherId = null;
  let studentUserIds = [];

  // 1. 创建管理员账号
  console.log('【1/5】创建管理员账号...');
  try {
    const admin = {
      phone: '13800138000',
      name: '管理员',
      adminId: 'ADMIN001'
    };

    const [existingAdmins] = await pool.promise().query(
      'SELECT id FROM users WHERE phone = ? AND role = ?',
      [admin.phone, 'admin']
    );

    if (existingAdmins.length > 0) {
      console.log(`  跳过: 管理员 ${admin.phone} 已存在`);
      skipCount++;
    } else {
      const connection = await pool.promise().getConnection();
      try {
        await connection.beginTransaction();
        const [userResult] = await connection.query(
          'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
          [admin.phone, hashedPassword, admin.name, 'admin']
        );
        const userId = userResult.insertId;
        await connection.query(
          'INSERT INTO admins (user_id, admin_id) VALUES (?, ?)',
          [userId, admin.adminId]
        );
        await connection.commit();
        console.log(`  ✓ 成功创建管理员: ${admin.name}`);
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
  console.log('【2/5】创建教师账号...');
  try {
    const teacher = {
      phone: '13900139000',
      name: '李老师',
      teacherId: 'TEACHER001',
      department: '计算机学院'
    };

    const [existingTeachers] = await pool.promise().query(
      'SELECT id FROM users WHERE phone = ? AND role = ?',
      [teacher.phone, 'teacher']
    );

    if (existingTeachers.length > 0) {
      console.log(`  跳过: 教师 ${teacher.phone} 已存在`);
      skipCount++;
      // 获取已存在的教师ID
      const [teacherRecords] = await pool.promise().query(
        'SELECT t.id FROM teachers t JOIN users u ON t.user_id = u.id WHERE u.phone = ?',
        [teacher.phone]
      );
      if (teacherRecords.length > 0) {
        teacherId = teacherRecords[0].id;
      }
    } else {
      const connection = await pool.promise().getConnection();
      try {
        await connection.beginTransaction();
        const [userResult] = await connection.query(
          'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
          [teacher.phone, hashedPassword, teacher.name, 'teacher']
        );
        const userId = userResult.insertId;
        const [teacherResult] = await connection.query(
          'INSERT INTO teachers (user_id, teacher_id, department) VALUES (?, ?, ?)',
          [userId, teacher.teacherId, teacher.department]
        );
        teacherId = teacherResult.insertId;
        await connection.commit();
        console.log(`  ✓ 成功创建教师: ${teacher.name}`);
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
  console.log('【3/5】创建学生账号...');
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

      const [existingUsers] = await pool.promise().query(
        'SELECT id FROM users WHERE phone = ? AND role = ?',
        [student.phone, 'student']
      );

      if (existingUsers.length > 0) {
        console.log(`    跳过: 学生 ${student.phone} 已存在`);
        skipCount++;
        // 获取已存在的学生ID
        const [studentRecords] = await pool.promise().query(
          'SELECT s.id FROM students s JOIN users u ON s.user_id = u.id WHERE u.phone = ?',
          [student.phone]
        );
        if (studentRecords.length > 0) {
          studentUserIds.push(studentRecords[0].id);
        }
        continue;
      }

      const [existingStudents] = await pool.promise().query(
        'SELECT id FROM students WHERE student_id = ?',
        [student.studentId]
      );

      if (existingStudents.length > 0) {
        console.log(`    跳过: 学号 ${student.studentId} 已存在`);
        skipCount++;
        continue;
      }

      const connection = await pool.promise().getConnection();
      try {
        await connection.beginTransaction();
        const [userResult] = await connection.query(
          'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
          [student.phone, hashedPassword, student.name, 'student']
        );
        const userId = userResult.insertId;
        const [studentResult] = await connection.query(
          'INSERT INTO students (user_id, student_id, major, class) VALUES (?, ?, ?, ?)',
          [userId, student.studentId, student.major, student.class]
        );
        studentUserIds.push(studentResult.insertId);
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

  // 4. 分配学生给老师
  console.log('【4/5】分配学生给老师...');
  if (teacherId && studentUserIds.length > 0) {
    let assignedCount = 0;
    for (const studentId of studentUserIds) {
      try {
        const [check] = await pool.promise().query(
          'SELECT * FROM student_teacher WHERE teacher_id = ? AND student_id = ?',
          [teacherId, studentId]
        );

        if (check.length === 0) {
          await pool.promise().query(
            'INSERT INTO student_teacher (teacher_id, student_id) VALUES (?, ?)',
            [teacherId, studentId]
          );
          assignedCount++;
        }
      } catch (error) {
        console.error(`  分配学生失败:`, error.message);
      }
    }
    console.log(`  ✓ 成功分配 ${assignedCount} 个学生给老师`);
  } else {
    console.log(`  跳过: 没有老师或学生可分配`);
  }

  console.log('');

  // 5. 创建默认通知
  console.log('【5/5】创建默认通知...');
  try {
    const [existingNotifications] = await pool.promise().query('SELECT id FROM notifications LIMIT 1');
    if (existingNotifications.length === 0) {
      const notifications = [
        {
          title: '关于2023届毕业生实习安排的通知',
          content: '各位同学，2023届毕业生实习安排已发布，请查看相关通知。',
          type: 'school'
        },
        {
          title: '三一集团2023年实习生招聘启事',
          content: '三一集团面向我校招聘实习生，有意向的同学请及时报名。',
          type: 'school'
        },
        {
          title: '平台功能更新说明',
          content: '平台已更新，新增了打卡功能和消息通知功能。',
          type: 'all'
        }
      ];

      for (const notification of notifications) {
        await pool.promise().query(
          'INSERT INTO notifications (title, content, type, publisher_id) VALUES (?, ?, ?, 1)',
          [notification.title, notification.content, notification.type]
        );
      }
      console.log(`  ✓ 成功创建 ${notifications.length} 条默认通知`);
    } else {
      console.log(`  跳过: 已有通知数据`);
    }
  } catch (error) {
    console.error(`  ✗ 创建通知失败:`, error.message);
  }

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║                初始化完成！                      ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log(`  成功创建: ${successCount} 个账号`);
  console.log(`  跳过已有: ${skipCount} 个账号`);
  console.log('');
  console.log('【账号清单】');
  console.log('  管理员: 13800138000 / 123456');
  console.log('  教师:   13900139000 / 123456');
  console.log('  学生:   13700137000 ~ 13700137005 / 123456');
  console.log('');
  console.log('【使用说明】');
  console.log('  1. 所有账号都使用手机号登录');
  console.log('  2. 登录后可以进行学生和老师之间的消息互通');
  console.log('  3. 学生可以看到"李老师"并发送消息');
  console.log('  4. 老师可以看到所有学生并发送消息');
  console.log('');

  process.exit(0);
}

oneClickInit().catch(error => {
  console.error('执行失败:', error);
  process.exit(1);
});
