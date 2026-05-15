const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// 记录管理员操作日志
const logAdminAction = async (adminId, adminName, action, details = {}) => {
  try {
    await pool.promise().query(
      `INSERT INTO admin_operation_logs 
       (admin_id, admin_name, action, details) 
       VALUES (?, ?, ?, ?)`,
      [adminId, adminName, action, JSON.stringify(details)]
    );
  } catch (error) {
    console.error('记录操作日志失败:', error);
  }
};

// 获取个人信息
const getProfile = async (req, res) => {
  try {
    const { userId } = req.user;

    // 获取用户基本信息
    const [users] = await pool.promise().query(
      'SELECT name, phone FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '用户不存在'
      });
    }

    // 获取管理员信息
    const [admins] = await pool.promise().query(
      'SELECT admin_id FROM admins WHERE user_id = ?',
      [userId]
    );

    if (admins.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '管理员信息不存在'
      });
    }

    const user = users[0];
    const admin = admins[0];

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        userId: userId.toString(),
        name: user.name,
        phone: user.phone,
        adminId: admin.admin_id
      }
    });
  } catch (error) {
    console.error('获取个人信息失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 设置权限
const setRoles = async (req, res) => {
  try {
    const { role, permissions } = req.body;

    // 验证参数
    if (!role || !permissions || !Array.isArray(permissions)) {
      return res.status(400).json({
        code: 400,
        message: '设置失败',
        error: '缺少必要参数'
      });
    }

    // 这里简化处理，实际项目中应该存储权限到数据库
    // 暂时只返回成功响应
    res.status(200).json({
      code: 200,
      message: '设置成功',
      data: {
        role,
        permissions
      }
    });
  } catch (error) {
    console.error('设置权限失败:', error);
    res.status(500).json({
      code: 500,
      message: '设置失败',
      error: error.message
    });
  }
};

// 管理账号（添加账号）
const addAccount = async (req, res) => {
  try {
    const { name, phone, role, password, studentId, teacherId, adminId } = req.body;

    // 验证参数
    if (!name || !phone || !role || !password) {
      return res.status(400).json({
        code: 400,
        message: '添加失败',
        error: '缺少必要参数'
      });
    }

    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        code: 400,
        message: '添加失败',
        error: '手机号格式错误'
      });
    }

    // 检查手机号是否已注册
    const [users] = await pool.promise().query('SELECT * FROM users WHERE phone = ?', [phone]);
    if (users.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '添加失败',
        error: '手机号已被注册'
      });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 开始事务
    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 创建用户
      const [userResult] = await connection.query(
        'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
        [phone, hashedPassword, name, role]
      );

      const userId = userResult.insertId;

      // 根据角色创建对应表记录
      if (role === 'student' && studentId) {
        await connection.query(
          'INSERT INTO students (user_id, student_id, major, class) VALUES (?, ?, ?, ?)',
          [userId, studentId, '', '']
        );
      } else if (role === 'teacher' && teacherId) {
        await connection.query(
          'INSERT INTO teachers (user_id, teacher_id, department) VALUES (?, ?, ?)',
          [userId, teacherId, '']
        );
      } else if (role === 'admin' && adminId) {
        await connection.query(
          'INSERT INTO admins (user_id, admin_id) VALUES (?, ?)',
          [userId, adminId]
        );
      }

      await connection.commit();

      res.status(200).json({
        code: 200,
        message: '添加成功',
        data: {
          userId: userId.toString(),
          name,
          phone,
          role,
          studentId,
          teacherId,
          adminId
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('添加账号失败:', error);
    res.status(500).json({
      code: 500,
      message: '添加失败',
      error: error.message
    });
  }
};

// 更新账号
const updateAccount = async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, phone, password } = req.body;

    // 检查账号是否存在
    const [users] = await pool.promise().query('SELECT * FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '更新失败',
        error: '账号不存在'
      });
    }

    // 开始事务
    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 更新用户信息
      const updateData = [];
      const updateFields = [];

      if (name) {
        updateFields.push('name = ?');
        updateData.push(name);
      }

      if (phone) {
        // 验证手机号格式
        if (!/^1[3-9]\d{9}$/.test(phone)) {
          return res.status(400).json({
            code: 400,
            message: '更新失败',
            error: '手机号格式错误'
          });
        }

        // 检查手机号是否已被其他用户使用
        const [existingUsers] = await connection.query(
          'SELECT * FROM users WHERE phone = ? AND id != ?',
          [phone, userId]
        );

        if (existingUsers.length > 0) {
          return res.status(400).json({
            code: 400,
            message: '更新失败',
            error: '手机号已被其他账号使用'
          });
        }

        updateFields.push('phone = ?');
        updateData.push(phone);
      }

      if (password) {
        // 加密密码
        const hashedPassword = await bcrypt.hash(password, 10);
        updateFields.push('password = ?');
        updateData.push(hashedPassword);
      }

      if (updateFields.length > 0) {
        updateData.push(userId);
        await connection.query(
          `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
          updateData
        );
      }

      await connection.commit();

      // 获取更新后的信息
      const [updatedUsers] = await pool.promise().query(
        'SELECT id, name, phone, role FROM users WHERE id = ?',
        [userId]
      );

      const user = updatedUsers[0];

      res.status(200).json({
        code: 200,
        message: '更新成功',
        data: {
          userId: user.id.toString(),
          name: user.name,
          phone: user.phone,
          role: user.role
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('更新账号失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新失败',
      error: error.message
    });
  }
};

// 删除账号
const deleteAccount = async (req, res) => {
  try {
    const { userId } = req.params;

    // 检查账号是否存在
    const [users] = await pool.promise().query('SELECT * FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '账号不存在'
      });
    }

    // 删除账号
    await pool.promise().query('DELETE FROM users WHERE id = ?', [userId]);

    res.status(200).json({
      code: 200,
      message: '删除成功',
      data: {
        userId
      }
    });
  } catch (error) {
    console.error('删除账号失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除失败',
      error: error.message
    });
  }
};

// 发布通知
const publishNotification = async (req, res) => {
  try {
    const { userId } = req.user;
    const { title, content, type } = req.body;

    // 验证参数
    if (!title || !content || !type) {
      return res.status(400).json({
        code: 400,
        message: '发布失败',
        error: '缺少必要参数'
      });
    }

    // 开始事务
    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 发布通知
      const [result] = await connection.query(
        'INSERT INTO notifications (title, content, type, publisher_id) VALUES (?, ?, ?, ?)',
        [title, content, type, userId]
      );

      const notificationId = result.insertId;

      // 关联用户通知
      if (type === 'all') {
        // 为所有用户添加通知
        const [users] = await connection.query('SELECT id FROM users');
        for (const user of users) {
          await connection.query(
            'INSERT INTO user_notifications (user_id, notification_id) VALUES (?, ?)',
            [user.id, notificationId]
          );
        }
      } else if (type === 'student') {
        // 为所有学生添加通知
        const [students] = await connection.query('SELECT user_id FROM students');
        for (const student of students) {
          await connection.query(
            'INSERT INTO user_notifications (user_id, notification_id) VALUES (?, ?)',
            [student.user_id, notificationId]
          );
        }
      } else if (type === 'teacher') {
        // 为所有教师添加通知
        const [teachers] = await connection.query('SELECT user_id FROM teachers');
        for (const teacher of teachers) {
          await connection.query(
            'INSERT INTO user_notifications (user_id, notification_id) VALUES (?, ?)',
            [teacher.user_id, notificationId]
          );
        }
      }

      await connection.commit();

      res.status(200).json({
        code: 200,
        message: '发布成功',
        data: {
          notificationId: notificationId.toString(),
          title,
          content,
          type,
          publishTime: new Date().toISOString()
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('发布通知失败:', error);
    res.status(500).json({
      code: 500,
      message: '发布失败',
      error: error.message
    });
  }
};

// 获取学生列表
const getStudents = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '' } = req.query;
    const offset = (page - 1) * pageSize;
    
    let whereClause = '';
    const queryParams = [];
    
    if (keyword) {
      whereClause = ' WHERE u.name LIKE ? OR u.phone LIKE ? OR s.student_id LIKE ?';
      queryParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    
    // 查询学生总数
    const [countResult] = await pool.promise().query(
      `SELECT COUNT(*) as total 
       FROM users u 
       JOIN students s ON u.id = s.user_id 
       ${whereClause}`,
      queryParams
    );
    
    const total = countResult[0].total;
    
    // 查询学生列表
    const [students] = await pool.promise().query(
      `SELECT u.id, u.name, u.phone, u.created_at, 
              s.id as studentTableId, s.student_id, s.major, s.class
       FROM users u 
       JOIN students s ON u.id = s.user_id 
       ${whereClause}
       ORDER BY u.id DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(pageSize), offset]
    );
    
    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        list: students.map(s => ({
          userId: s.id.toString(),
          name: s.name,
          phone: s.phone,
          studentId: s.student_id,
          major: s.major,
          class: s.class,
          createdAt: s.created_at
        })),
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取学生列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 添加学生
const addStudent = async (req, res) => {
  try {
    const { userId } = req.user;
    const { name, phone, password, studentId, major, class: studentClass } = req.body;
    
    // 验证参数
    if (!name || !phone || !password || !studentId || !major || !studentClass) {
      return res.status(400).json({
        code: 400,
        message: '添加失败',
        error: '缺少必要参数'
      });
    }
    
    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        code: 400,
        message: '添加失败',
        error: '手机号格式错误'
      });
    }
    
    // 获取管理员信息用于日志
    const [admins] = await pool.promise().query(
      'SELECT a.id as admin_id, u.name as admin_name FROM admins a JOIN users u ON a.user_id = u.id WHERE a.user_id = ?',
      [userId]
    );
    const adminInfo = admins[0];
    
    // 检查手机号是否已注册
    const [existingUsers] = await pool.promise().query('SELECT id FROM users WHERE phone = ?', [phone]);
    if (existingUsers.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '添加失败',
        error: '手机号已被注册'
      });
    }
    
    // 检查学号是否已存在
    const [existingStudents] = await pool.promise().query('SELECT id FROM students WHERE student_id = ?', [studentId]);
    if (existingStudents.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '添加失败',
        error: '学号已存在'
      });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();
      
      // 创建用户
      const [userResult] = await connection.query(
        'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
        [phone, hashedPassword, name, 'student']
      );
      
      const newUserId = userResult.insertId;
      
      // 创建学生记录
      await connection.query(
        'INSERT INTO students (user_id, student_id, major, class) VALUES (?, ?, ?, ?)',
        [newUserId, studentId, major, studentClass]
      );
      
      await connection.commit();
      
      // 记录操作日志
      if (adminInfo) {
        await logAdminAction(adminInfo.admin_id, adminInfo.admin_name, 'add_student', {
          userId: newUserId,
          name,
          studentId,
          major,
          class: studentClass
        });
      }
      
      res.status(200).json({
        code: 200,
        message: '添加成功',
        data: {
          userId: newUserId.toString(),
          name,
          phone,
          studentId,
          major,
          class: studentClass
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('添加学生失败:', error);
    res.status(500).json({
      code: 500,
      message: '添加失败',
      error: error.message
    });
  }
};

// 编辑学生信息
const updateStudent = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId: studentParamId } = req.params;
    const { name, phone, studentId, major, class: studentClass } = req.body;
    
    // 获取管理员信息
    const [admins] = await pool.promise().query(
      'SELECT a.id as admin_id, u.name as admin_name FROM admins a JOIN users u ON a.user_id = u.id WHERE a.user_id = ?',
      [userId]
    );
    const adminInfo = admins[0];
    
    // 检查学生是否存在
    const [students] = await pool.promise().query(
      'SELECT s.id, s.user_id, u.name as originalName, u.phone as originalPhone FROM students s JOIN users u ON s.user_id = u.id WHERE s.id = ?',
      [studentParamId]
    );
    
    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '更新失败',
        error: '学生不存在'
      });
    }
    
    const student = students[0];
    const connection = await pool.promise().getConnection();
    
    try {
      await connection.beginTransaction();
      
      // 更新用户信息
      if (name || phone) {
        const updateUserFields = [];
        const updateUserData = [];
        
        if (name) {
          updateUserFields.push('name = ?');
          updateUserData.push(name);
        }
        
        if (phone) {
          if (!/^1[3-9]\d{9}$/.test(phone)) {
            return res.status(400).json({
              code: 400,
              message: '更新失败',
              error: '手机号格式错误'
            });
          }
          
          const [phoneCheck] = await connection.query(
            'SELECT id FROM users WHERE phone = ? AND id != ?',
            [phone, student.user_id]
          );
          
          if (phoneCheck.length > 0) {
            return res.status(400).json({
              code: 400,
              message: '更新失败',
              error: '手机号已被其他账号使用'
            });
          }
          
          updateUserFields.push('phone = ?');
          updateUserData.push(phone);
        }
        
        if (updateUserFields.length > 0) {
          updateUserData.push(student.user_id);
          await connection.query(
            `UPDATE users SET ${updateUserFields.join(', ')} WHERE id = ?`,
            updateUserData
          );
        }
      }
      
      // 更新学生信息
      if (studentId || major || studentClass) {
        const updateStudentFields = [];
        const updateStudentData = [];
        
        if (studentId) {
          const [studentIdCheck] = await connection.query(
            'SELECT id FROM students WHERE student_id = ? AND id != ?',
            [studentId, studentParamId]
          );
          
          if (studentIdCheck.length > 0) {
            return res.status(400).json({
              code: 400,
              message: '更新失败',
              error: '学号已被其他学生使用'
            });
          }
          
          updateStudentFields.push('student_id = ?');
          updateStudentData.push(studentId);
        }
        
        if (major) {
          updateStudentFields.push('major = ?');
          updateStudentData.push(major);
        }
        
        if (studentClass) {
          updateStudentFields.push('class = ?');
          updateStudentData.push(studentClass);
        }
        
        if (updateStudentFields.length > 0) {
          updateStudentData.push(studentParamId);
          await connection.query(
            `UPDATE students SET ${updateStudentFields.join(', ')} WHERE id = ?`,
            updateStudentData
          );
        }
      }
      
      await connection.commit();
      
      // 记录操作日志
      if (adminInfo) {
        await logAdminAction(adminInfo.admin_id, adminInfo.admin_name, 'update_student', {
          studentId: studentParamId,
          originalName: student.originalName,
          originalPhone: student.originalPhone,
          newName: name,
          newPhone: phone
        });
      }
      
      // 获取更新后的信息
      const [updatedStudents] = await pool.promise().query(
        `SELECT u.id, u.name, u.phone, s.student_id, s.major, s.class 
         FROM users u JOIN students s ON u.id = s.user_id 
         WHERE s.id = ?`,
        [studentParamId]
      );
      
      const updatedStudent = updatedStudents[0];
      
      res.status(200).json({
        code: 200,
        message: '更新成功',
        data: {
          userId: updatedStudent.id.toString(),
          name: updatedStudent.name,
          phone: updatedStudent.phone,
          studentId: updatedStudent.student_id,
          major: updatedStudent.major,
          class: updatedStudent.class
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('更新学生失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新失败',
      error: error.message
    });
  }
};

// 删除学生
const deleteStudent = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId: studentParamId } = req.params;
    
    // 获取管理员信息
    const [admins] = await pool.promise().query(
      'SELECT a.id as admin_id, u.name as admin_name FROM admins a JOIN users u ON a.user_id = u.id WHERE a.user_id = ?',
      [userId]
    );
    const adminInfo = admins[0];
    
    // 检查学生是否存在
    const [students] = await pool.promise().query(
      'SELECT s.id, s.user_id, u.name, u.phone FROM students s JOIN users u ON s.user_id = u.id WHERE s.id = ?',
      [studentParamId]
    );
    
    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '学生不存在'
      });
    }
    
    const student = students[0];
    
    // 删除用户（级联删除相关学生记录）
    await pool.promise().query('DELETE FROM users WHERE id = ?', [student.user_id]);
    
    // 记录操作日志
    if (adminInfo) {
      await logAdminAction(adminInfo.admin_id, adminInfo.admin_name, 'delete_student', {
        studentId: studentParamId,
        name: student.name,
        phone: student.phone
      });
    }
    
    res.status(200).json({
      code: 200,
      message: '删除成功',
      data: {
        deletedStudentId: studentParamId
      }
    });
  } catch (error) {
    console.error('删除学生失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除失败',
      error: error.message
    });
  }
};

