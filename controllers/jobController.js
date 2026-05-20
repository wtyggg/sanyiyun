const pool = require('../config/db');

// ==================== 管理员端 ====================

// 发布招聘信息
const createJob = async (req, res) => {
  try {
    const { userId } = req.user;
    const { company_name, position, salary_range, location, requirements, description, contact_info } = req.body;

    if (!company_name || !position) {
      return res.status(400).json({ code: 400, message: '企业名称和岗位名称不能为空' });
    }

    const [result] = await pool.promise().query(
      `INSERT INTO job_postings (company_name, position, salary_range, location, requirements, description, contact_info, publisher_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [company_name, position, salary_range || null, location || null, requirements || null, description || null, contact_info || null, userId]
    );

    res.status(201).json({ code: 201, message: '发布成功', data: { id: result.insertId } });
  } catch (error) {
    console.error('发布招聘信息失败:', error);
    res.status(500).json({ code: 500, message: '发布失败', error: error.message });
  }
};

// 编辑招聘信息
const updateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { company_name, position, salary_range, location, requirements, description, contact_info, status } = req.body;

    const [existing] = await pool.promise().query('SELECT * FROM job_postings WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ code: 404, message: '招聘信息不存在' });
    }

    await pool.promise().query(
      `UPDATE job_postings SET company_name=?, position=?, salary_range=?, location=?, requirements=?, description=?, contact_info=?, status=?
       WHERE id=?`,
      [company_name || existing[0].company_name,
       position || existing[0].position,
       salary_range !== undefined ? salary_range : existing[0].salary_range,
       location !== undefined ? location : existing[0].location,
       requirements !== undefined ? requirements : existing[0].requirements,
       description !== undefined ? description : existing[0].description,
       contact_info !== undefined ? contact_info : existing[0].contact_info,
       status || existing[0].status,
       id]
    );

    res.status(200).json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('更新招聘信息失败:', error);
    res.status(500).json({ code: 500, message: '更新失败', error: error.message });
  }
};

// 下架/上架招聘信息（切换状态）
const toggleJobStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const [existing] = await pool.promise().query('SELECT * FROM job_postings WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ code: 404, message: '招聘信息不存在' });
    }

    const newStatus = existing[0].status === 'active' ? 'closed' : 'active';
    await pool.promise().query('UPDATE job_postings SET status=? WHERE id=?', [newStatus, id]);

    res.status(200).json({ code: 200, message: newStatus === 'active' ? '已上架' : '已下架', data: { status: newStatus } });
  } catch (error) {
    console.error('切换状态失败:', error);
    res.status(500).json({ code: 500, message: '操作失败', error: error.message });
  }
};

// 获取所有招聘信息（管理员）
const getAdminJobs = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', status = '' } = req.query;
    const offset = (page - 1) * pageSize;

    let where = 'WHERE 1=1';
    const params = [];

    if (keyword) {
      where += ' AND (company_name LIKE ? OR position LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (status) {
      where += ' AND status = ?';
      params.push(status);
    }

    const [countResult] = await pool.promise().query(`SELECT COUNT(*) as total FROM job_postings ${where}`, params);
    const total = countResult[0].total;

    const [list] = await pool.promise().query(
      `SELECT * FROM job_postings ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), offset]
    );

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
    console.error('获取招聘列表失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 获取某个岗位的投递列表（管理员）
const getJobApplications = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;

    const [countResult] = await pool.promise().query(
      'SELECT COUNT(*) as total FROM job_applications WHERE job_id = ?', [jobId]
    );
    const total = countResult[0].total;

    const [list] = await pool.promise().query(
      `SELECT ja.*, u.name as student_name, s.student_id, s.major, s.class,
              i.company_name as internship_company, i.position as internship_position
       FROM job_applications ja
       JOIN students s ON ja.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN internships i ON i.student_id = s.id
       WHERE ja.job_id = ?
       ORDER BY ja.applied_at DESC LIMIT ? OFFSET ?`,
      [jobId, parseInt(pageSize), offset]
    );

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('获取投递列表失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 更新投递状态
const updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, remark } = req.body;

    if (!['pending', 'contacted', 'hired', 'rejected'].includes(status)) {
      return res.status(400).json({ code: 400, message: '无效的状态值' });
    }

    const [existing] = await pool.promise().query('SELECT * FROM job_applications WHERE id = ?', [applicationId]);
    if (existing.length === 0) {
      return res.status(404).json({ code: 404, message: '投递记录不存在' });
    }

    await pool.promise().query(
      'UPDATE job_applications SET status=?, remark=? WHERE id=?',
      [status, remark || existing[0].remark, applicationId]
    );

    res.status(200).json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('更新投递状态失败:', error);
    res.status(500).json({ code: 500, message: '更新失败', error: error.message });
  }
};


// ==================== 学生端 ====================

