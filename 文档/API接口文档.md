# 三一职院云就业平台 API 接口文档

## 技术栈
- 后端框架：Node.js + Koa2 / Express
- 数据库：MySQL 8.0
- 缓存中间件：Redis
- 接口规范：RESTful API + JWT 登录鉴权

## 接口统一规范

### 请求头
| 字段 | 类型 | 必选 | 说明 |
| --- | --- | --- | --- |
| Content-Type | string | 是 | 内容类型，如：application/json |
| Authorization | string | 否 | JWT 令牌，格式：Bearer {token} |

### 成功返回格式
```json
{
  "code": 200,
  "message": "操作成功",
  "data": {}
}
```

### 失败返回格式
```json
{
  "code": 400,
  "message": "操作失败",
  "error": "错误信息"
}
```

## 1. 认证相关接口

### 1.1 用户注册
- **接口地址**：/api/auth/register
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | phone | string | 是 | 手机号，11位数字 |
  | password | string | 是 | 密码，6-20位，包含字母和数字 |
  | code | string | 是 | 验证码，6位数字 |
  | role | string | 是 | 角色类型：student/teacher/admin |
  | name | string | 是 | 姓名，2-20位中文 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "注册成功",
    "data": {
      "userId": "1",
      "name": "张三",
      "phone": "13800138000",
      "role": "student"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "注册失败",
    "error": "手机号已被注册"
  }
  ```
- **业务逻辑说明**：
  1. 验证手机号格式
  2. 验证验证码是否正确
  3. 检查手机号是否已注册
  4. 密码加密存储
  5. 创建用户账号

### 1.2 用户登录
- **接口地址**：/api/auth/login
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | phone | string | 是 | 手机号，11位数字 |
  | password | string | 是 | 密码，6-20位 |
  | role | string | 是 | 角色类型：student/teacher/admin |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "登录成功",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "userInfo": {
        "userId": "1",
        "name": "张三",
        "phone": "13800138000",
        "role": "student"
      }
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "登录失败",
    "error": "手机号或密码错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证手机号和密码
  2. 生成JWT令牌
  3. 返回用户信息和令牌

### 1.3 获取验证码
- **接口地址**：/api/auth/send-code
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | phone | string | 是 | 手机号，11位数字 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "验证码发送成功",
    "data": {
      "phone": "13800138000"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "验证码发送失败",
    "error": "手机号格式错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证手机号格式
  2. 生成6位验证码
  3. 发送验证码到手机
  4. 验证码缓存到Redis，设置5分钟过期

## 2. 学生相关接口

### 2.1 获取个人信息
- **接口地址**：/api/students/profile
- **请求方式**：GET
- **请求参数**：无
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "获取成功",
    "data": {
      "userId": "1",
      "name": "张三",
      "phone": "13800138000",
      "studentId": "2020001",
      "major": "计算机科学与技术",
      "class": "软件工程1班"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "获取失败",
    "error": "未授权访问"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 根据用户ID获取个人信息

### 2.2 更新个人信息
- **接口地址**：/api/students/profile
- **请求方式**：PUT
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | name | string | 否 | 姓名，2-20位中文 |
  | studentId | string | 否 | 学号 |
  | major | string | 否 | 专业 |
  | class | string | 否 | 班级 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "更新成功",
    "data": {
      "userId": "1",
      "name": "张三",
      "phone": "13800138000",
      "studentId": "2020001",
      "major": "计算机科学与技术",
      "class": "软件工程1班"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "更新失败",
    "error": "参数错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 更新个人信息

### 2.3 提交实习信息
- **接口地址**：/api/students/internship
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | companyName | string | 是 | 企业名称 |
  | position | string | 是 | 实习岗位 |
  | startDate | string | 是 | 开始日期，格式：YYYY-MM-DD |
  | endDate | string | 是 | 结束日期，格式：YYYY-MM-DD |
  | address | string | 是 | 实习地址 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "提交成功",
    "data": {
      "internshipId": "1",
      "companyName": "XX科技有限公司",
      "position": "前端开发",
      "startDate": "2023-07-01",
      "endDate": "2023-09-30",
      "address": "北京市海淀区"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "提交失败",
    "error": "参数错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 提交实习信息

### 2.4 上传实习资料
- **接口地址**：/api/students/upload
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | file | file | 是 | 文件，支持PDF、Word等格式 |
  | type | string | 是 | 文件类型：agreement（实习协议）、appraisal（实习鉴定）、summary（实习总结） |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | multipart/form-data |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "上传成功",
    "data": {
      "fileId": "1",
      "fileName": "实习协议.pdf",
      "fileUrl": "https://example.com/files/1.pdf",
      "type": "agreement"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "上传失败",
    "error": "文件类型不支持"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证文件类型
  3. 上传文件到服务器
  4. 记录文件信息到数据库

### 2.5 打卡
- **接口地址**：/api/students/checkin
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | latitude | number | 是 | 纬度 |
  | longitude | number | 是 | 经度 |
  | address | string | 是 | 打卡地址 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "打卡成功",
    "data": {
      "checkinId": "1",
      "checkinTime": "2023-07-01 09:00:00",
      "latitude": 39.9042,
      "longitude": 116.4074,
      "address": "北京市海淀区"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "打卡失败",
    "error": "今日已打卡"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 检查今日是否已打卡
  3. 记录打卡信息

### 2.6 获取打卡历史
- **接口地址**：/api/students/checkin-history
- **请求方式**：GET
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | page | number | 否 | 页码，默认1 |
  | pageSize | number | 否 | 每页条数，默认10 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "获取成功",
    "data": {
      "list": [
        {
          "checkinId": "1",
          "checkinTime": "2023-07-01 09:00:00",
          "latitude": 39.9042,
          "longitude": 116.4074,
          "address": "北京市海淀区"
        },
        {
          "checkinId": "2",
          "checkinTime": "2023-07-02 09:05:00",
          "latitude": 39.9042,
          "longitude": 116.4074,
          "address": "北京市海淀区"
        }
      ],
      "total": 2,
      "page": 1,
      "pageSize": 10
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "获取失败",
    "error": "未授权访问"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 分页获取打卡历史

### 2.7 发送消息
- **接口地址**：/api/students/messages
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | receiverId | string | 是 | 接收者ID |
  | receiverType | string | 是 | 接收者类型：student/teacher |
  | content | string | 是 | 消息内容 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "发送成功",
    "data": {
      "messageId": "1",
      "content": "你好，老师",
      "receiverId": "2",
      "receiverType": "teacher",
      "sendTime": "2023-07-01 10:00:00"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "发送失败",
    "error": "接收者不存在"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证接收者是否存在
  3. 发送消息

### 2.8 获取消息列表
- **接口地址**：/api/students/messages
- **请求方式**：GET
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | type | string | 否 | 消息类型：send/receive |
  | page | number | 否 | 页码，默认1 |
  | pageSize | number | 否 | 每页条数，默认10 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "获取成功",
    "data": {
      "list": [
        {
          "messageId": "1",
          "content": "你好，老师",
          "receiverId": "2",
          "receiverType": "teacher",
          "sendTime": "2023-07-01 10:00:00",
          "status": "sent"
        },
        {
          "messageId": "2",
          "content": "作业已批改",
          "senderId": "2",
          "senderType": "teacher",
          "sendTime": "2023-07-01 11:00:00",
          "status": "unread"
        }
      ],
      "total": 2,
      "page": 1,
      "pageSize": 10
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "获取失败",
    "error": "未授权访问"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 分页获取消息列表

## 3. 教师相关接口

### 3.1 获取个人信息
- **接口地址**：/api/teachers/profile
- **请求方式**：GET
- **请求参数**：无
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "获取成功",
    "data": {
      "userId": "2",
      "name": "李老师",
      "phone": "13900139000",
      "teacherId": "T2020001",
      "department": "计算机系"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "获取失败",
    "error": "未授权访问"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 根据用户ID获取教师信息

### 3.2 更新个人信息
- **接口地址**：/api/teachers/profile
- **请求方式**：PUT
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | name | string | 否 | 姓名，2-20位中文 |
  | teacherId | string | 否 | 教师ID |
  | department | string | 否 | 部门 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "更新成功",
    "data": {
      "userId": "2",
      "name": "李老师",
      "phone": "13900139000",
      "teacherId": "T2020001",
      "department": "计算机系"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "更新失败",
    "error": "参数错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 更新教师信息

### 3.3 获取学生列表
- **接口地址**：/api/teachers/students
- **请求方式**：GET
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | status | string | 否 | 实习状态：uninternship（未实习）/internship（已实习） |
  | page | number | 否 | 页码，默认1 |
  | pageSize | number | 否 | 每页条数，默认10 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "获取成功",
    "data": {
      "list": [
        {
          "userId": "1",
          "name": "张三",
          "phone": "13800138000",
          "studentId": "2020001",
          "major": "计算机科学与技术",
          "class": "软件工程1班",
          "internshipStatus": "internship"
        },
        {
          "userId": "3",
          "name": "李四",
          "phone": "13800138001",
          "studentId": "2020002",
          "major": "计算机科学与技术",
          "class": "软件工程1班",
          "internshipStatus": "uninternship"
        }
      ],
      "total": 2,
      "page": 1,
      "pageSize": 10
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "获取失败",
    "error": "未授权访问"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 分页获取学生列表

### 3.4 审核实习资料
- **接口地址**：/api/teachers/approve
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | studentId | string | 是 | 学生ID |
  | type | string | 是 | 审核类型：agreement（实习协议）、log（实习日志） |
  | status | string | 是 | 审核状态：approved（通过）、rejected（拒绝） |
  | remark | string | 否 | 审核备注 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "审核成功",
    "data": {
      "approveId": "1",
      "studentId": "1",
      "type": "agreement",
      "status": "approved",
      "remark": "审核通过"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "审核失败",
    "error": "参数错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 审核实习资料

### 3.5 评分
- **接口地址**：/api/teachers/score
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | studentId | string | 是 | 学生ID |
  | score | number | 是 | 评分，0-100 |
  | comment | string | 否 | 评语 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "评分成功",
    "data": {
      "scoreId": "1",
      "studentId": "1",
      "score": 90,
      "comment": "表现优秀"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "评分失败",
    "error": "评分范围错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证评分范围
  3. 提交评分

### 3.6 发布通知
- **接口地址**：/api/teachers/notifications
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | title | string | 是 | 通知标题 |
  | content | string | 是 | 通知内容 |
  | type | string | 是 | 通知类型：class（班级）、school（学校） |
  | receiverIds | array | 否 | 接收者ID列表，当type为class时必填 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "发布成功",
    "data": {
      "notificationId": "1",
      "title": "实习安排",
      "content": "请同学们按时提交实习报告",
      "type": "class",
      "publishTime": "2023-07-01 10:00:00"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "发布失败",
    "error": "参数错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 发布通知

### 3.7 分配学生
- **接口地址**：/api/teachers/assign-students
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | teacherId | string | 是 | 教师ID |
  | studentIds | array | 是 | 学生ID列表 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "分配成功",
    "data": {
      "teacherId": "2",
      "studentIds": ["1", "3"]
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "分配失败",
    "error": "教师不存在"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证教师是否存在
  3. 分配学生给教师

## 4. 管理员相关接口

### 4.1 获取个人信息
- **接口地址**：/api/admins/profile
- **请求方式**：GET
- **请求参数**：无
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "获取成功",
    "data": {
      "userId": "3",
      "name": "管理员",
      "phone": "13700137000",
      "adminId": "A2020001"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "获取失败",
    "error": "未授权访问"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 根据用户ID获取管理员信息

### 4.2 设置权限
- **接口地址**：/api/admins/roles
- **请求方式**：PUT
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | role | string | 是 | 角色类型：student/teacher/admin |
  | permissions | array | 是 | 权限列表 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "设置成功",
    "data": {
      "role": "teacher",
      "permissions": ["view_student", "approve_internship", "score_student"]
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "设置失败",
    "error": "参数错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 设置角色权限

### 4.3 管理账号
- **接口地址**：/api/admins/accounts
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | name | string | 是 | 姓名，2-20位中文 |
  | phone | string | 是 | 手机号，11位数字 |
  | role | string | 是 | 角色类型：student/teacher/admin |
  | password | string | 是 | 密码，6-20位，包含字母和数字 |
  | studentId | string | 否 | 学号，当role为student时必填 |
  | teacherId | string | 否 | 教师ID，当role为teacher时必填 |
  | adminId | string | 否 | 管理员ID，当role为admin时必填 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "添加成功",
    "data": {
      "userId": "4",
      "name": "王五",
      "phone": "13800138002",
      "role": "student",
      "studentId": "2020003"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "添加失败",
    "error": "手机号已被注册"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 检查手机号是否已注册
  4. 密码加密存储
  5. 创建账号

### 4.4 更新账号
- **接口地址**：/api/admins/accounts/{userId}
- **请求方式**：PUT
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | name | string | 否 | 姓名，2-20位中文 |
  | phone | string | 否 | 手机号，11位数字 |
  | password | string | 否 | 密码，6-20位，包含字母和数字 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "更新成功",
    "data": {
      "userId": "4",
      "name": "王五",
      "phone": "13800138002",
      "role": "student",
      "studentId": "2020003"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "更新失败",
    "error": "账号不存在"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 检查账号是否存在
  4. 更新账号信息

### 4.5 删除账号
- **接口地址**：/api/admins/accounts/{userId}
- **请求方式**：DELETE
- **请求参数**：无
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "删除成功",
    "data": {
      "userId": "4"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "删除失败",
    "error": "账号不存在"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 检查账号是否存在
  3. 删除账号

### 4.6 发布通知
- **接口地址**：/api/admins/notifications
- **请求方式**：POST
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | title | string | 是 | 通知标题 |
  | content | string | 是 | 通知内容 |
  | type | string | 是 | 通知类型：all（全部）、student（学生）、teacher（教师） |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "发布成功",
    "data": {
      "notificationId": "2",
      "title": "系统通知",
      "content": "系统将于明天进行维护",
      "type": "all",
      "publishTime": "2023-07-01 10:00:00"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "发布失败",
    "error": "参数错误"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 验证参数格式
  3. 发布通知

## 5. 通用接口

### 5.1 获取通知列表
- **接口地址**：/api/notifications
- **请求方式**：GET
- **请求参数**：
  | 参数名 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | page | number | 否 | 页码，默认1 |
  | pageSize | number | 否 | 每页条数，默认10 |
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "获取成功",
    "data": {
      "list": [
        {
          "notificationId": "1",
          "title": "实习安排",
          "content": "请同学们按时提交实习报告",
          "type": "class",
          "publishTime": "2023-07-01 10:00:00",
          "status": "unread"
        },
        {
          "notificationId": "2",
          "title": "系统通知",
          "content": "系统将于明天进行维护",
          "type": "all",
          "publishTime": "2023-07-01 10:00:00",
          "status": "read"
        }
      ],
      "total": 2,
      "page": 1,
      "pageSize": 10
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 401,
    "message": "获取失败",
    "error": "未授权访问"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 分页获取通知列表

### 5.2 标记通知已读
- **接口地址**：/api/notifications/{notificationId}/read
- **请求方式**：PUT
- **请求参数**：无
- **请求头**：
  | 字段 | 类型 | 必选 | 说明 |
  | --- | --- | --- | --- |
  | Content-Type | string | 是 | application/json |
  | Authorization | string | 是 | Bearer {token} |
- **成功返回格式**：
  ```json
  {
    "code": 200,
    "message": "标记成功",
    "data": {
      "notificationId": "1",
      "status": "read"
    }
  }
  ```
- **失败返回格式**：
  ```json
  {
    "code": 400,
    "message": "标记失败",
    "error": "通知不存在"
  }
  ```
- **业务逻辑说明**：
  1. 验证JWT令牌
  2. 检查通知是否存在
  3. 标记通知已读