// 重置学生密码
const resetStudentPassword = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId: studentParamId } = req.params;
    const { newPassword = '123456' } = req.body;
    
    // 获取管理员信息
    const [admins] = await pool.promise().query(
      'SELECT a.id as admin_id, u.name as admin_name FROM admins a JOIN users u ON a.user_id = u.id WHERE a.user_id = ?',
      [userId]
    );
    const adminInfo = admins[0];
    
    // 检查学生是否存在
    const [students] = await pool.promise().query(
      'SELECT s.id, s.user_id, u.name FROM students s JOIN users u ON s.user_id = u.id WHERE s.id = ?',
      [studentParamId]
    );
    
    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '重置失败',
        error: '学生不存在'
      });
    }
    
    const student = students[0];
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await pool.promise().query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, student.user_id]
    );
    
    // 记录操作日志
    if (adminInfo) {
      await logAdminAction(adminInfo.admin_id, adminInfo.admin_name, 'reset_password', {
        studentId: studentParamId,
        name: student.name
      });
    }
    
    res.status(200).json({
      code: 200,
      message: '密码重置成功',
      data: {
        userId: student.user_id.toString(),
        name: student.name
      }
    });
  } catch (error) {
    console.error('重置密码失败:', error);
    res.status(500).json({
      code: 500,
      message: '重置失败',
      error: error.message
    });
  }
};

