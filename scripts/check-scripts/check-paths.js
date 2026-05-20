const pool = require('./config/db');

async function checkPaths() {
    console.log('检查数据库中的图片路径...\n');
    
    try {
        // 检查打卡图片
        const [checkinImages] = await pool.promise().query(
            'SELECT id, image_path FROM checkin_images LIMIT 10'
        );
        
        console.log('打卡图片路径:');
        checkinImages.forEach(img => {
            console.log(`  ${img.id}: ${img.image_path}`);
        });
        
        console.log('\n实习资料路径:');
        // 检查实习资料
        const [documents] = await pool.promise().query(
            'SELECT id, file_path FROM internship_documents LIMIT 10'
        );
        
        documents.forEach(doc => {
            console.log(`  ${doc.id}: ${doc.file_path}`);
        });
        
        console.log('\n检查完成！');
        
    } catch (error) {
        console.error('查询出错:', error);
    }
    
    process.exit(0);
}

checkPaths();