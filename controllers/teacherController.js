const pool = require('../config/db');

// 获取教师个人信息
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

    // 获取教师信息
    const [teachers] = await pool.promise().query(
      'SELECT teacher_id, department FROM teachers WHERE user_id = ?',
      [userId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '教师信息不存在'
      });
    }

    const user = users[0];
    const teacher = teachers[0];

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        userId: userId.toString(),
        name: user.name,
        phone: user.phone,
        teacherId: teacher.teacher_id,
        department: teacher.department
      }
    });
  } catch (error) {
    console.error('获取教师信息失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 更新教师个人信息
const updateProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const { name, department, phone } = req.body;

    // 开始事务
    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 更新用户信息
      if (name || phone) {
        const updates = [];
        const params = [];
        if (name) {
          updates.push('name = ?');
          params.push(name);
        }
        if (phone) {
          updates.push('phone = ?');
          params.push(phone);
        }
        params.push(userId);

        if (updates.length > 0) {
          await connection.query(
            `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
            params
          );
        }
      }

      // 更新教师信息
      if (department) {
        await connection.query(
          'UPDATE teachers SET department = ? WHERE user_id = ?',
          [department, userId]
        );
      }

      await connection.commit();

      // 获取更新后的信息
      const [users] = await pool.promise().query(
        'SELECT name, phone FROM users WHERE id = ?',
        [userId]
      );
      const [teachers] = await pool.promise().query(
        'SELECT teacher_id, department FROM teachers WHERE user_id = ?',
        [userId]
      );

      const user = users[0];
      const teacher = teachers[0];

      res.status(200).json({
        code: 200,
        message: '更新成功',
        data: {
          userId: userId.toString(),
          name: user.name,
          phone: user.phone,
          teacherId: teacher.teacher_id,
          department: teacher.department
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('更新教师信息失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新失败',
      error: error.message
    });
  }
};

// 获取教师分配的学生列表
const getStudents = async (req, res) => {
  try {
    const { userId } = req.user;

    // 获取教师ID
    const [teachers] = await pool.promise().query(
      'SELECT id FROM teachers WHERE user_id = ?',
      [userId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;

    // 获取分配给该教师的学生列表
    const [students] = await pool.promise().query(`
      SELECT 
        s.id,
        s.user_id,
        s.student_id,
        s.major,
        s.class,
        u.name as student_name,
        u.phone as student_phone
      FROM students s
      JOIN users u ON s.user_id = u.id
      JOIN student_teacher st ON s.id = st.student_id
      WHERE st.teacher_id = ?
      ORDER BY u.name ASC
    `, [teacherId]);

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: students.map(student => ({
        id: student.id.toString(),
        userId: student.user_id.toString(),
        studentId: student.student_id,
        major: student.major,
        class: student.class,
        name: student.student_name,
        phone: student.student_phone
      }))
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

// 获取学生打卡记录
const getStudentCheckins = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId } = req.params;
    const { page = 1, pageSize = 10, startDate, endDate } = req.query;

    // 验证学生是否属于该教师
    const [teachers] = await pool.promise().query(
      'SELECT id FROM teachers WHERE user_id = ?',
      [userId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;

    // 验证学生分配关系
    const [assignment] = await pool.promise().query(
      'SELECT id FROM student_teacher WHERE teacher_id = ? AND student_id = ?',
      [teacherId, studentId]
    );

    if (assignment.length === 0) {
      return res.status(403).json({
        code: 403,
        message: '获取失败',
        error: '无权查看该学生的打卡记录'
      });
    }

    // 构建查询条件
    let whereClause = 'WHERE c.student_id = ?';
    const params = [studentId];

    if (startDate) {
      whereClause += ' AND c.checkin_time >= ?';
      params.push(startDate);
    }

    if (endDate) {
      whereClause += ' AND c.checkin_time <= ?';
      params.push(endDate + ' 23:59:59');
    }

    // 计算偏移量
    const offset = (page - 1) * pageSize;
    params.push(parseInt(pageSize), offset);

    // 获取打卡记录
    const [checkins] = await pool.promise().query(`
      SELECT 
        c.id,
        c.checkin_time,
        c.latitude,
        c.longitude,
        c.address,
        c.content
      FROM checkins c
      ${whereClause}
      ORDER BY c.checkin_time DESC
      LIMIT ? OFFSET ?
    `, params);

    // 获取总记录数
    const countParams = params.slice(0, -2); // 移除LIMIT参数
    const [totalResult] = await pool.promise().query(`
      SELECT COUNT(*) as total FROM checkins c ${whereClause}
    `, countParams);

    const total = totalResult[0].total;

    // 获取每个打卡记录的图片和评论
    const list = [];
    for (const checkin of checkins) {
      // 获取图片
      const [images] = await pool.promise().query(
        'SELECT id, image_path, image_name, original_name FROM checkin_images WHERE checkin_id = ?',
        [checkin.id]
      );

      // 获取评论
      const [comments] = await pool.promise().query(`
        SELECT 
          cc.id,
          cc.comment_text,
          cc.created_at,
          u.name as teacher_name
        FROM checkin_comments cc
        JOIN teachers t ON cc.teacher_id = t.id
        JOIN users u ON t.user_id = u.id
        WHERE cc.checkin_id = ?
        ORDER BY cc.created_at ASC
      `, [checkin.id]);

      list.push({
        checkinId: checkin.id.toString(),
        checkinTime: checkin.checkin_time,
        latitude: checkin.latitude,
        longitude: checkin.longitude,
        address: checkin.address,
        content: checkin.content || '',
        images: images.map(image => {
          let imagePath = image.image_path;
          // 确保路径格式正确
          if (imagePath && !imagePath.startsWith('/')) {
            if (imagePath.startsWith('public/')) {
              imagePath = '/' + imagePath.substring(7);
            } else if (imagePath.startsWith('uploads/')) {
              imagePath = '/' + imagePath;
            } else if (!imagePath.startsWith('/')) {
              imagePath = '/' + imagePath;
            }
          }
          console.log('老师端处理图片路径:', { original: image.image_path, final: imagePath });
          return {
            imageId: image.id.toString(),
            imagePath: imagePath,
            imageName: image.image_name,
            originalName: image.original_name
          };
        }),
        comments: comments.map(comment => ({
          commentId: comment.id.toString(),
          commentText: comment.comment_text,
          teacherName: comment.teacher_name,
          createdAt: comment.created_at
        }))
      });
    }

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        list,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取学生打卡记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 为打卡记录添加评论
const addComment = async (req, res) => {
  try {
    const { userId } = req.user;
    const { checkinId } = req.params;
    const { commentText } = req.body;

    // 验证评论内容
    if (!commentText || commentText.trim() === '') {
      return res.status(400).json({
        code: 400,
        message: '评论失败',
        error: '评论内容不能为空'
      });
    }

    // 获取教师ID
    const [teachers] = await pool.promise().query(
      'SELECT id FROM teachers WHERE user_id = ?',
      [userId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '评论失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;

    // 验证打卡记录存在
    const [checkins] = await pool.promise().query(
      'SELECT id, student_id FROM checkins WHERE id = ?',
      [checkinId]
    );

    if (checkins.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '评论失败',
        error: '打卡记录不存在'
      });
    }

    const studentId = checkins[0].student_id;

    // 验证教师是否有权限评论该学生的打卡
    const [assignment] = await pool.promise().query(
      'SELECT id FROM student_teacher WHERE teacher_id = ? AND student_id = ?',
      [teacherId, studentId]
    );

    if (assignment.length === 0) {
      return res.status(403).json({
        code: 403,
        message: '评论失败',
        error: '无权评论该学生的打卡记录'
      });
    }

    // 添加评论
    const [result] = await pool.promise().query(
      'INSERT INTO checkin_comments (checkin_id, teacher_id, comment_text) VALUES (?, ?, ?)',
      [checkinId, teacherId, commentText.trim()]
    );

    // 获取添加的评论详情
    const [newComment] = await pool.promise().query(`
      SELECT 
        cc.id,
        cc.comment_text,
        cc.created_at,
        u.name as teacher_name
      FROM checkin_comments cc
      JOIN teachers t ON cc.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      WHERE cc.id = ?
    `, [result.insertId]);

    res.status(200).json({
      code: 200,
      message: '评论成功',
      data: {
        commentId: newComment[0].id.toString(),
        commentText: newComment[0].comment_text,
        teacherName: newComment[0].teacher_name,
        createdAt: newComment[0].created_at
      }
    });
  } catch (error) {
    console.error('添加评论失败:', error);
    res.status(500).json({
      code: 500,
      message: '评论失败',
      error: error.message
    });
  }
};

// 获取学生实习资料列表
const getStudentDocuments = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId } = req.params;

    // 获取教师ID
    const [teachers] = await pool.promise().query(
      'SELECT id FROM teachers WHERE user_id = ?',
      [userId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;

    // 验证学生分配关系
    const [assignment] = await pool.promise().query(
      'SELECT id FROM student_teacher WHERE teacher_id = ? AND student_id = ?',
      [teacherId, studentId]
    );

    if (assignment.length === 0) {
      return res.status(403).json({
        code: 403,
        message: '获取失败',
        error: '无权查看该学生的资料'
      });
    }

    // 获取学生资料列表
    const [documents] = await pool.promise().query(`
      SELECT 
        d.id,
        d.type,
        d.file_name,
        d.file_path,
        d.status,
        d.score,
        d.comment,
        d.appraised_at,
        d.created_at,
        d.updated_at,
        u.name as teacher_name
      FROM internship_documents d
      LEFT JOIN teachers t ON d.teacher_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE d.student_id = ?
      ORDER BY d.created_at DESC
    `, [studentId]);

    const documentList = documents.map(doc => ({
      id: doc.id.toString(),
      type: doc.type,
      typeName: getTypeName(doc.type),
      fileName: doc.file_name,
      fileUrl: doc.file_path,
      status: doc.status,
      statusName: getStatusName(doc.status),
      score: doc.score,
      comment: doc.comment,
      teacherName: doc.teacher_name,
      appraisedAt: doc.appraised_at,
      createdAt: doc.created_at,
      updatedAt: doc.updated_at
    }));

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: documentList
    });
  } catch (error) {
    console.error('获取学生资料失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 鉴定实习资料
const appraiseDocument = async (req, res) => {
  try {
    const { userId } = req.user;
    const { documentId } = req.params;
    const { status, score, comment } = req.body;

    // 验证状态
    const allowedStatuses = ['approved', 'rejected'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        code: 400,
        message: '鉴定失败',
        error: '状态无效'
      });
    }

    // 验证评分（如果有）
    if (score !== undefined && score !== null && (score < 0 || score > 100)) {
      return res.status(400).json({
        code: 400,
        message: '鉴定失败',
        error: '评分必须在0-100之间'
      });
    }

    // 获取教师ID
    const [teachers] = await pool.promise().query(
      'SELECT id FROM teachers WHERE user_id = ?',
      [userId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '鉴定失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;

    // 获取资料信息并验证权限
    const [documents] = await pool.promise().query(`
      SELECT d.id, d.student_id
      FROM internship_documents d
      JOIN student_teacher st ON d.student_id = st.student_id
      WHERE d.id = ? AND st.teacher_id = ?
    `, [documentId, teacherId]);

    if (documents.length === 0) {
      return res.status(403).json({
        code: 403,
        message: '鉴定失败',
        error: '无权鉴定该资料'
      });
    }

    // 更新资料信息
    await pool.promise().query(
      'UPDATE internship_documents SET status = ?, score = ?, comment = ?, teacher_id = ?, appraised_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, score || null, comment || null, teacherId, documentId]
    );

    // 获取更新后的资料信息
    const [updatedDoc] = await pool.promise().query(`
      SELECT 
        d.id,
        d.type,
        d.file_name,
        d.file_path,
        d.status,
        d.score,
        d.comment,
        d.appraised_at,
        d.created_at,
        d.updated_at,
        u.name as teacher_name
      FROM internship_documents d
      LEFT JOIN teachers t ON d.teacher_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE d.id = ?
    `, [documentId]);

    const doc = updatedDoc[0];

    res.status(200).json({
      code: 200,
      message: '鉴定成功',
      data: {
        id: doc.id.toString(),
        type: doc.type,
        typeName: getTypeName(doc.type),
        fileName: doc.file_name,
        fileUrl: doc.file_path,
        status: doc.status,
        statusName: getStatusName(doc.status),
        score: doc.score,
        comment: doc.comment,
        teacherName: doc.teacher_name,
        appraisedAt: doc.appraised_at,
        createdAt: doc.created_at,
        updatedAt: doc.updated_at
      }
    });
  } catch (error) {
    console.error('鉴定资料失败:', error);
    res.status(500).json({
      code: 500,
      message: '鉴定失败',
      error: error.message
    });
  }
};

// 辅助函数：获取资料类型名称
function getTypeName(type) {
  const typeNames = {
    'agreement': '实习协议',
    'appraisal': '实习鉴定',
    'summary': '实习总结'
  };
  return typeNames[type] || type;
}

// 辅助函数：获取状态名称
function getStatusName(status) {
  const statusNames = {
    'pending': '待鉴定',
    'approved': '已通过',
    'rejected': '已驳回'
  };
  return statusNames[status] || status;
}

// 删除单个打卡记录
const deleteCheckin = async (req, res) => {
  try {
    const { userId } = req.user;
    const { checkinId } = req.params;

    console.log('=== 删除打卡记录调试 ===');
    console.log('1. 用户ID:', userId);
    console.log('2. 打卡ID:', checkinId);

    // 获取教师信息
    const [teachers] = await pool.promise().query(`
      SELECT t.id as teacher_id, u.name as teacher_name
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.user_id = ?
    `, [userId]);

    console.log('3. 找到的教师:', teachers);

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].teacher_id;
    const teacherName = teachers[0].teacher_name;

    // 先检查打卡记录是否存在
    const [checkins] = await pool.promise().query(`
      SELECT c.*, u.name as student_name 
      FROM checkins c
      JOIN students s ON c.student_id = s.id
      JOIN users u ON s.user_id = u.id
      WHERE c.id = ?
    `, [checkinId]);

    console.log('4. 找到的打卡记录:', checkins);

    if (checkins.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '打卡记录不存在'
      });
    }

    const checkin = checkins[0];
    const studentId = checkin.student_id;
    const studentName = checkin.student_name;

    // 验证权限
    const [auth] = await pool.promise().query(`
      SELECT * FROM student_teacher 
      WHERE student_id = ? AND teacher_id = ?
    `, [studentId, teacherId]);

    console.log('5. 权限验证:', auth);

    // 简单删除，先不使用事务
    console.log('6. 开始删除...');

    // 删除相关数据
    await pool.promise().query('DELETE FROM checkin_images WHERE checkin_id = ?', [checkinId]);
    await pool.promise().query('DELETE FROM checkin_comments WHERE checkin_id = ?', [checkinId]);
    await pool.promise().query('DELETE FROM checkins WHERE id = ?', [checkinId]);

    // 记录日志
    const contentSummary = (checkin.content || '').substring(0, 100);
    await pool.promise().query(`
      INSERT INTO operation_logs 
      (operator_id, operator_name, student_id, student_name, operation_type, 
       deleted_checkin_ids, deleted_content, deleted_count) 
      VALUES (?, ?, ?, ?, 'delete_single', ?, ?, 1)
    `, [teacherId, teacherName, studentId, studentName, checkinId, contentSummary]);

    console.log('7. 删除成功');

    res.status(200).json({
      code: 200,
      message: '删除成功',
      data: {
        deletedId: checkinId.toString(),
        message: '打卡记录已成功删除'
      }
    });
  } catch (error) {
    console.error('❌ 删除打卡记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除失败',
      error: error.message
    });
  }
};

// 批量删除打卡记录
const deleteCheckinsBatch = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId, checkinIds } = req.body;

    console.log('=== 批量删除打卡调试 ===');
    console.log('1. 用户ID:', userId);
    console.log('2. 学生ID:', studentId);
    console.log('3. 打卡ID列表:', checkinIds);

    if (!checkinIds || !Array.isArray(checkinIds) || checkinIds.length === 0) {
      return res.status(400).json({
        code: 400,
        message: '删除失败',
        error: '请选择要删除的打卡记录'
      });
    }

    // 获取教师信息
    const [teachers] = await pool.promise().query(`
      SELECT t.id as teacher_id, u.name as teacher_name
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.user_id = ?
    `, [userId]);

    console.log('4. 找到的教师:', teachers);

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].teacher_id;
    const teacherName = teachers[0].teacher_name;

    // 获取学生信息
    const [students] = await pool.promise().query(`
      SELECT u.name as student_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `, [studentId]);

    console.log('5. 找到的学生:', students);

    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '学生不存在'
      });
    }

    const studentName = students[0].student_name;

    // 获取要删除的打卡记录
    const placeholders = checkinIds.map(() => '?').join(',');
    const [checkins] = await pool.promise().query(`
      SELECT c.id, c.content
      FROM checkins c
      WHERE c.id IN (${placeholders}) AND c.student_id = ?
    `, [...checkinIds, studentId]);

    console.log('6. 找到的打卡记录:', checkins);

    if (checkins.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '未找到可删除的打卡记录'
      });
    }

    // 执行删除
    console.log('7. 开始删除...');
    for (const checkin of checkins) {
      await pool.promise().query('DELETE FROM checkin_images WHERE checkin_id = ?', [checkin.id]);
      await pool.promise().query('DELETE FROM checkin_comments WHERE checkin_id = ?', [checkin.id]);
      await pool.promise().query('DELETE FROM checkins WHERE id = ?', [checkin.id]);
    }

    // 记录日志
    const deletedIds = checkins.map(c => c.id).join(',');
    const contentSummaries = checkins.map(c => (c.content || '').substring(0, 50)).join(' | ');

    await pool.promise().query(`
      INSERT INTO operation_logs 
      (operator_id, operator_name, student_id, student_name, operation_type, 
       deleted_checkin_ids, deleted_content, deleted_count) 
      VALUES (?, ?, ?, ?, 'delete_batch', ?, ?, ?)
    `, [teacherId, teacherName, studentId, studentName, deletedIds, contentSummaries, checkins.length]);

    console.log('8. 批量删除成功，删除数量:', checkins.length);

    res.status(200).json({
      code: 200,
      message: '删除成功',
      data: {
        deletedCount: checkins.length,
        deletedIds: checkins.map(c => c.id.toString()),
        message: `已成功删除 ${checkins.length} 条打卡记录`
      }
    });
  } catch (error) {
    console.error('❌ 批量删除打卡记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除失败',
      error: error.message
    });
  }
};

// 按日期删除打卡记录
const deleteCheckinsByDate = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId, date } = req.body;

    console.log('按日期删除打卡，studentId:', studentId, 'date:', date);

    if (!date) {
      return res.status(400).json({
        code: 400,
        message: '删除失败',
        error: '请选择日期'
      });
    }

    // 获取教师ID和姓名
    const [teachers] = await pool.promise().query(`
      SELECT t.id, u.name
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.user_id = ?
    `, [userId]);

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;
    const teacherName = teachers[0].name;

    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 验证学生分配关系
      const [assignment] = await connection.query(
        'SELECT id FROM student_teacher WHERE teacher_id = ? AND student_id = ?',
        [teacherId, studentId]
      );

      if (assignment.length === 0) {
        await connection.rollback();
        return res.status(403).json({
          code: 403,
          message: '删除失败',
          error: '无权删除该学生的打卡记录'
        });
      }

      // 获取学生姓名
      const [students] = await connection.query(`
        SELECT u.name as student_name
        FROM students s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ?
      `, [studentId]);

      const studentName = students[0].student_name;

      // 获取指定日期的打卡记录
      const [checkins] = await connection.query(`
        SELECT c.id, c.content
        FROM checkins c
        WHERE c.student_id = ? 
        AND DATE(c.checkin_time) = ?
      `, [studentId, date]);

      if (checkins.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          code: 404,
          message: '删除失败',
          error: '该日期没有打卡记录'
        });
      }

      console.log('找到的打卡记录:', checkins);

      // 记录删除的内容摘要
      const deletedIds = checkins.map(c => c.id).join(',');
      const contentSummaries = checkins.map(c => (c.content || '').substring(0, 50)).join(' | ');

      // 执行删除
      for (const checkin of checkins) {
        await connection.query('DELETE FROM checkin_images WHERE checkin_id = ?', [checkin.id]);
        await connection.query('DELETE FROM checkin_comments WHERE checkin_id = ?', [checkin.id]);
        await connection.query('DELETE FROM checkins WHERE id = ?', [checkin.id]);
      }

      // 记录操作日志
      await connection.query(`
        INSERT INTO operation_logs 
        (operator_id, operator_name, student_id, student_name, operation_type, 
         deleted_checkin_ids, deleted_date, deleted_content, deleted_count) 
        VALUES (?, ?, ?, ?, 'delete_all_by_date', ?, ?, ?, ?)
      `, [teacherId, teacherName, studentId, studentName, deletedIds, date, contentSummaries, checkins.length]);

      await connection.commit();

      console.log('按日期删除成功，删除数量:', checkins.length);

      res.status(200).json({
        code: 200,
        message: '删除成功',
        data: {
          deletedCount: checkins.length,
          deletedIds: checkins.map(c => c.id.toString()),
          date: date,
          message: `已成功删除 ${date} 的 ${checkins.length} 条打卡记录`
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('按日期删除打卡记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除失败',
      error: error.message
    });
  }
};

// 删除学生所有打卡记录
const deleteAllCheckins = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId } = req.body;

    console.log('删除学生所有打卡，studentId:', studentId);

    // 获取教师ID和姓名
    const [teachers] = await pool.promise().query(`
      SELECT t.id, u.name
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.user_id = ?
    `, [userId]);

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '删除失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;
    const teacherName = teachers[0].name;

    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 验证学生分配关系
      const [assignment] = await connection.query(
        'SELECT id FROM student_teacher WHERE teacher_id = ? AND student_id = ?',
        [teacherId, studentId]
      );

      if (assignment.length === 0) {
        await connection.rollback();
        return res.status(403).json({
          code: 403,
          message: '删除失败',
          error: '无权删除该学生的打卡记录'
        });
      }

      // 获取学生姓名
      const [students] = await connection.query(`
        SELECT u.name as student_name
        FROM students s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ?
      `, [studentId]);

      const studentName = students[0].student_name;

      // 获取所有打卡记录
      const [checkins] = await connection.query(`
        SELECT c.id, c.content
        FROM checkins c
        WHERE c.student_id = ?
      `, [studentId]);

      if (checkins.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          code: 404,
          message: '删除失败',
          error: '该学生没有打卡记录'
        });
      }

      console.log('找到的打卡记录:', checkins);

      // 记录删除的内容摘要
      const deletedIds = checkins.map(c => c.id).join(',');
      const contentSummaries = checkins.map(c => (c.content || '').substring(0, 30)).join(' | ');

      // 执行删除
      for (const checkin of checkins) {
        await connection.query('DELETE FROM checkin_images WHERE checkin_id = ?', [checkin.id]);
        await connection.query('DELETE FROM checkin_comments WHERE checkin_id = ?', [checkin.id]);
        await connection.query('DELETE FROM checkins WHERE id = ?', [checkin.id]);
      }

      // 记录操作日志
      await connection.query(`
        INSERT INTO operation_logs 
        (operator_id, operator_name, student_id, student_name, operation_type, 
         deleted_checkin_ids, deleted_content, deleted_count) 
        VALUES (?, ?, ?, ?, 'delete_all', ?, ?, ?)
      `, [teacherId, teacherName, studentId, studentName, deletedIds, contentSummaries, checkins.length]);

      await connection.commit();

      console.log('删除所有打卡成功，删除数量:', checkins.length);

      res.status(200).json({
        code: 200,
        message: '删除成功',
        data: {
          deletedCount: checkins.length,
          deletedIds: checkins.map(c => c.id.toString()),
          message: `已成功删除该学生的全部 ${checkins.length} 条打卡记录`
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('删除学生所有打卡记录失败:', error);
    res.status(500).json({
      code: 500,
      message: '删除失败',
      error: error.message
    });
  }
};

// 获取操作日志
const getOperationLogs = async (req, res) => {
  try {
    const { userId } = req.user;
    const { page = 1, pageSize = 20, studentId, startDate, endDate } = req.query;

    // 获取教师ID
    const [teachers] = await pool.promise().query(
      'SELECT id FROM teachers WHERE user_id = ?',
      [userId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '教师信息不存在'
      });
    }

    const teacherId = teachers[0].id;

    // 构建查询条件
    let whereClause = 'WHERE operator_id = ?';
    const params = [teacherId];

    if (studentId) {
      whereClause += ' AND student_id = ?';
      params.push(studentId);
    }

    if (startDate) {
      whereClause += ' AND DATE(operation_time) >= ?';
      params.push(startDate);
    }

    if (endDate) {
      whereClause += ' AND DATE(operation_time) <= ?';
      params.push(endDate);
    }

    // 计算偏移量
    const offset = (page - 1) * pageSize;
    params.push(parseInt(pageSize), offset);

    // 获取日志列表
    const [logs] = await pool.promise().query(`
      SELECT * FROM operation_logs
      ${whereClause}
      ORDER BY operation_time DESC
      LIMIT ? OFFSET ?
    `, params);

    // 获取总记录数
    const countParams = params.slice(0, -2);
    const [totalResult] = await pool.promise().query(`
      SELECT COUNT(*) as total FROM operation_logs ${whereClause}
    `, countParams);

    const total = totalResult[0].total;

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        list: logs.map(log => ({
          id: log.id.toString(),
          operatorName: log.operator_name,
          studentName: log.student_name,
          operationType: log.operation_type,
          operationTypeName: getOperationTypeName(log.operation_type),
          deletedCount: log.deleted_count,
          deletedDate: log.deleted_date,
          operationTime: log.operation_time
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

// 辅助函数：获取操作类型名称
function getOperationTypeName(type) {
  const typeNames = {
    'delete_single': '删除单条',
    'delete_batch': '批量删除',
    'delete_all_by_date': '按日期删除',
    'delete_all': '删除全部'
  };
  return typeNames[type] || type;
}

module.exports = {
  getProfile,
  updateProfile,
  getStudents,
  getStudentCheckins,
  addComment,
  getStudentDocuments,
  appraiseDocument,
  deleteCheckin,
  deleteCheckinsBatch,
  deleteCheckinsByDate,
  deleteAllCheckins,
  getOperationLogs
};
