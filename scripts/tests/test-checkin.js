const http = require('http');
const querystring = require('querystring');

function login(callback) {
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
      const result = JSON.parse(data);
      if (result.code === 200) {
        callback(null, result.data.token);
      } else {
        callback(new Error('登录失败: ' + result.error));
      }
    });
  });

  req.on('error', (e) => {
    callback(e);
  });

  req.write(postData);
  req.end();
}

function checkin(token, callback) {
  const postData = querystring.stringify({
    latitude: '28.2278',
    longitude: '112.9388',
    address: '长沙市三一工业园',
    content: '测试多次打卡功能'
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/students/checkin',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      const result = JSON.parse(data);
      callback(null, result);
    });
  });

  req.on('error', (e) => {
    callback(e);
  });

  req.write(postData);
  req.end();
}

// 执行测试
console.log('开始测试打卡功能...');

login((err, token) => {
  if (err) {
    console.error('登录失败:', err);
    return;
  }
  
  console.log('登录成功，获取到token:', token);
  
  checkin(token, (err, result) => {
    if (err) {
      console.error('打卡失败:', err);
      return;
    }
    
    console.log('打卡请求结果:', result);
  });
});
