-- ============================================
-- 企业招聘信息管理
-- ============================================

-- 招聘岗位表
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

-- 岗位投递表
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
