const http = require('http');
const fs = require('fs');
const path = require('path');

// 登录获取token
function login() {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            phone: '13700137000',
            password: '123456',
            role: 'student'
        });

        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const result = JSON.parse(data);
                    if (result.code === 200) {
                        resolve(result.data.token);
                    } else {
                        reject(new Error('登录失败: ' + result.message));
                    }
                } catch (error) {
                    reject(new Error('解析登录响应失败: ' + error.message));
                }
            });
        });

        req.on('error', (e) => {
            reject(new Error('登录请求失败: ' + e.message));
        });

        req.write(postData);
        req.end();
    });
}

// 测试打卡功能（带图片）
function testCheckin(token) {
    return new Promise((resolve, reject) => {
        // 构建multipart/form-data请求
        const boundary = '--------------------------' + Date.now().toString(16);
        // 使用temp目录中已有的图片文件
        const imagePath = path.join(__dirname, 'temp', 'test-image.jpg');
        
        // 检查测试图片是否存在
        if (!fs.existsSync(imagePath)) {
            throw new Error('测试图片文件不存在');
        }
        
        const imageBuffer = fs.readFileSync(imagePath);
        const imageName = path.basename(imagePath);
        
        // 构建formData，确保使用正确的换行符和格式
        const formData = Buffer.from(
            `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="latitude"\r\n\r\n` +
            `39.9042\r\n` +
            `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="longitude"\r\n\r\n` +
            `116.4074\r\n` +
            `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="address"\r\n\r\n` +
            `北京市海淀区\r\n` +
            `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="content"\r\n\r\n` +
            `测试打卡，带有图片\r\n` +
            `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="images"; filename="${imageName}"\r\n` +
            `Content-Type: text/plain\r\n\r\n`
        );
        
        const formDataEnd = Buffer.from(`\r\n--${boundary}--`);
        
        const totalLength = formData.length + imageBuffer.length + formDataEnd.length;
        
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/students/checkin',
            method: 'POST',
            headers: {
                'Content-Type': `multipart/form-data; boundary=${boundary}`,
                'Content-Length': totalLength,
                'Authorization': `Bearer ${token}`
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const result = JSON.parse(data);
                    if (result.code === 200) {
                        resolve(result);
                    } else {
                        reject(new Error('打卡失败: ' + result.message + ' - ' + result.error));
                    }
                } catch (error) {
                    reject(new Error('解析打卡响应失败: ' + error.message + ' - 响应内容: ' + data));
                }
            });
        });

        req.on('error', (e) => {
            reject(new Error('打卡请求失败: ' + e.message));
        });

        // 写入请求体
        req.write(formData);
        req.write(imageBuffer);
        req.write(formDataEnd);
        req.end();
    });
}

// 运行测试
async function runTest() {
    try {
        console.log('开始测试图片上传...');
        
        // 登录获取token
        console.log('1. 登录获取token...');
        const token = await login();
        console.log('登录成功，获取到token');
        
        // 测试打卡
        console.log('2. 测试打卡功能（带图片）...');
        const result = await testCheckin(token);
        console.log('打卡成功:', result);
        
        console.log('测试完成，图片上传功能正常！');
    } catch (error) {
        console.error('测试失败:', error);
    }
}

runTest();