// 学生浏览招聘列表（仅 active）
const getStudentJobs = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', location = '' } = req.query;
    const offset = (page - 1) * pageSize;

    let where = "WHERE status = 'active'";
    const params = [];

    if (keyword) {
      where += ' AND (company_name LIKE ? OR position LIKE ? OR requirements LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (location) {
      where += ' AND location LIKE ?';
      params.push(`%${location}%`);
    }

    const [countResult] = await pool.promise().query(`SELECT COUNT(*) as total FROM job_postings ${where}`, params);
    const total = countResult[0].total;

    const [list] = await pool.promise().query(
      `SELECT id, company_name, position, salary_range, location, requirements, description, contact_info, created_at
       FROM job_postings ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), offset]
    );

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('获取招聘列表失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 获取招聘详情
const getJobDetail = async (req, res) => {
  try {
    const { jobId } = req.params;
    const [rows] = await pool.promise().query('SELECT * FROM job_postings WHERE id = ? AND status = ?', [jobId, 'active']);

    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '招聘信息不存在或已下架' });
    }

    res.status(200).json({ code: 200, message: '获取成功', data: rows[0] });
  } catch (error) {
    console.error('获取招聘详情失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

// 学生投递岗位
const applyJob = async (req, res) => {
  try {
    const { userId } = req.user;
    const { jobId } = req.params;

    // 获取学生ID
    const [students] = await pool.promise().query('SELECT id FROM students WHERE user_id = ?', [userId]);
    if (students.length === 0) {
      return res.status(404).json({ code: 404, message: '学生信息不存在' });
    }
    const studentId = students[0].id;

    // 检查岗位是否存在且活跃
    const [jobs] = await pool.promise().query('SELECT * FROM job_postings WHERE id = ? AND status = ?', [jobId, 'active']);
    if (jobs.length === 0) {
      return res.status(404).json({ code: 404, message: '招聘信息不存在或已下架' });
    }

    // 检查是否已投递
    const [existing] = await pool.promise().query(
      'SELECT * FROM job_applications WHERE job_id = ? AND student_id = ?',
      [jobId, studentId]
    );
    if (existing.length > 0) {
      return res.status(400).json({ code: 400, message: '您已经投递过该岗位' });
    }

    await pool.promise().query(
      'INSERT INTO job_applications (job_id, student_id) VALUES (?, ?)',
      [jobId, studentId]
    );

    res.status(201).json({ code: 201, message: '投递成功' });
  } catch (error) {
    console.error('投递失败:', error);
    res.status(500).json({ code: 500, message: '投递失败', error: error.message });
  }
};

// 获取我的投递记录
const getMyApplications = async (req, res) => {
  try {
    const { userId } = req.user;

    const [students] = await pool.promise().query('SELECT id FROM students WHERE user_id = ?', [userId]);
    if (students.length === 0) {
      return res.status(404).json({ code: 404, message: '学生信息不存在' });
    }
    const studentId = students[0].id;

    const [list] = await pool.promise().query(
      `SELECT ja.*, jp.company_name, jp.position, jp.salary_range, jp.location
       FROM job_applications ja
       JOIN job_postings jp ON ja.job_id = jp.id
       WHERE ja.student_id = ?
       ORDER BY ja.applied_at DESC`,
      [studentId]
    );

    res.status(200).json({ code: 200, message: '获取成功', data: list });
  } catch (error) {
    console.error('获取投递记录失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};


// ==================== 教师端 ====================

// 教师查看学生投递情况
const getTeacherApplications = async (req, res) => {
  try {
    const { userId } = req.user;

    // 获取教师ID
    const [teachers] = await pool.promise().query('SELECT id FROM teachers WHERE user_id = ?', [userId]);
    if (teachers.length === 0) {
      return res.status(404).json({ code: 404, message: '教师信息不存在' });
    }
    const teacherId = teachers[0].id;

    const { page = 1, pageSize = 20, status = '' } = req.query;
    const offset = (page - 1) * pageSize;

    let where = `WHERE s.id IN (SELECT student_id FROM student_teacher WHERE teacher_id = ?)`;
    const params = [teacherId];

    if (status) {
      where += ' AND ja.status = ?';
      params.push(status);
    }

    const [countResult] = await pool.promise().query(
      `SELECT COUNT(*) as total FROM job_applications ja
       JOIN students s ON ja.student_id = s.id ${where}`, params
    );
    const total = countResult[0].total;

    const [list] = await pool.promise().query(
      `SELECT ja.*, u.name as student_name, s.student_id, s.major, s.class,
              jp.company_name, jp.position, jp.salary_range, jp.location
       FROM job_applications ja
       JOIN students s ON ja.student_id = s.id
       JOIN users u ON s.user_id = u.id
       JOIN job_postings jp ON ja.job_id = jp.id
       ${where}
       ORDER BY ja.applied_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), offset]
    );

    res.status(200).json({
      code: 200,
      message: '获取成功',
      data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('获取投递情况失败:', error);
    res.status(500).json({ code: 500, message: '获取失败', error: error.message });
  }
};

module.exports = {
  // 管理员
  createJob,
  updateJob,
  toggleJobStatus,
  getAdminJobs,
  getJobApplications,
  updateApplicationStatus,
  // 学生
  getStudentJobs,
  getJobDetail,
  applyJob,
  getMyApplications,
  // 教师
  getTeacherApplications
};