// 获取管理员操作日志
const getAdminLogs = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, keyword = '' } = req.query;
    const offset = (page - 1) * pageSize;
    
    let whereClause = '';
    const queryParams = [];
    
    if (keyword) {
      whereClause = ' WHERE admin_name LIKE ? OR action LIKE ? OR details LIKE ?';
      queryParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    
    // 获取日志总数
    const [countResult] = await pool.promise().query(
      `SELECT COUNT(*) as total FROM admin_operation_logs ${whereClause}`,
      queryParams
    );
    
    const total = countResult[0].total;
    
    // 获取日志列表
    const [logs] = await pool.promise().query(
      `SELECT * FROM admin_operation_logs 
       ${whereClause}
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(pageSize), offset]
    );
    
    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        list: logs.map(log => ({
          id: log.id.toString(),
          adminId: log.admin_id,
          adminName: log.admin_name,
          action: log.action,
          details: log.details,
          createdAt: log.created_at
        })),
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取操作日志失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 获取仪表板数据
const getDashboard = async (req, res) => {
  try {
    // 学生总数
    const [studentCountResult] = await pool.promise().query(
      'SELECT COUNT(*) as count FROM students'
    );
    
    // 教师总数
    const [teacherCountResult] = await pool.promise().query(
      'SELECT COUNT(*) as count FROM teachers'
    );
    
    // 打卡记录数
    const [checkinCountResult] = await pool.promise().query(
      'SELECT COUNT(*) as count FROM checkins'
    );
    
    // 实习资料数
    const [documentCountResult] = await pool.promise().query(
      'SELECT COUNT(*) as count FROM internship_documents'
    );
    
    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        studentCount: studentCountResult[0].count,
        teacherCount: teacherCountResult[0].count,
        checkinCount: checkinCountResult[0].count,
        documentCount: documentCountResult[0].count
      }
    });
  } catch (error) {
    console.error('获取仪表板数据失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 获取教师列表
const getTeachers = async (req, res) => {
  try {
    const [teachers] = await pool.promise().query(`
      SELECT t.id, t.teacher_id, u.name, u.phone, t.department
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      ORDER BY u.name
    `);

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: teachers
    });
  } catch (error) {
    console.error('获取教师列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 获取学生-教师分配关系
const getAssignments = async (req, res) => {
  try {
    const [assignments] = await pool.promise().query(`
      SELECT 
        st.id,
        st.student_id,
        st.teacher_id,
        s.student_id as student_number,
        u_student.name as student_name,
        u_teacher.name as teacher_name,
        t.teacher_id as teacher_number,
        s.major,
        s.class
      FROM student_teacher st
      JOIN students s ON st.student_id = s.id
      JOIN users u_student ON s.user_id = u_student.id
      JOIN teachers t ON st.teacher_id = t.id
      JOIN users u_teacher ON t.user_id = u_teacher.id
      ORDER BY u_teacher.name, u_student.name
    `);

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: assignments
    });
  } catch (error) {
    console.error('获取分配关系失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 获取未分配学生
const getUnassignedStudents = async (req, res) => {
  try {
    const [students] = await pool.promise().query(`
      SELECT s.id, s.student_id, u.name, u.phone, s.major, s.class
      FROM students s
      JOIN users u ON s.user_id = u.id
      WHERE s.id NOT IN (SELECT student_id FROM student_teacher)
      ORDER BY u.name
    `);

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: students
    });
  } catch (error) {
    console.error('获取未分配学生失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 分配学生给教师
const assignStudent = async (req, res) => {
  try {
    const { userId } = req.user;
    const { teacherId, studentIds } = req.body;

    // 验证参数
    if (!teacherId || !studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({
        code: 400,
        message: '分配失败',
        error: '缺少必要参数'
      });
    }

    // 获取管理员信息
    const [admins] = await pool.promise().query(`
      SELECT t.id as admin_id, u.name as admin_name 
      FROM admins t 
      JOIN users u ON t.user_id = u.id 
      WHERE t.user_id = ?
    `, [userId]);
    const adminInfo = admins[0];

    // 获取教师信息
    const [teachers] = await pool.promise().query(`
      SELECT u.name as teacher_name FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = ?
    `, [teacherId]);

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '分配失败',
        error: '教师不存在'
      });
    }

    const teacherName = teachers[0].teacher_name;

    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      let assignedCount = 0;
      let assignedStudentNames = [];

      for (const studentId of studentIds) {
        // 检查学生是否已被分配
        const [existing] = await connection.query(
          'SELECT id FROM student_teacher WHERE student_id = ?',
          [studentId]
        );

        if (existing.length > 0) {
          continue; // 跳过已分配的学生
        }

        // 获取学生信息
        const [students] = await connection.query(`
          SELECT u.name FROM students s
          JOIN users u ON s.user_id = u.id
          WHERE s.id = ?
        `, [studentId]);

        if (students.length === 0) {
          continue;
        }

        // 执行分配
        await connection.query(
          'INSERT INTO student_teacher (student_id, teacher_id) VALUES (?, ?)',
          [studentId, teacherId]
        );

        assignedCount++;
        assignedStudentNames.push(students[0].name);
      }

      await connection.commit();

      // 记录操作日志
      if (adminInfo) {
        await logAdminAction(adminInfo.admin_id, adminInfo.admin_name, 'assign_student', {
          teacherId,
          teacherName,
          studentIds,
          assignedCount,
          assignedStudents: assignedStudentNames
        });
      }

      res.status(200).json({
        code: 200,
        message: `成功分配 ${assignedCount} 名学生`,
        data: {
          assignedCount,
          teacherId,
          teacherName
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('分配学生失败:', error);
    res.status(500).json({
      code: 500,
      message: '分配失败',
      error: error.message
    });
  }
};

// 取消学生分配
const unassignStudent = async (req, res) => {
  try {
    const { userId } = req.user;
    const { assignmentId } = req.params;

    // 获取管理员信息
    const [admins] = await pool.promise().query(`
      SELECT t.id as admin_id, u.name as admin_name 
      FROM admins t 
      JOIN users u ON t.user_id = u.id 
      WHERE t.user_id = ?
    `, [userId]);
    const adminInfo = admins[0];

    // 获取分配信息
    const [assignments] = await pool.promise().query(`
      SELECT st.id, st.student_id, st.teacher_id,
             u_student.name as student_name,
             u_teacher.name as teacher_name
      FROM student_teacher st
      JOIN students s ON st.student_id = s.id
      JOIN users u_student ON s.user_id = u_student.id
      JOIN teachers t ON st.teacher_id = t.id
      JOIN users u_teacher ON t.user_id = u_teacher.id
      WHERE st.id = ?
    `, [assignmentId]);

    if (assignments.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '取消失败',
        error: '分配记录不存在'
      });
    }

    const assignment = assignments[0];

    // 删除分配
    await pool.promise().query('DELETE FROM student_teacher WHERE id = ?', [assignmentId]);

    // 记录操作日志
    if (adminInfo) {
      await logAdminAction(adminInfo.admin_id, adminInfo.admin_name, 'unassign_student', {
        assignmentId,
        studentId: assignment.student_id,
        studentName: assignment.student_name,
        teacherId: assignment.teacher_id,
        teacherName: assignment.teacher_name
      });
    }

    res.status(200).json({
      code: 200,
      message: '取消分配成功',
      data: {
        assignmentId,
        studentName: assignment.student_name,
        teacherName: assignment.teacher_name
      }
    });
  } catch (error) {
    console.error('取消分配失败:', error);
    res.status(500).json({
      code: 500,
      message: '取消失败',
      error: error.message
    });
  }
};

const getCompanies = async (req, res) => {
  try {
    const { status, page = 1, pageSize = 20 } = req.query;
    let where = ''; const params = [];
    if (status) { where = 'WHERE c.status = ?'; params.push(status); }
    const offset = (page - 1) * pageSize;
    const [list] = await pool.promise().query('SELECT c.*, u.name as contact_name FROM companies c LEFT JOIN company_users cu ON c.id = cu.company_id LEFT JOIN users u ON cu.user_id = u.id ' + where + ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?', [...params, parseInt(pageSize), offset]);
    const [[{ total }]] = await pool.promise().query('SELECT COUNT(*) as total FROM companies c ' + where, params);
    res.status(200).json({ code: 200, message: 'ok', data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) { res.status(500).json({ code: 500, message: 'error', error: error.message }); }
};

const reviewCompany = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { status, remark } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ code: 400, message: 'invalid status' });
    const reviewerId = req.user.userId;
    await pool.promise().query('UPDATE companies SET status=?, reviewer_id=?, review_remark=?, reviewed_at=NOW() WHERE id=?', [status, reviewerId, remark || '', companyId]);
    res.status(200).json({ code: 200, message: status === 'approved' ? 'approved' : 'rejected' });
  } catch (error) { res.status(500).json({ code: 500, message: 'error', error: error.message }); }
};

module.exports = {
  getProfile,
  setRoles,
  addAccount,
  updateAccount,
  deleteAccount,
  publishNotification,
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  resetStudentPassword,
  getAdminLogs,
  getDashboard,
  getTeachers,
  getAssignments,
  getUnassignedStudents,
  assignStudent,
  unassignStudent,
  getCompanies,
  reviewCompany
};
