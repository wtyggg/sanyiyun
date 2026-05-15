const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

async function fixWrongPaths() {
  console.log('=== 开始修复错误的图片路径 ===');

  try {
    // 查询所有打卡图片
    const [images] = await pool.promise().query(
      'SELECT id, image_path, checkin_id FROM checkin_images'
    );

    console.log(`找到 ${images.length} 条图片记录`);

    let fixedCount = 0;

    for (const img of images) {
      // 检查路径是否错误（缺少uploads前缀）
      if (img.image_path && img.image_path.startsWith('/checkins/')) {
        console.log(`发现错误路径: id=${img.id}, path=${img.image_path}`);

        // 修复路径
        const newPath = img.image_path.replace('/checkins/', '/uploads/checkins/');
        console.log(`修复为: ${newPath}`);

        // 更新数据库
        await pool.promise().query(
          'UPDATE checkin_images SET image_path = ? WHERE id = ?',
          [newPath, img.id]
        );

        console.log(`已更新记录 ${img.id}`);
        fixedCount++;
      }
    }

    console.log(`\n修复完成！共修复 ${fixedCount} 条记录`);

    // 再次检查是否还有错误
    const [remainingErrors] = await pool.promise().query(
      'SELECT id, image_path FROM checkin_images WHERE image_path LIKE "/checkins/%"'
    );

    if (remainingErrors.length > 0) {
      console.log(`\n⚠️ 还有 ${remainingErrors.length} 条错误路径未修复`);
      remainingErrors.forEach(err => {
        console.log(`  id=${err.id}, path=${err.image_path}`);
      });
    } else {
      console.log('\n✅ 所有路径都已正确！');
    }

  } catch (error) {
    console.error('修复过程出错:', error);
  }
}

fixWrongPaths();
