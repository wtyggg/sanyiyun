const pool = require('./config/db');

async function addAvatarField() {
    console.log('开始更新数据库，添加avatar字段...');

    try {
        const connection = await pool.promise().getConnection();

        // 首先检查avatar字段是否已存在
        const [columns] = await connection.query(`
            SHOW COLUMNS FROM users LIKE 'avatar'
        `);

        if (columns.length > 0) {
            console.log('✓ avatar字段已存在');
        } else {
            console.log('正在添加avatar字段...');
            await connection.query(`
                ALTER TABLE users
                ADD COLUMN avatar VARCHAR(255) NULL
                AFTER name
            `);
            console.log('✓ avatar字段添加成功');
        }

        // 输出表结构信息
        const [tableInfo] = await connection.query(`
            DESCRIBE users
        `);
        console.log('\nusers表当前字段:');
        tableInfo.forEach(col => {
            console.log(`  - ${col.Field}: ${col.Type}`);
        });

        // 测试查询一下
        const [users] = await connection.query(`
            SELECT id, name, role, avatar FROM users LIMIT 3
        `);
        console.log('\n用户数据示例:');
        users.forEach(user => {
            console.log(`  ${user.name} (${user.role}): avatar=${user.avatar}`);
        });

        connection.release();
        console.log('\n✅ 数据库更新完成！');

    } catch (error) {
        console.error('更新数据库失败:', error);
    }

    process.exit(0);
}

addAvatarField();
