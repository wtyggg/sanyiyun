const path = require('path');

// 修复后的 generateUrlPath 函数
function generateUrlPath(outputPath) {
    const uploadsDir = path.join(__dirname, 'public', 'uploads');
    let relativePath;

    console.log('generateUrlPath 调试:');
    console.log('  outputPath:', outputPath);
    console.log('  uploadsDir:', uploadsDir);

    if (outputPath.startsWith(uploadsDir)) {
        // 如果输出目录在uploads下，直接提取相对路径
        // 注意：要确保路径包含uploads前缀
        relativePath = outputPath.substring(uploadsDir.length);
        console.log('  Case 1 - relativePath:', relativePath);
        // 修正：明确添加uploads前缀
        const urlParts = ['uploads', ...relativePath.split(path.sep).filter(Boolean)];
        const urlPath = '/' + urlParts.join('/');
        console.log('  Case 1 最终URL:', urlPath);
        return urlPath;
    } else {
        // 否则计算相对于public目录的路径
        const publicDir = path.join(__dirname, 'public');
        relativePath = path.relative(publicDir, outputPath);
        console.log('  Case 2 - relativePath:', relativePath);
        // 转换为URL格式，确保使用正斜杠
        const urlPath = '/' + relativePath.split(path.sep).filter(Boolean).join('/');
        console.log('  Case 2 最终URL:', urlPath);
        return urlPath;
    }
}

// 测试场景
console.log('=== 测试修复后的路径生成 ===');

// 模拟打卡图片路径
const testPath = path.join(__dirname, 'public', 'uploads', 'checkins', '45', 'test.jpg');
console.log('\n测试路径:', testPath);
const result = generateUrlPath(testPath);
console.log('\n结果:', result);
console.log('预期: /uploads/checkins/45/test.jpg');
console.log('是否正确:', result === '/uploads/checkins/45/test.jpg');

// 测试资料图片
const docPath = path.join(__dirname, 'public', 'uploads', 'documents', 'doc.jpg');
console.log('\n\n资料路径测试:');
const docResult = generateUrlPath(docPath);
console.log('资料结果:', docResult);
console.log('是否正确:', docResult === '/uploads/documents/doc.jpg');
