const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

/**
 * 清理文件名，确保URL安全
 */
function sanitizeFilename(filename) {
    if (!filename) return 'unnamed';
    
    let name = filename;
    
    // 尝试修复编码问题
    try {
        if (name.includes('Ã') || name.includes('å')) {
            name = Buffer.from(name, 'latin1').toString('utf8');
        }
    } catch (e) {
        console.log('文件名编码修复失败');
    }
    
    // 获取扩展名
    const ext = path.extname(name) || '.jpg';
    const baseName = path.basename(name, ext);
    
    // 清理文件名：只保留字母、数字、下划线、连字符
    const cleanBaseName = baseName.replace(/[^\w\-]/g, '_');
    
    // 如果清理后为空，使用默认名
    if (!cleanBaseName || cleanBaseName.trim() === '') {
        return 'image';
    }
    
    return cleanBaseName;
}

/**
 * 检查文件名是否需要修复
 */
function needsFix(filename) {
    return filename.includes('Ã') || 
           filename.includes('å') || 
           filename.includes(' ') ||
           filename.includes('　') ||
           /[\u4e00-\u9fa5]/.test(filename); // 包含中文字符
}

/**
 * 修复打卡图片
 */
async function fixCheckinImages() {
    console.log('=== 开始修复打卡图片 ===');
    
    const [images] = await pool.promise().query(
        'SELECT id, image_path, image_name, original_name FROM checkin_images'
    );
    
    console.log(`找到 ${images.length} 张打卡图片`);
    
    let fixedCount = 0;
    
    for (const img of images) {
        if (!img.image_path) continue;
        
        const oldFileName = path.basename(img.image_path);
        
        if (needsFix(oldFileName)) {
            console.log(`修复图片: ${img.id} - ${oldFileName}`);
            
            try {
                // 获取旧文件的完整路径
                const oldFullPath = path.join(__dirname, 'public', img.image_path.replace(/^\//, ''));
                
                if (!fs.existsSync(oldFullPath)) {
                    console.log(`  文件不存在，跳过: ${oldFullPath}`);
                    continue;
                }
                
                // 生成新文件名
                const cleanBaseName = sanitizeFilename(img.original_name || oldFileName);
                const ext = path.extname(oldFileName) || '.jpg';
                const timestamp = Date.now();
                const randomStr = Math.random().toString(36).substring(2, 8);
                const newFileName = `${cleanBaseName}_${timestamp}_${randomStr}${ext}`;
                
                // 生成新路径
                const dirName = path.dirname(img.image_path);
                const newImagePath = path.join(dirName, newFileName).replace(/\\/g, '/');
                const newFullPath = path.join(__dirname, 'public', newImagePath.replace(/^\//, ''));
                
                // 确保目录存在
                const newDir = path.dirname(newFullPath);
                if (!fs.existsSync(newDir)) {
                    fs.mkdirSync(newDir, { recursive: true });
                }
                
                // 复制文件
                fs.copyFileSync(oldFullPath, newFullPath);
                console.log(`  已复制到: ${newFullPath}`);
                
                // 更新数据库
                await pool.promise().query(
                    'UPDATE checkin_images SET image_path = ?, image_name = ? WHERE id = ?',
                    [newImagePath, newFileName, img.id]
                );
                
                console.log(`  数据库已更新`);
                
                // 删除旧文件
                try {
                    fs.unlinkSync(oldFullPath);
                    console.log(`  已删除旧文件: ${oldFullPath}`);
                } catch (e) {
                    console.log(`  删除旧文件失败: ${e.message}`);
                }
                
                fixedCount++;
                
            } catch (error) {
                console.log(`  修复失败: ${error.message}`);
            }
        }
    }
    
    console.log(`打卡图片修复完成，共修复 ${fixedCount} 张`);
    return fixedCount;
}

/**
 * 修复实习资料图片
 */
async function fixDocumentImages() {
    console.log('\n=== 开始修复实习资料图片 ===');
    
    const [documents] = await pool.promise().query(
        'SELECT id, file_path, file_name FROM internship_documents'
    );
    
    console.log(`找到 ${documents.length} 个实习资料`);
    
    let fixedCount = 0;
    
    for (const doc of documents) {
        if (!doc.file_path) continue;
        
        const oldFileName = path.basename(doc.file_path);
        
        if (needsFix(oldFileName)) {
            console.log(`修复资料: ${doc.id} - ${oldFileName}`);
            
            try {
                // 获取旧文件的完整路径
                const oldFullPath = path.join(__dirname, 'public', doc.file_path.replace(/^\//, ''));
                
                if (!fs.existsSync(oldFullPath)) {
                    console.log(`  文件不存在，跳过: ${oldFullPath}`);
                    continue;
                }
                
                // 生成新文件名
                const cleanBaseName = sanitizeFilename(doc.file_name || oldFileName);
                const ext = path.extname(oldFileName) || '.jpg';
                const timestamp = Date.now();
                const randomStr = Math.random().toString(36).substring(2, 8);
                const newFileName = `${cleanBaseName}_${timestamp}_${randomStr}${ext}`;
                
                // 生成新路径
                const dirName = path.dirname(doc.file_path);
                const newFilePath = path.join(dirName, newFileName).replace(/\\/g, '/');
                const newFullPath = path.join(__dirname, 'public', newFilePath.replace(/^\//, ''));
                
                // 确保目录存在
                const newDir = path.dirname(newFullPath);
                if (!fs.existsSync(newDir)) {
                    fs.mkdirSync(newDir, { recursive: true });
                }
                
                // 复制文件
                fs.copyFileSync(oldFullPath, newFullPath);
                console.log(`  已复制到: ${newFullPath}`);
                
                // 更新数据库
                await pool.promise().query(
                    'UPDATE internship_documents SET file_path = ? WHERE id = ?',
                    [newFilePath, doc.id]
                );
                
                console.log(`  数据库已更新`);
                
                // 删除旧文件
                try {
                    fs.unlinkSync(oldFullPath);
                    console.log(`  已删除旧文件: ${oldFullPath}`);
                } catch (e) {
                    console.log(`  删除旧文件失败: ${e.message}`);
                }
                
                fixedCount++;
                
            } catch (error) {
                console.log(`  修复失败: ${error.message}`);
            }
        }
    }
    
    console.log(`实习资料修复完成，共修复 ${fixedCount} 个`);
    return fixedCount;
}

/**
 * 主函数
 */
async function main() {
    try {
        console.log('开始修复现有图片文件名...');
        
        const checkinFixed = await fixCheckinImages();
        const docFixed = await fixDocumentImages();
        
        console.log(`\n=== 修复完成 ===`);
        console.log(`打卡图片: ${checkinFixed} 张`);
        console.log(`实习资料: ${docFixed} 个`);
        console.log(`总计: ${checkinFixed + docFixed} 个`);
        
        process.exit(0);
    } catch (error) {
        console.error('修复过程出错:', error);
        process.exit(1);
    }
}

main();
