const pool = require('./db');

async function extendDocumentsTable() {
  try {
    console.log('开始扩展 internship_documents 表...');

    // 检查表是否存在
    const [checkResult] = await pool.promise().query(`
      SHOW TABLES LIKE 'internship_documents'
    `);

    if (checkResult.length === 0) {
      console.log('internship_documents 表不存在，先创建表...');
      await pool.promise().query(`
        CREATE TABLE internship_documents (
          id INT PRIMARY KEY AUTO_INCREMENT,
          student_id INT NOT NULL,
          type ENUM('agreement', 'appraisal', 'summary') NOT NULL,
          file_name VARCHAR(255) NOT NULL,
          file_path VARCHAR(255) NOT NULL,
          status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
          score INT NULL CHECK (score BETWEEN 0 AND 100),
          comment TEXT NULL,
          teacher_id INT NULL,
          appraised_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
          FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
        )
      `);
      console.log('internship_documents 表创建成功！');
    } else {
      console.log('internship_documents 表已存在，检查并添加新字段...');

      // 检查 score 字段是否存在
      const [scoreCheck] = await pool.promise().query(`
        SHOW COLUMNS FROM internship_documents LIKE 'score'
      `);
      if (scoreCheck.length === 0) {
        await pool.promise().query(`
          ALTER TABLE internship_documents ADD COLUMN score INT NULL CHECK (score BETWEEN 0 AND 100)
        `);
        console.log('score 字段添加成功！');
      }

      // 检查 comment 字段是否存在
      const [commentCheck] = await pool.promise().query(`
        SHOW COLUMNS FROM internship_documents LIKE 'comment'
      `);
      if (commentCheck.length === 0) {
        await pool.promise().query(`
          ALTER TABLE internship_documents ADD COLUMN comment TEXT NULL
        `);
        console.log('comment 字段添加成功！');
      }

      // 检查 teacher_id 字段是否存在
      const [teacherIdCheck] = await pool.promise().query(`
        SHOW COLUMNS FROM internship_documents LIKE 'teacher_id'
      `);
      if (teacherIdCheck.length === 0) {
        await pool.promise().query(`
          ALTER TABLE internship_documents ADD COLUMN teacher_id INT NULL,
          ADD FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
        `);
        console.log('teacher_id 字段添加成功！');
      }

      // 检查 appraised_at 字段是否存在
      const [appraisedAtCheck] = await pool.promise().query(`
        SHOW COLUMNS FROM internship_documents LIKE 'appraised_at'
      `);
      if (appraisedAtCheck.length === 0) {
        await pool.promise().query(`
          ALTER TABLE internship_documents ADD COLUMN appraised_at TIMESTAMP NULL
        `);
        console.log('appraised_at 字段添加成功！');
      }
    }

    console.log('internship_documents 表扩展完成！');
    process.exit(0);
  } catch (error) {
    console.error('扩展表结构失败:', error);
    process.exit(1);
  }
}

extendDocumentsTable();
