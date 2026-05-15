const pool = require('../config/db');
const fs = require('fs');
const path = require('path');
const { processImages, sanitizeFilename } = require('../utils/imageProcessor');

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

    // 获取学生信息
    const [students] = await pool.promise().query(
      'SELECT student_id, major, class FROM students WHERE user_id = ?',
      [userId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '学生信息不存在'
      });
    }

    const user = users[0];
    const student = students[0];

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: {
        userId: userId.toString(),
        name: user.name,
        phone: user.phone,
        studentId: student.student_id,
        major: student.major,
        class: student.class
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

// 更新个人信息
const updateProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const { name, major, class: className } = req.body;

    // 开始事务
    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 更新用户信息
      if (name) {
        await connection.query(
          'UPDATE users SET name = ? WHERE id = ?',
          [name, userId]
        );
      }

      // 更新学生信息
      await connection.query(
        'UPDATE students SET major = ?, class = ? WHERE user_id = ?',
        [major || '', className || '', userId]
      );

      await connection.commit();

      // 获取更新后的信息
      const [users] = await pool.promise().query(
        'SELECT name, phone FROM users WHERE id = ?',
        [userId]
      );
      const [students] = await pool.promise().query(
        'SELECT student_id, major, class FROM students WHERE user_id = ?',
        [userId]
      );

      const user = users[0];
      const student = students[0];

      res.status(200).json({
        code: 200,
        message: '更新成功',
        data: {
          userId: userId.toString(),
          name: user.name,
          phone: user.phone,
          studentId: student.student_id,
          major: student.major,
          class: student.class
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('更新个人信息失败:', error);
    res.status(500).json({
      code: 500,
      message: '更新失败',
      error: error.message
    });
  }
};

// 提交实习信息
const submitInternship = async (req, res) => {
  try {
    const { userId } = req.user;
    const { companyName, position, startDate, endDate, address } = req.body;

    // 验证参数
    if (!companyName || !position || !startDate || !endDate || !address) {
      return res.status(400).json({
        code: 400,
        message: '提交失败',
        error: '缺少必要参数'
      });
    }

    // 获取学生ID
    const [students] = await pool.promise().query(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '提交失败',
        error: '学生信息不存在'
      });
    }

    const studentId = students[0].id;

    // 检查是否已有实习信息
    const [internships] = await pool.promise().query(
      'SELECT id FROM internships WHERE student_id = ?',
      [studentId]
    );

    let internshipId;

    if (internships.length > 0) {
      // 更新实习信息
      await pool.promise().query(
        'UPDATE internships SET company_name = ?, position = ?, start_date = ?, end_date = ?, address = ? WHERE student_id = ?',
        [companyName, position, startDate, endDate, address, studentId]
      );
      internshipId = internships[0].id;
    } else {
      // 创建实习信息
      const [result] = await pool.promise().query(
        'INSERT INTO internships (student_id, company_name, position, start_date, end_date, address) VALUES (?, ?, ?, ?, ?, ?)',
        [studentId, companyName, position, startDate, endDate, address]
      );
      internshipId = result.insertId;
    }

    res.status(200).json({
      code: 200,
      message: '提交成功',
      data: {
        internshipId: internshipId.toString(),
        companyName,
        position,
        startDate,
        endDate,
        address
      }
    });
  } catch (error) {
    console.error('提交实习信息失败:', error);
    res.status(500).json({
      code: 500,
      message: '提交失败',
      error: error.message
    });
  }
};

