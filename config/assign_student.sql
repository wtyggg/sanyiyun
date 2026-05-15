-- 分配学生给教师
-- 学生13700137000(张三) 分配给 教师13900139000(李老师)

USE sanyiyun;

-- 插入学生-教师关联关系
INSERT INTO student_teacher (student_id, teacher_id) 
SELECT 
    s.id AS student_id,
    t.id AS teacher_id
FROM students s
JOIN users su ON s.user_id = su.id
JOIN teachers t ON 1=1
JOIN users tu ON t.user_id = tu.id
WHERE su.phone = '13700137000'
AND tu.phone = '13900139000'
AND NOT EXISTS (
    SELECT 1 FROM student_teacher 
    WHERE student_id = s.id AND teacher_id = t.id
);

-- 查询验证
SELECT 
    st.id,
    st.student_id,
    st.teacher_id,
    su.name AS student_name,
    su.phone AS student_phone,
    tu.name AS teacher_name,
    tu.phone AS teacher_phone
FROM student_teacher st
JOIN students s ON st.student_id = s.id
JOIN users su ON s.user_id = su.id
JOIN teachers t ON st.teacher_id = t.id
JOIN users tu ON t.user_id = tu.id;
