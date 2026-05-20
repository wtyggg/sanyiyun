const pool = require('./config/db');
const path = require('path');
const fs = require('fs');

async function fixFilenames() {
    console.log('开始修复文件名...');
    
    try {
        const connection = await pool.promise().getConnection();
        
        // 修复实习资料文件名
        console.log('\n修复实习资料文件名:');
        const [documents] = await connection.query(
            'SELECT id, file_name, file_path FROM internship_documents'
        );
        
        for (const doc of documents) {
            let newName = doc.file_name;
            let needsFix = false;
            
            // 尝试修复编码
            if (newName && (newName.includes('Ã') || newName.includes('å') || newName.includes('±'))) {
                try {
                    newName = Buffer.from(newName, 'latin1').toString('utf8');
                    needsFix = true;
                    console.log(`  修复: ${doc.file_name} -> ${newName}`);
                } catch (e) {
                    console.log(`  无法修复: ${doc.file_name}`);
                }
            }
            
            if (needsFix && newName !== doc.file_name) {
                await connection.query(
                    'UPDATE internship_documents SET file_name = ? WHERE id = ?',
                    [newName, doc.id]
                );
                console.log(`  已更新 ID ${doc.id}`);
            }
        }
        
        // 修复打卡图片文件名
        console.log('\n修复打卡图片文件名:');
        const [checkinImages] = await connection.query(
            'SELECT id, image_path, original_name FROM checkin_images'
        );
        
        for (const img of checkinImages) {
            if (img.original_name) {
                let newName = img.original_name;
                let needsFix = false;
                
                if (newName.includes('Ã') || newName.includes('å') || newName.includes('±')) {
                    try {
                        newName = Buffer.from(newName, 'latin1').toString('utf8');
                        needsFix = true;
                        console.log(`  修复: ${img.original_name} -> ${newName}`);
                    } catch (e) {
                        console.log(`  无法修复: ${img.original_name}`);
                    }
                }
                
                if (needsFix && newName !== img.original_name) {
                    await connection.query(
                        'UPDATE checkin_images SET original_name = ? WHERE id = ?',
                        [newName, img.id]
                    );
                    console.log(`  已更新 ID ${img.id}`);
                }
            }
        }
        
        connection.release();
        console.log('\n文件名修复完成！');
        
    } catch (error) {
        console.error('修复过程出错:', error);
    }
    
    process.exit(0);
}

fixFilenames();
