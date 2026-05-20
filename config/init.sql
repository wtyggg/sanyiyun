
-- 创建数据�?CREATE DATABASE IF NOT EXISTS sanyiyun CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE sanyiyun;

-- 用户�?CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    phone VARCHAR(11) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(50) NOT NULL,
    role ENUM('student', 'teacher', 'admin', 'company') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 学生�?CREATE TABLE IF NOT EXISTS students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    student_id VARCHAR(20) NOT NULL UNIQUE,
    major VARCHAR(100) NOT NULL,
    class VARCHAR(100) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 教师�?CREATE TABLE IF NOT EXISTS teachers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    teacher_id VARCHAR(20) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 管理员表
CREATE TABLE IF NOT EXISTS admins (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    admin_id VARCHAR(20) NOT NULL UNIQUE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 实习信息�?CREATE TABLE IF NOT EXISTS internships (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    company_name VARCHAR(200) NOT NULL,
    position VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    address VARCHAR(200) NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 实习资料表（完整版本�?CREATE TABLE IF NOT EXISTS internship_documents (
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
);

-- 打卡记录�?CREATE TABLE IF NOT EXISTS checkins (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    checkin_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    latitude DECIMAL(10, 6) NOT NULL,
    longitude DECIMAL(10, 6) NOT NULL,
    address VARCHAR(200) NOT NULL,
    content TEXT,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 打卡图片�?CREATE TABLE IF NOT EXISTS checkin_images (
    id INT PRIMARY KEY AUTO_INCREMENT,
    checkin_id INT NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    image_name VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (checkin_id) REFERENCES checkins(id) ON DELETE CASCADE
);

-- 打卡评论�?CREATE TABLE IF NOT EXISTS checkin_comments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    checkin_id INT NOT NULL,
    teacher_id INT NOT NULL,
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (checkin_id) REFERENCES checkins(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);

-- 为checkin_comments表创建索引以提高查询效率
CREATE INDEX IF NOT EXISTS idx_checkin_id ON checkin_comments(checkin_id);
CREATE INDEX IF NOT EXISTS idx_teacher_id ON checkin_comments(teacher_id);

-- 消息�?CREATE TABLE IF NOT EXISTS messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sender_id INT NOT NULL,
    sender_type ENUM('student', 'teacher', 'admin', 'company') NOT NULL,
    receiver_id INT NOT NULL,
    receiver_type ENUM('student', 'teacher', 'admin', 'company') NOT NULL,
    content TEXT NOT NULL,
    send_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('sent', 'read') DEFAULT 'sent',
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 通知�?CREATE TABLE IF NOT EXISTS notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    type ENUM('class', 'school', 'all', 'student', 'teacher') NOT NULL,
    publish_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    publisher_id INT NOT NULL,
    FOREIGN KEY (publisher_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 用户通知关联�?CREATE TABLE IF NOT EXISTS user_notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    notification_id INT NOT NULL,
    status ENUM('unread', 'read') DEFAULT 'unread',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
);

-- 审核�?CREATE TABLE IF NOT EXISTS approvals (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    teacher_id INT NOT NULL,
    type ENUM('agreement', 'log') NOT NULL,
    status ENUM('approved', 'rejected') NOT NULL,
    remark TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);

-- 评分�?CREATE TABLE IF NOT EXISTS scores (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    teacher_id INT NOT NULL,
    score INT NOT NULL CHECK (score BETWEEN 0 AND 100),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);

-- 学生教师关联表（用于分配学生�?CREATE TABLE IF NOT EXISTS student_teacher (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    teacher_id INT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);

-- ��Ƹ��λ��
CREATE TABLE IF NOT EXISTS job_postings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_name VARCHAR(200) NOT NULL,
    position VARCHAR(100) NOT NULL,
    salary_range VARCHAR(100),
    location VARCHAR(200),
    requirements TEXT,
    description TEXT,
    contact_info VARCHAR(200),
    status ENUM('active', 'closed') DEFAULT 'active',
    publisher_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (publisher_id) REFERENCES users(id)
);

-- ��λͶ�ݱ�
CREATE TABLE IF NOT EXISTS job_applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    job_id INT NOT NULL,
    student_id INT NOT NULL,
    status ENUM('pending', 'contacted', 'hired', 'rejected') DEFAULT 'pending',
    remark TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES job_postings(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
-- ============ 插入默认数据 ============

-- 管理员账�?(密码: 123456)
INSERT INTO users (phone, password, name, role) VALUES ('13800138000', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '管理�?, 'admin')
ON DUPLICATE KEY UPDATE name=name;
INSERT INTO admins (user_id, admin_id) SELECT 1, 'A001' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM admins WHERE user_id=1);

-- 教师账号 (密码: 123456)
INSERT INTO users (phone, password, name, role) VALUES ('13900139000', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '李老师', 'teacher')
ON DUPLICATE KEY UPDATE name=name;
INSERT INTO teachers (user_id, teacher_id, department) SELECT 2, 'T001', '计算机系' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM teachers WHERE user_id=2);

-- 学生账号 (密码: 123456)
INSERT INTO users (phone, password, name, role) VALUES ('13700137000', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '张三', 'student')
ON DUPLICATE KEY UPDATE name=name;
INSERT INTO students (user_id, student_id, major, class) SELECT 3, '2020010101', '计算机科学与技�?, '2020级计算机1�? FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM students WHERE user_id=3);

-- 分配学生给教�?INSERT INTO student_teacher (student_id, teacher_id) 
SELECT s.id, t.id FROM students s, teachers t 
WHERE s.user_id=3 AND t.user_id=2
AND NOT EXISTS (SELECT 1 FROM student_teacher WHERE student_id=s.id AND teacher_id=t.id);

-- 插入默认通知
INSERT INTO notifications (title, content, type, publisher_id) 
SELECT '关于2023届毕业生实习安排的通知', '各位同学�?023届毕业生实习安排已发布，请查看相关通知�?, 'school', 1 
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE title='关于2023届毕业生实习安排的通知');

INSERT INTO notifications (title, content, type, publisher_id) 
SELECT '三一集团2023年实习生招聘启事', '三一集团面向我校招聘实习生，有意向的同学请及时报名�?, 'school', 1 
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE title='三一集团2023年实习生招聘启事');

INSERT INTO notifications (title, content, type, publisher_id) 
SELECT '平台功能更新说明', '平台已更新，新增了打卡功能和消息通知功能�?, 'all', 1 
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE title='平台功能更新说明');

-- 关联用户通知
INSERT INTO user_notifications (user_id, notification_id)
SELECT 3, id FROM notifications WHERE title='关于2023届毕业生实习安排的通知'
AND NOT EXISTS (SELECT 1 FROM user_notifications WHERE user_id=3 AND notification_id=(SELECT id FROM notifications WHERE title='关于2023届毕业生实习安排的通知' LIMIT 1));

INSERT INTO user_notifications (user_id, notification_id)
SELECT 3, id FROM notifications WHERE title='三一集团2023年实习生招聘启事'
AND NOT EXISTS (SELECT 1 FROM user_notifications WHERE user_id=3 AND notification_id=(SELECT id FROM notifications WHERE title='三一集团2023年实习生招聘启事' LIMIT 1));

INSERT INTO user_notifications (user_id, notification_id)
SELECT 3, id FROM notifications WHERE title='平台功能更新说明'
AND NOT EXISTS (SELECT 1 FROM user_notifications WHERE user_id=3 AND notification_id=(SELECT id FROM notifications WHERE title='平台功能更新说明' LIMIT 1));
