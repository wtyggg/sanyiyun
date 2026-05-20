const pool = require('./config/db');
const path = require('path');

async function fixDatabasePaths() {
    console.log('开始修复数据库中的图片路径...');
    
    try {
        // 检查checkin_images表
        const [images] = await pool.promise().query('SELECT id, image_path FROM checkin_images');
        console.log(`找到 ${images.length} 条打卡图片记录`);
        
        let fixedCount = 0;
        for (const img of images) {
            let path = img.image_path;
            let needsFix = false;
            let newPath = path;
            
            // 如果路径不是以/uploads开头，需要修复
            if (!path.startsWith('/uploads')) {
                // 如果已经是/checkins/...格式，添加uploads前缀
                if (path.startsWith('/checkins/')) {
                    newPath = '/uploads' + path;
                    needsFix = true;
                }
                // 如果是相对路径，添加/uploads前缀
                else if (path.startsWith('checkins/')) {
                    newPath = '/uploads/' + path;
                    needsFix = true;
                }
                // 如果是uploads/...格式，添加/前缀
                else if (path.startsWith('uploads/')) {
                    newPath = '/' + path;
                    needsFix = true;
                }
            }
            
            if (needsFix) {
                console.log(`修复路径: ${path} -> ${newPath}`);
                await pool.promise().query(
                    'UPDATE checkin_images SET image_path = ? WHERE id = ?',
                    [newPath, img.id]
                );
                fixedCount++;
            }
        }
        
        // 检查实习文档
        const [docs] = await pool.promise().query('SELECT id, file_path FROM internship_documents');
        console.log(`找到 ${docs.length} 条实习文档记录`);
        
        let docFixedCount = 0;
        for (const doc of docs) {
            let fPath = doc.file_path;
            let needsFix = false;
            let newPath = fPath;
            
            if (!fPath.startsWith('/uploads')) {
                if (fPath.startsWith('/documents/')) {
                    newPath = '/uploads' + fPath;
                    needsFix = true;
                } else if (fPath.startsWith('documents/')) {
                    newPath = '/uploads/' + fPath;
                    needsFix = true;
                } else if (fPath.startsWith('uploads/')) {
                    newPath = '/' + fPath;
                    needsFix = true;
                }
            }
            
            if (needsFix) {
                console.log(`修复文档路径: ${fPath} -> ${newPath}`);
                await pool.promise().query(
                    'UPDATE internship_documents SET file_path = ? WHERE id = ?',
                    [newPath, doc.id]
                );
                docFixedCount++;
            }
        }
        
        console.log(`修复完成！打卡图片: ${fixedCount} 条，文档: ${docFixedCount} 条`);
        process.exit(0);
    } catch (error) {
        console.error('修复失败:', error);
        process.exit(1);
    }
}

fixDatabasePaths();
