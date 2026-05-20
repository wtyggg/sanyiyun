const pool = require('../config/db');

// 获取企业信息
const getProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const [rows] = await pool.promise().query(
      `SELECT c.*, cu.position FROM companies c
       JOIN company_users cu ON c.id = cu.company_id
       WHERE cu.user_id = ?`,
      [userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '企业信息不存在', error: '未找到企业信息' });
    }
    res.status(200).json({ code: 200, message: '获取成功', data: rows[0] });
  } catch (error) {
    console.error('获取企业信息失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 更新企业信息
const updateProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const { name, industry, scale, address, description, contactPerson, contactPhone } = req.body;
    const [cu] = await pool.promise().query('SELECT company_id FROM company_users WHERE user_id = ?', [userId]);
    if (cu.length === 0) return res.status(404).json({ code: 404, message: '企业不存在' });
    const companyId = cu[0].company_id;
    await pool.promise().query(
      'UPDATE companies SET name=?, industry=?, scale=?, address=?, description=?, contact_person=?, contact_phone=? WHERE id=?',
      [name, industry, scale, address, description, contactPerson, contactPhone, companyId]
    );
    await pool.promise().query('UPDATE company_users SET position=? WHERE user_id=?', [req.body.position || '', userId]);
    res.status(200).json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('更新企业信息失败:', error);
    res.status(500).json({ code: 500, message: '更新失败', error: error.message });
  }
};

