const path = require('path');

// 模拟 generateUrlPath 函数
function generateUrlPath(outputPath) {
    const uploadsDir = path.join(__dirname, 'public', 'uploads');
    console.log('uploadsDir:', uploadsDir);
    console.log('outputPath:', outputPath);
    console.log('outputPath startsWith uploadsDir:', outputPath.startsWith(uploadsDir));

    let relativePath;

    if (outputPath.startsWith(uploadsDir)) {
        // 如果输出目录在uploads下，直接提取相对路径
        relativePath = outputPath.substring(uploadsDir.length);
        console.log('Case 1 - relativePath:', relativePath);
    } else {
        // 否则计算相对于public目录的路径
        const publicDir = path.join(__dirname, 'public');
        relativePath = path.relative(publicDir, outputPath);
        console.log('Case 2 - relativePath:', relativePath);
    }

    // 转换为URL格式，确保使用正斜杠
    const urlPath = '/' + relativePath.split(path.sep).filter(Boolean).join('/');
    console.log('Final urlPath:', urlPath);
    return urlPath;
}

// 测试场景
console.log('=== 测试路径生成 ===');

// 模拟打卡图片路径
const testPath = path.join(__dirname, 'public', 'uploads', 'checkins', '45', 'test.jpg');
console.log('\n测试路径:', testPath);
const result = generateUrlPath(testPath);
console.log('\n结果:', result);

// 检查路径分隔符
console.log('\n路径分隔符:', path.sep);
console.log('Windows 路径:', testPath);
console.log('替换后的:', testPath.replace(/\\/g, '/'));
