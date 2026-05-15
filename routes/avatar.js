const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');

// 配置Multer上传
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, '../public/uploads/avatars');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, `avatar_${Date.now()}${ext}`);
    },
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (extname && mimetype) {
            cb(null, true);
        } else {
            cb(new Error('只允许上传图片文件'));
        }
    }
});

// 上传头像
router.post('/upload', upload.single('avatar'), async (req, res) => {
    console.log('=== 开始处理头像上传 ===');

    try {
        console.log('1. 认证用户信息:', req.user);

        if (!req.user || !req.user.userId) {
            return res.status(401).json({
                code: 401,
                message: '未授权访问'
            });
        }

        if (!req.file) {
            console.log('没有上传文件');
            return res.status(400).json({
                code: 400,
                message: '请选择要上传的图片'
            });
        }

        console.log('2. 文件信息:', req.file.filename);

        const userId = req.user.userId;
        const avatarUrl = `/uploads/avatars/${req.file.filename}`;

        console.log('3. 更新数据库，userId:', userId);

        // 直接更新，不查先询
        try {
            const [result] = await pool.promise().query(
                'UPDATE users SET avatar = ? WHERE id = ?',
                [avatarUrl, userId]
            );
            console.log('   数据库更新结果:', result);
        } catch (dbErr) {
            console.error('数据库更新失败:', dbErr);
            return res.status(500).json({
                code: 500,
                message: '数据库更新失败',
                error: dbErr.message
            });
        }

        console.log('=== 上传成功 ===');
        res.json({
            code: 200,
            message: '头像上传成功',
            data: {
                avatar: avatarUrl
            }
        });

    } catch (error) {
        console.error('上传失败:', error);
        res.status(500).json({
            code: 500,
            message: '上传失败：' + error.message
        });
    }
});

// 获取当前用户头像
router.get('/current', async (req, res) => {
    try {
        const userId = req.user.userId;

        const [users] = await pool.promise().query(
            'SELECT avatar FROM users WHERE id = ?',
            [userId]
        );

        res.json({
            code: 200,
            data: {
                avatar: users[0].avatar || null
            }
        });

    } catch (error) {
        console.error('获取头像失败:', error);
        res.status(500).json({
            code: 500,
            message: '获取头像失败'
        });
    }
});

module.exports = router;
