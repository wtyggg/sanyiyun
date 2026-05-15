
-- 企业端数据库扩展
-- 修改 users 表 role 字段以支持 company 角色
ALTER TABLE users MODIFY COLUMN role ENUM('student', 'teacher', 'admin', 'company') NOT NULL;

-- 修改 messages 表以支持 company 角色
ALTER TABLE messages MODIFY COLUMN sender_type ENUM('student', 'teacher', 'admin', 'company') NOT NULL;
ALTER TABLE messages MODIFY COLUMN receiver_type ENUM('student', 'teacher', 'admin', 'company') NOT NULL;

-- 企业信息表
CREATE TABLE IF NOT EXISTS companies (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    industry VARCHAR(100),
    scale VARCHAR(50),
    address VARCHAR(200),
    description TEXT,
    contact_person VARCHAR(50),
    contact_phone VARCHAR(20),
    business_license VARCHAR(255),
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    reviewer_id INT NULL,
    review_remark TEXT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 企业用户表
CREATE TABLE IF NOT EXISTS company_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    company_id INT NOT NULL,
    position VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- 招聘信息表
CREATE TABLE IF NOT EXISTS job_postings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    position VARCHAR(100) NOT NULL,
    salary_range VARCHAR(100),
    location VARCHAR(200),
    requirements TEXT,
    description TEXT,
    contact_info VARCHAR(200),
    status ENUM('active', 'closed') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- 投递记录表
CREATE TABLE IF NOT EXISTS job_applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    job_id INT NOT NULL,
    student_id INT NOT NULL,
    status ENUM('pending', 'viewed', 'contacted', 'hired', 'rejected') DEFAULT 'pending',
    remark TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES job_postings(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 企业实习评价表
CREATE TABLE IF NOT EXISTS company_evaluations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    student_id INT NOT NULL,
    score INT NOT NULL CHECK (score BETWEEN 0 AND 100),
    content TEXT,
    evaluator_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE CASCADE
);