// 获取实习学生列表（通过 internship 表关联企业名称）
const getStudents = async (req, res) => {
  try {
    const { userId } = req.user;
    const { page = 1, pageSize = 20 } = req.query;
    const [cu] = await pool.promise().query('SELECT company_id FROM company_users WHERE user_id = ?', [userId]);
    if (cu.length === 0) return res.status(404).json({ code: 404, message: '企业不存在' });
    const [company] = await pool.promise().query('SELECT name FROM companies WHERE id = ?', [cu[0].company_id]);
    if (company.length === 0) return res.status(404).json({ code: 404, message: '企业不存在' });
    const companyName = company[0].name;
    const offset = (page - 1) * pageSize;
    const [list] = await pool.promise().query(
      `SELECT s.id, u.name, s.student_id, s.major, s.class, u.phone, i.position, i.start_date, i.end_date
       FROM students s JOIN users u ON s.user_id = u.id
       JOIN internships i ON i.student_id = s.id
       WHERE i.company_name = ?
       ORDER BY i.start_date DESC LIMIT ? OFFSET ?`,
      [companyName, parseInt(pageSize), offset]
    );
    const [[{ total }]] = await pool.promise().query(
      `SELECT COUNT(*) as total FROM students s JOIN internships i ON i.student_id = s.id WHERE i.company_name = ?`,
      [companyName]
    );
    res.status(200).json({ code: 200, message: '获取成功', data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('获取学生列表失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 企业评价学生
const evaluateStudent = async (req, res) => {
  try {
    const { userId } = req.user;
    const { studentId, score, content } = req.body;
    if (!studentId || score === undefined) return res.status(400).json({ code: 400, message: '缺少必要参数' });
    const [cu] = await pool.promise().query('SELECT company_id FROM company_users WHERE user_id = ?', [userId]);
    if (cu.length === 0) return res.status(403).json({ code: 403, message: '无权限' });
    const companyId = cu[0].company_id;
    await pool.promise().query(
      'INSERT INTO company_evaluations (company_id, student_id, score, content, evaluator_id) VALUES (?,?,?,?,?)',
      [companyId, studentId, score, content || '', userId]
    );
    res.status(200).json({ code: 200, message: '评价成功' });
  } catch (error) {
    console.error('评价失败:', error);
    res.status(500).json({ code: 500, message: '评价失败', error: error.message });
  }
};

// 获取企业评价列表
const getEvaluations = async (req, res) => {
  try {
    const { userId } = req.user;
    const [cu] = await pool.promise().query('SELECT company_id FROM company_users WHERE user_id = ?', [userId]);
    if (cu.length === 0) return res.status(403).json({ code: 403, message: '无权限' });
    const [list] = await pool.promise().query(
      `SELECT e.*, u.name as student_name, s.student_id FROM company_evaluations e
       JOIN students s ON e.student_id = s.id JOIN users u ON s.user_id = u.id
       WHERE e.company_id = ? ORDER BY e.created_at DESC`,
      [cu[0].company_id]
    );
    res.status(200).json({ code: 200, message: '获取成功', data: list });
  } catch (error) {
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 发布招聘信息
const postJob = async (req, res) => {
  try {
    const { userId } = req.user;
    const { title, position, salaryRange, location, requirements, description, contactInfo } = req.body;
    if (!title || !position) return res.status(400).json({ code: 400, message: '缺少必要参数（标题和岗位）' });
    const [cu] = await pool.promise().query('SELECT company_id FROM company_users WHERE user_id = ?', [userId]);
    if (cu.length === 0) return res.status(403).json({ code: 403, message: '无权限' });
    const [result] = await pool.promise().query(
      'INSERT INTO job_postings (company_id, title, position, salary_range, location, requirements, description, contact_info) VALUES (?,?,?,?,?,?,?,?)',
      [cu[0].company_id, title, position, salaryRange, location, requirements, description, contactInfo]
    );
    res.status(200).json({ code: 200, message: '发布成功', data: { jobId: result.insertId } });
  } catch (error) {
    res.status(500).json({ code: 500, message: '发布失败', error: error.message });
  }
};

// 获取企业招聘列表
const getJobs = async (req, res) => {
  try {
    const { userId } = req.user;
    const [cu] = await pool.promise().query('SELECT company_id FROM company_users WHERE user_id = ?', [userId]);
    if (cu.length === 0) return res.status(403).json({ code: 403, message: '无权限' });
    const [list] = await pool.promise().query(
      'SELECT * FROM job_postings WHERE company_id = ? ORDER BY created_at DESC',
      [cu[0].company_id]
    );
    res.status(200).json({ code: 200, message: '获取成功', data: list });
  } catch (error) {
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 更新招聘状态
const updateJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status } = req.body;
    await pool.promise().query('UPDATE job_postings SET status=? WHERE id=?', [status, jobId]);
    res.status(200).json({ code: 200, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: '更新失败', error: error.message });
  }
};

// 获取投递列表
const getApplications = async (req, res) => {
  try {
    const { userId } = req.user;
    const { jobId } = req.params;
    const [list] = await pool.promise().query(
      `SELECT ja.*, u.name as student_name, s.student_id, s.major, s.class
       FROM job_applications ja JOIN students s ON ja.student_id = s.id
       JOIN users u ON s.user_id = u.id WHERE ja.job_id = ? ORDER BY ja.applied_at DESC`,
      [jobId]
    );
    res.status(200).json({ code: 200, message: '获取成功', data: list });
  } catch (error) {
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 更新投递状态
const updateApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, remark } = req.body;
    await pool.promise().query('UPDATE job_applications SET status=?, remark=? WHERE id=?', [status, remark || '', applicationId]);
    res.status(200).json({ code: 200, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: '更新失败', error: error.message });
  }
};


// 企业发布通知
const publishNotification = async (req, res) => {
  try {
    const { userId } = req.user;
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({ code: 400, message: "缺少必要参数", error: "标题和内容为必填" });
    }

    // 获取企业信息
    const [cu] = await pool.promise().query("SELECT c.name as companyName FROM company_users cu JOIN companies c ON cu.company_id = c.id WHERE cu.user_id = ?", [userId]);
    if (cu.length === 0) return res.status(403).json({ code: 403, message: "未关联企业" });

    const connection = await pool.promise().getConnection();
    try {
      await connection.beginTransaction();

      // 发布通知（类型为企业通知）
      const [result] = await connection.query(
        "INSERT INTO notifications (title, content, type, publisher_id) VALUES (?, ?, ?, ?)",
        [title, content, "company", userId]
      );
      const notificationId = result.insertId;

      // 发送给所有学生
      const [students] = await connection.query("SELECT user_id FROM students");
      for (const student of students) {
        await connection.query(
          "INSERT INTO user_notifications (user_id, notification_id) VALUES (?, ?)",
          [student.user_id, notificationId]
        );
      }

      await connection.commit();

      res.status(200).json({
        code: 200,
        message: "发布成功",
        data: { notificationId: notificationId.toString(), title, content, type: "company" }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("企业发布通知失败:", error);
    res.status(500).json({ code: 500, message: "发布失败", error: error.message });
  }
};

module.exports = { getProfile, updateProfile, getStudents, evaluateStudent, getEvaluations, postJob, getJobs, updateJob, getApplications, updateApplication, publishNotification };
