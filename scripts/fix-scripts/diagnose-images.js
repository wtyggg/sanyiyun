const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

async function diagnose() {
  console.log('=== 图片系统诊断 ===\n');

  try {
    // 1. 检查数据库中的图片路径
    console.log('1. 检查数据库中的图片记录');
    const [checkinImages] = await pool.promise().query(
      'SELECT * FROM checkin_images LIMIT 10'
    );
    console.log('打卡图片记录数量:', checkinImages.length);
    if (checkinImages.length > 0) {
      console.log('打卡图片样本:');
      checkinImages.forEach((img, i) => {
        console.log(`  ${i+1}. ID: ${img.id}, 路径: ${img.image_path}, 文件名: ${img.image_name}`);
      });
    }

    const [docImages] = await pool.promise().query(
      'SELECT * FROM internship_documents LIMIT 10'
    );
    console.log('\n实习文档记录数量:', docImages.length);
    if (docImages.length > 0) {
      console.log('实习文档样本:');
      docImages.forEach((doc, i) => {
        console.log(`  ${i+1}. ID: ${doc.id}, 路径: ${doc.file_path}, 文件名: ${doc.file_name}`);
      });
    }

    // 2. 检查文件系统
    console.log('\n2. 检查文件系统');
    const uploadsDir = path.join(__dirname, 'public', 'uploads');
    console.log('上传目录:', uploadsDir);
    console.log('目录存在:', fs.existsSync(uploadsDir));

    const checkinsDir = path.join(uploadsDir, 'checkins');
    console.log('打卡图片目录:', checkinsDir);
    console.log('目录存在:', fs.existsSync(checkinsDir));

    const docsDir = path.join(uploadsDir, 'documents');
    console.log('文档目录:', docsDir);
    console.log('目录存在:', fs.existsSync(docsDir));

    // 3. 列出现有文件
    console.log('\n3. 现有文件列表');
    if (fs.existsSync(checkinsDir)) {
      const checkinFiles = listFiles(checkinsDir);
      console.log('打卡目录文件数量:', checkinFiles.length);
      if (checkinFiles.length > 0) {
        console.log('打卡文件样本:', checkinFiles.slice(0, 5));
      }
    }

    if (fs.existsSync(docsDir)) {
      const docFiles = listFiles(docsDir);
      console.log('文档目录文件数量:', docFiles.length);
      if (docFiles.length > 0) {
        console.log('文档文件样本:', docFiles.slice(0, 5));
      }
    }

    // 4. 验证数据库中的文件是否存在
    console.log('\n4. 验证文件存在性');
    let missingFiles = [];

    for (const img of checkinImages) {
      const filePath = getActualPath(img.image_path);
      if (!fs.existsSync(filePath)) {
        missingFiles.push({ type: 'checkin', path: img.image_path, actualPath: filePath });
      }
    }

    for (const doc of docImages) {
      const filePath = getActualPath(doc.file_path);
      if (!fs.existsSync(filePath)) {
        missingFiles.push({ type: 'document', path: doc.file_path, actualPath: filePath });
      }
    }

    console.log('缺失的文件数量:', missingFiles.length);
    if (missingFiles.length > 0) {
      console.log('缺失文件详情:');
      missingFiles.forEach((f, i) => {
        console.log(`  ${i+1}. [${f.type}] 数据库路径: ${f.path}`);
        console.log(`       实际路径: ${f.actualPath}`);
      });
    }

    console.log('\n=== 诊断完成 ===');
  } catch (error) {
    console.error('诊断失败:', error);
  }
}

function listFiles(dir, prefix = '') {
  let files = [];
  const items = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      files = files.concat(listFiles(fullPath, prefix + item.name + '/'));
    } else {
      files.push(prefix + item.name);
    }
  }
  return files;
}

function getActualPath(dbPath) {
  if (!dbPath) return '';
  
  // 移除开头的斜杠
  let cleanPath = dbPath.startsWith('/') ? dbPath.substring(1) : dbPath;
  
  // 如果路径以public开头，移除它
  if (cleanPath.startsWith('public/')) {
    cleanPath = cleanPath.substring(7);
  }
  
  return path.join(__dirname, 'public', cleanPath);
}

diagnose();
