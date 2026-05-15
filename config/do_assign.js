const pool = require('./db');

async function assignStudent() {
    try {
        console.log('开始分配学生给教师...');

        // 查询学生ID (13700137000)
        const [students] = await pool.promise().query(`
            SELECT s.*, u.name, u.phone 
            FROM students s
            JOIN users u ON s.user_id = u.id
            WHERE u.phone = '13700137000'
        `);

        if (students.length === 0) {
            console.log('未找到学生13700137000');
            return;
        }

        const student = students[0];
        console.log('找到学生:', student.name, student.student_id);

        // 查询教师ID (13900139000)
        const [teachers] = await pool.promise().query(`
            SELECT t.*, u.name, u.phone 
            FROM teachers t
            JOIN users u ON t.user_id = u.id
            WHERE u.phone = '13900139000'
        `);

        if (teachers.length === 0) {
            console.log('未找到教师13900139000');
            return;
        }

        const teacher = teachers[0];
        console.log('找到教师:', teacher.name, teacher.teacher_id);

        // 检查是否已经分配
        const [existing] = await pool.promise().query(
            'SELECT * FROM student_teacher WHERE student_id = ? AND teacher_id = ?',
            [student.id, teacher.id]
        );

        if (existing.length > 0) {
            console.log('学生已经分配给该教师了！');
        } else {
            // 插入分配关系
            await pool.promise().query(
                'INSERT INTO student_teacher (student_id, teacher_id) VALUES (?, ?)',
                [student.id, teacher.id]
            );
            console.log('✅ 分配成功！');
        }

        // 查询验证
        const [result] = await pool.promise().query(`
            SELECT 
                st.id,
                su.name AS student_name,
                su.phone AS student_phone,
                tu.name AS teacher_name,
                tu.phone AS teacher_phone
            FROM student_teacher st
            JOIN students s ON st.student_id = s.id
            JOIN users su ON s.user_id = su.id
            JOIN teachers t ON st.teacher_id = t.id
            JOIN users tu ON t.user_id = tu.id
            WHERE st.student_id = ? AND st.teacher_id = ?
        `, [student.id, teacher.id]);

        console.log('\n📋 当前分配关系:');
        console.log(result[0]);

        process.exit(0);
    } catch (error) {
        console.error('❌ 分配失败:', error);
        process.exit(1);
    }
}

assignStudent();
