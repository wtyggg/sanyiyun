const pool = require('./config/db');

async function fixImagePaths() {
    console.log('开始修复数据库中的图片路径 (v2)...');
    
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
            
            console.log(`  原始路径 ${img.id}: ${newPath}`);
            
            // 情况1: 以 public/uploads/ 开头
            if (newPath.startsWith('public/uploads/')) {
                newPath = newPath.substring('public'.length);
            }
            // 情况2: 以 /public/uploads/ 开头
            else if (newPath.startsWith('/public/uploads/')) {
                newPath = newPath.substring('/public'.length);
            }
            // 情况3: 以 /checkins/ 开头
            else if (newPath.startsWith('/checkins/')) {
                newPath = '/uploads' + newPath;
            }
            // 情况4: 包含 public/uploads/ 但不是开头
            else if (newPath.includes('public/uploads/')) {
                const idx = newPath.indexOf('public/uploads/');
                newPath = newPath.substring(idx + 'public'.length);
            }
            // 情况5: 以 uploads/ 开头但没有 /
            else if (newPath.startsWith('uploads/')) {
                newPath = '/' + newPath;
            }
            // 情况6: 已经是 /uploads/ 开头，保持不变
            else if (newPath.startsWith('/uploads/')) {
                // 无需修改
            }
            // 情况7: 其他情况，确保以 /uploads/ 开头
            else if (newPath.includes('checkins/')) {
                if (!newPath.startsWith('/')) {
                    newPath = '/' + newPath;
                }
                if (!newPath.startsWith('/uploads/')) {
                    newPath = '/uploads' + newPath;
                }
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
            } else {
                console.log(`  无需修改 ${img.id}: ${newPath}`);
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
            
            console.log(`  原始路径 ${doc.id}: ${newPath}`);
            
            // 情况1: 以 public/uploads/ 开头
            if (newPath.startsWith('public/uploads/')) {
                newPath = newPath.substring('public'.length);
            }
            // 情况2: 以 /public/uploads/ 开头
            else if (newPath.startsWith('/public/uploads/')) {
                newPath = newPath.substring('/public'.length);
            }
            // 情况3: 以 /documents/ 开头
            else if (newPath.startsWith('/documents/')) {
                newPath = '/uploads' + newPath;
            }
            // 情况4: 包含 public/uploads/ 但不是开头
            else if (newPath.includes('public/uploads/')) {
                const idx = newPath.indexOf('public/uploads/');
                newPath = newPath.substring(idx + 'public'.length);
            }
            // 情况5: 以 uploads/ 开头但没有 /
            else if (newPath.startsWith('uploads/')) {
                newPath = '/' + newPath;
            }
            // 情况6: 已经是 /uploads/ 开头，保持不变
            else if (newPath.startsWith('/uploads/')) {
                // 无需修改
            }
            // 情况7: 其他情况，确保以 /uploads/ 开头
            else if (newPath.includes('documents/')) {
                if (!newPath.startsWith('/')) {
                    newPath = '/' + newPath;
                }
                if (!newPath.startsWith('/uploads/')) {
                    newPath = '/uploads' + newPath;
                }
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
            } else {
                console.log(`  无需修改 ${doc.id}: ${newPath}`);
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
