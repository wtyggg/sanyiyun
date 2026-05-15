const mysql = require('mysql2');
const fs = require('fs');

// 创建数据库连接，启用multiStatements
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '123456',
  multipleStatements: true
});

// 读取SQL文件
const sql = fs.readFileSync('./config/init.sql', 'utf8');

// 执行SQL脚本
connection.query(sql, (err, results) => {
  if (err) {
    console.error('执行SQL脚本失败:', err);
  } else {
    console.log('数据库初始化成功');
  }
  connection.end();
});