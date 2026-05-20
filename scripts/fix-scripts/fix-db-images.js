const pool = require('./config/db');

async function fixImagePaths() {
    console.log('开始修复数据库中的图片路径...');
    
    try {
        const connection = await pool.promise().getConnection();
        
        // 修复打卡图片
        console.log('修复打卡图片路径...');
        const [checkinImages] = await connection.query(
            'SELECT id, image_path FROM checkin_images'
        );
        
        let fixedCount = 0;
        for (const img of checkinImages) {
            let newPath = img.image_path;
            
            // 如果路径不以 /uploads/ 开头但以 /checkins/ 开头
            if (newPath.startsWith('/checkins/')) {
                newPath = '/uploads' + newPath;
            }
            
            // 如果路径不以 / 开头但包含 checkins/
            if (!newPath.startsWith('/') && newPath.includes('checkins/')) {
                newPath = '/uploads/' + newPath;
            }
            
            // 清理多余的斜杠
            newPath = newPath.replace(/\/+/g, '/');
            
            if (newPath !== img.image_path) {
                await connection.query(
                    'UPDATE checkin_images SET image_path = ? WHERE id = ?',
                    [newPath, img.id]
                );
                console.log(`  修复打卡图片 ${img.id}: ${img.image_path} -> ${newPath}`);
                fixedCount++;
            }
        }
        console.log(`  打卡图片修复完成: ${fixedCount} 条`);
        
        // 修复实习文档图片
        console.log('修复实习文档图片路径...');
        const [docImages] = await connection.query(
            'SELECT id, file_path FROM internship_documents'
        );
        
        fixedCount = 0;
        for (const doc of docImages) {
            let newPath = doc.file_path;
            
            // 如果路径不以 /uploads/ 开头但以 /documents/ 开头
            if (newPath.startsWith('/documents/')) {
                newPath = '/uploads' + newPath;
            }
            
            // 如果路径不以 / 开头但包含 documents/
            if (!newPath.startsWith('/') && newPath.includes('documents/')) {
                newPath = '/uploads/' + newPath;
            }
            
            // 清理多余的斜杠
            newPath = newPath.replace(/\/+/g, '/');
            
            if (newPath !== doc.file_path) {
                await connection.query(
                    'UPDATE internship_documents SET file_path = ? WHERE id = ?',
                    [newPath, doc.id]
                );
                console.log(`  修复文档图片 ${doc.id}: ${doc.file_path} -> ${newPath}`);
                fixedCount++;
            }
        }
        console.log(`  实习文档图片修复完成: ${fixedCount} 条`);
        
        connection.release();
        console.log('数据库图片路径修复完成！');
        
    } catch (error) {
        console.error('修复过程出错:', error);
    }
    
    process.exit(0);
}

fixImagePaths();
