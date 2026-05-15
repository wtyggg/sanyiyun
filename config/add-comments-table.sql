-- 打卡评论表
CREATE TABLE IF NOT EXISTS checkin_comments (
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
CREATE INDEX idx_checkin_id ON checkin_comments(checkin_id);
CREATE INDEX idx_teacher_id ON checkin_comments(teacher_id);
