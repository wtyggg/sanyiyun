const { processImage, processImages } = require('./utils/imageProcessor');
const fs = require('fs');
const path = require('path');

// 测试单个图片处理
async function testSingleImage() {
    try {
        console.log('测试单个图片处理...');
        
        // 创建一个测试图片文件
        const testImagePath = path.join(__dirname, 'temp', 'test-image.jpg');
        if (!fs.existsSync(testImagePath)) {
            fs.writeFileSync(testImagePath, 'This is a test image file');
        }
        
        // 模拟multer上传的文件对象
        const image = {
            path: testImagePath,
            originalname: 'test-image.jpg',
            mimetype: 'image/jpeg'
        };
        
        // 输出目录
        const outputDir = path.join(__dirname, 'public', 'uploads', 'test');
        
        // 处理图片
        const result = await processImage(image, 'test-image.jpg', outputDir);
        console.log('处理成功:', result);
    } catch (error) {
        console.error('测试失败:', error);
    }
}

// 测试多个图片处理
async function testMultipleImages() {
    try {
        console.log('测试多个图片处理...');
        
        // 创建测试图片文件
        const testImagePath1 = path.join(__dirname, 'temp', 'test-image1.jpg');
        const testImagePath2 = path.join(__dirname, 'temp', 'test-image2.jpg');
        
        if (!fs.existsSync(testImagePath1)) {
            fs.writeFileSync(testImagePath1, 'This is a test image file 1');
        }
        
        if (!fs.existsSync(testImagePath2)) {
            fs.writeFileSync(testImagePath2, 'This is a test image file 2');
        }
        
        // 模拟multer上传的文件对象数组
        const images = [
            {
                path: testImagePath1,
                originalname: 'test-image1.jpg',
                mimetype: 'image/jpeg'
            },
            {
                path: testImagePath2,
                originalname: 'test-image2.jpg',
                mimetype: 'image/jpeg'
            }
        ];
        
        // 输出目录
        const outputDir = path.join(__dirname, 'public', 'uploads', 'test');
        
        // 处理图片
        const results = await processImages(images, outputDir);
        console.log('处理成功:', results);
    } catch (error) {
        console.error('测试失败:', error);
    }
}

// 运行测试
async function runTests() {
    console.log('开始测试imageProcessor...');
    await testSingleImage();
    console.log('\n');
    await testMultipleImages();
    console.log('\n测试完成');
}

runTests();