// 上传实习资料
const uploadDocument = async (req, res) => {
  try {
    const { userId } = req.user;
    const { type } = req.body;
    const file = req.file;

    // 验证参数
    if (!type || !file) {
      return res.status(400).json({
        code: 400,
        message: '上传失败',
        error: '缺少必要参数'
      });
    }

    // 验证文件类型
    const allowedTypes = ['agreement', 'appraisal', 'summary'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        code: 400,
        message: '上传失败',
        error: '文件类型不支持'
      });
    }

    // 验证文件格式（只允许图片）
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/bmp', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return res.status(400).json({
        code: 400,
        message: '上传失败',
        error: '只支持图片格式（JPG, PNG, GIF, BMP, WEBP）'
      });
    }

    // 验证文件大小（最大10MB）
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return res.status(400).json({
        code: 400,
        message: '上传失败',
        error: '文件大小不能超过10MB'
      });
    }

    // 获取学生ID
    const [students] = await pool.promise().query(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '上传失败',
        error: '学生信息不存在'
      });
    }

    const studentId = students[0].id;

    // 确保上传目录存在
    const uploadDir = path.join(__dirname, '../public/uploads/documents');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // 处理原始文件名用于显示
    let originalName = file.originalname;
    try {
      // 尝试修复编码问题
      if (originalName.includes('Ã') || originalName.includes('å')) {
        originalName = Buffer.from(originalName, 'latin1').toString('utf8');
      }
    } catch (e) {
      console.log('文件名编码修复失败，使用原文件名');
    }

    // 使用统一的文件名清理函数
    const cleanBaseName = sanitizeFilename(file.originalname);
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const ext = path.extname(file.originalname) || '.jpg';
    const fileName = `${cleanBaseName}_${timestamp}_${randomStr}${ext}`;
    const filePath = path.join(uploadDir, fileName);

    // 保存文件
    fs.renameSync(file.path, filePath);

    // 检查是否已有同类型文件
    const [documents] = await pool.promise().query(
      'SELECT id, file_path FROM internship_documents WHERE student_id = ? AND type = ?',
      [studentId, type]
    );

    let documentId;

    if (documents.length > 0) {
      // 删除旧文件
      const oldFilePath = path.join(__dirname, '../public', documents[0].file_path);
      if (fs.existsSync(oldFilePath)) {
        try {
          fs.unlinkSync(oldFilePath);
        } catch (err) {
          console.error('删除旧文件失败:', err);
        }
      }

      // 更新文件信息
      await pool.promise().query(
        'UPDATE internship_documents SET file_name = ?, file_path = ?, status = ?, score = NULL, comment = NULL, teacher_id = NULL, appraised_at = NULL WHERE student_id = ? AND type = ?',
        [originalName, `/uploads/documents/${fileName}`, 'pending', studentId, type]
      );
      documentId = documents[0].id;
    } else {
      // 创建文件信息
      const [result] = await pool.promise().query(
        'INSERT INTO internship_documents (student_id, type, file_name, file_path) VALUES (?, ?, ?, ?)',
        [studentId, type, originalName, `/uploads/documents/${fileName}`]
      );
      documentId = result.insertId;
    }

    res.status(200).json({
      code: 200,
      message: '上传成功',
      data: {
        fileId: documentId.toString(),
        fileName: file.originalname,
        fileUrl: `/uploads/documents/${fileName}`,
        type
      }
    });
  } catch (error) {
    console.error('上传实习资料失败:', error);
    res.status(500).json({
      code: 500,
      message: '上传失败',
      error: error.message
    });
  }
};

// 获取实习资料列表
const getDocuments = async (req, res) => {
  try {
    const { userId } = req.user;

    // 获取学生ID
    const [students] = await pool.promise().query(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '学生信息不存在'
      });
    }

    const studentId = students[0].id;

    // 获取资料列表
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
    console.error('获取实习资料失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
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

// 打卡
const checkin = async (req, res) => {
  try {
    console.log('打卡请求开始');
    const { userId } = req.user;
    const { latitude, longitude, address, content } = req.body;
    const images = req.files || [];

    console.log('请求参数:', { latitude, longitude, address, content });
    console.log('上传的图片数量:', images.length);
    if (images.length > 0) {
      console.log('图片信息:', images.map(img => ({ originalname: img.originalname, path: img.path, mimetype: img.mimetype })));
    }

    // 验证参数
    if (!latitude || !longitude || !address) {
      console.log('缺少必要参数');
      return res.status(400).json({
        code: 400,
        message: '打卡失败',
        error: '缺少必要参数'
      });
    }

    // 获取学生ID
    const [students] = await pool.promise().query(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );

    if (students.length === 0) {
      console.log('学生信息不存在');
      return res.status(404).json({
        code: 404,
        message: '打卡失败',
        error: '学生信息不存在'
      });
    }

    const studentId = students[0].id;
    console.log('学生ID:', studentId);

    // 开始事务
    const connection = await pool.promise().getConnection();
    let processedImagePaths = [];
    try {
      await connection.beginTransaction();

      // 记录打卡信息
      const [result] = await connection.query(
        'INSERT INTO checkins (student_id, latitude, longitude, address, content) VALUES (?, ?, ?, ?, ?)',
        [studentId, latitude, longitude, address, content]
      );

      const checkinId = result.insertId;
      console.log('打卡记录ID:', checkinId);

      // 处理图片
      if (images.length > 0) {
        // 创建图片存储目录
        const imageDir = path.join(__dirname, '..', 'public', 'uploads', 'checkins', checkinId.toString());
        console.log('图片存储目录:', imageDir);

        // 处理图片
        console.log('开始处理图片');
        processedImagePaths = await processImages(images, imageDir);
        console.log('处理完成的图片路径:', processedImagePaths);

        // 保存图片信息到数据库
        for (let i = 0; i < processedImagePaths.length; i++) {
          const imagePath = processedImagePaths[i];
          const originalName = images[i].originalname;
          const fileName = path.basename(imagePath);

          console.log('保存图片信息:', { checkinId, imagePath, fileName, originalName });

          await connection.query(
            'INSERT INTO checkin_images (checkin_id, image_path, image_name, original_name) VALUES (?, ?, ?, ?)',
            [checkinId, imagePath, fileName, originalName]
          );
        }

        // 清理临时文件
        console.log('清理临时文件...');
        for (const image of images) {
          if (image.path && fs.existsSync(image.path)) {
            try {
              fs.unlinkSync(image.path);
              console.log('删除临时文件:', image.path);
            } catch (unlinkErr) {
              console.error('删除临时文件失败:', unlinkErr);
            }
          }
        }
      }

      await connection.commit();
      console.log('打卡事务提交成功');

      res.status(200).json({
        code: 200,
        message: '打卡成功',
        data: {
          checkinId: checkinId.toString(),
          checkinTime: new Date().toISOString(),
          latitude,
          longitude,
          address,
          content,
          images: processedImagePaths
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('打卡事务回滚');

      // 清理临时文件
      console.log('错误发生，清理临时文件...');
      for (const image of images) {
        if (image.path && fs.existsSync(image.path)) {
          try {
            fs.unlinkSync(image.path);
          } catch (unlinkErr) {
            console.error('删除临时文件失败:', unlinkErr);
          }
        }
      }

      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('打卡失败:', error);
    res.status(500).json({
      code: 500,
      message: '打卡失败',
      error: error.message
    });
  }
};

// 获取打卡历史
const getCheckinHistory = async (req, res) => {
  try {
    const { userId } = req.user;
    const { page = 1, pageSize = 10 } = req.query;

    // 获取学生信息和用户头像
    const [studentUser] = await pool.promise().query(
      'SELECT s.id, u.avatar FROM students s JOIN users u ON s.user_id = u.id WHERE s.user_id = ?',
      [userId]
    );

    if (studentUser.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '获取失败',
        error: '学生信息不存在'
      });
    }

    const studentId = studentUser[0].id;
    const studentAvatar = studentUser[0].avatar;

    // 计算偏移量
    const offset = (page - 1) * pageSize;

    // 获取打卡历史
    const [checkins] = await pool.promise().query(
      'SELECT id, checkin_time, latitude, longitude, address, content FROM checkins WHERE student_id = ? ORDER BY checkin_time DESC LIMIT ? OFFSET ?',
      [studentId, parseInt(pageSize), offset]
    );

    // 获取总记录数
    const [totalResult] = await pool.promise().query(
      'SELECT COUNT(*) as total FROM checkins WHERE student_id = ?',
      [studentId]
    );

    const total = totalResult[0].total;

    // 获取每个打卡记录的图片和评论
    const list = [];
    for (const checkin of checkins) {
      // 获取图片
      const [images] = await pool.promise().query(
        'SELECT id, image_path, image_name, original_name FROM checkin_images WHERE checkin_id = ?',
        [checkin.id]
      );

      console.log('=== 从数据库查询到的图片 ===');
      console.log('checkinId:', checkin.id);
      console.log('images:', images);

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

      const checkinData = {
        checkinId: checkin.id.toString(),
        checkin_id: checkin.id.toString(),
        checkinTime: checkin.checkin_time,
        checkin_time: checkin.checkin_time,
        latitude: checkin.latitude,
        longitude: checkin.longitude,
        address: checkin.address,
        content: checkin.content || '',
        text: checkin.content || '',
        avatar: studentAvatar,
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
          console.log('处理图片路径:', { original: image.image_path, final: imagePath });
          return {
            imageId: image.id.toString(),
            image_id: image.id.toString(),
            imagePath: imagePath,
            image_path: imagePath,
            imageName: image.image_name,
            image_name: image.image_name,
            originalName: image.original_name,
            original_name: image.original_name
          };
        }),
        comments: comments.map(comment => ({
          commentId: comment.id.toString(),
          comment_id: comment.id.toString(),
          commentText: comment.comment_text,
          comment_text: comment.comment_text,
          teacherName: comment.teacher_name,
          teacher_name: comment.teacher_name,
          createdAt: comment.created_at,
          created_at: comment.created_at
        }))
      };

      console.log('=== 构造的checkinData ===');
      console.log('checkinData.images:', checkinData.images);
      list.push(checkinData);
    }

    const responseData = {
      code: 200,
      message: '获取成功',
      data: {
        list,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    };

    console.log('=== 准备返回的完整数据 ===');
    console.log('list.length:', list.length);
    if (list.length > 0) {
      console.log('第一个打卡记录:', JSON.stringify(list[0], null, 2));
    }

    res.status(200).json(responseData);
  } catch (error) {
    console.error('获取打卡历史失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 发送消息
const sendMessage = async (req, res) => {
  try {
    const { userId, role: senderType } = req.user;
    const { receiverId, receiverType, content } = req.body;

    // 验证参数
    if (!receiverId || !receiverType || !content) {
      return res.status(400).json({
        code: 400,
        message: '发送失败',
        error: '缺少必要参数'
      });
    }

    // 检查接收者是否存在
    const [users] = await pool.promise().query(
      'SELECT id FROM users WHERE id = ? AND role = ?',
      [receiverId, receiverType]
    );

    if (users.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '发送失败',
        error: '接收者不存在'
      });
    }

    // 发送消息
    const [result] = await pool.promise().query(
      'INSERT INTO messages (sender_id, sender_type, receiver_id, receiver_type, content) VALUES (?, ?, ?, ?, ?)',
      [userId, senderType, receiverId, receiverType, content]
    );

    res.status(200).json({
      code: 200,
      message: '发送成功',
      data: {
        messageId: result.insertId.toString(),
        content,
        receiverId,
        receiverType,
        sendTime: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('发送消息失败:', error);
    res.status(500).json({
      code: 500,
      message: '发送失败',
      error: error.message
    });
  }
};

// 获取消息列表
const getMessages = async (req, res) => {
  try {
    const { userId } = req.user;
    const { type = 'receive', page = 1, pageSize = 10 } = req.query;

    // 计算偏移量
    const offset = (page - 1) * pageSize;

    let query, params;

    if (type === 'send') {
      // 发送的消息
      query = 'SELECT id, receiver_id as otherId, receiver_type as otherType, content, send_time, status FROM messages WHERE sender_id = ? ORDER BY send_time DESC LIMIT ? OFFSET ?';
      params = [userId, parseInt(pageSize), offset];
    } else {
      // 接收的消息
      query = 'SELECT id, sender_id as otherId, sender_type as otherType, content, send_time, status FROM messages WHERE receiver_id = ? ORDER BY send_time DESC LIMIT ? OFFSET ?';
      params = [userId, parseInt(pageSize), offset];
    }

    // 获取消息列表
    const [messages] = await pool.promise().query(query, params);

    // 获取总记录数
    let totalQuery, totalParams;
    if (type === 'send') {
      totalQuery = 'SELECT COUNT(*) as total FROM messages WHERE sender_id = ?';
      totalParams = [userId];
    } else {
      totalQuery = 'SELECT COUNT(*) as total FROM messages WHERE receiver_id = ?';
      totalParams = [userId];
    }

    const [totalResult] = await pool.promise().query(totalQuery, totalParams);
    const total = totalResult[0].total;

    // 格式化数据
    const list = messages.map(message => ({
      messageId: message.id.toString(),
      content: message.content,
      otherId: message.otherId.toString(),
      otherType: message.otherType,
      sendTime: message.send_time,
      status: message.status
    }));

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
    console.error('获取消息列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取失败',
      error: error.message
    });
  }
};

// 测试函数
const testCheckin = async (req, res) => {
  try {
    console.log('测试打卡函数被调用');
    res.status(200).json({
      code: 200,
      message: '测试成功',
      data: {
        message: '测试打卡函数被调用，服务器加载了最新代码'
      }
    });
  } catch (error) {
    console.error('测试失败:', error);
    res.status(500).json({
      code: 500,
      message: '测试失败',
      error: error.message
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  submitInternship,
  uploadDocument,
  getDocuments,
  checkin,
  getCheckinHistory,
  sendMessage,
  getMessages,
  testCheckin
};