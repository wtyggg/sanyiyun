const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// 图片处理配置
const imageConfig = {
    width: 800, // 统一宽度
    height: 600, // 统一高度
    quality: 80, // 压缩质量
    format: 'jpeg' // 统一格式
};

/**
 * 清理文件名，确保URL安全
 * @param {string} filename - 原始文件名
 * @returns {string} - 清理后的文件名
 */
function sanitizeFilename(filename) {
    if (!filename) return 'unnamed';

    let name = filename;

    // 尝试修复编码问题
    try {
        if (name.includes('Ã') || name.includes('å')) {
            name = Buffer.from(name, 'latin1').toString('utf8');
        }
    } catch (e) {
        console.log('文件名编码修复失败');
    }

    // 获取扩展名
    const ext = path.extname(name) || '.jpg';
    const baseName = path.basename(name, ext);

    // 清理文件名：只保留字母、数字、下划线、连字符
    const cleanBaseName = baseName.replace(/[^\w\-]/g, '_');

    // 如果清理后为空，使用默认名
    if (!cleanBaseName || cleanBaseName.trim() === '') {
        return `image_${Date.now()}`;
    }

    return cleanBaseName;
}

/**
 * 处理单个图片
 * @param {Object} image - multer上传的文件对象
 * @param {string} originalName - 原始文件名
 * @param {string} outputDir - 输出目录
 * @returns {Promise<string>} - 处理后的图片URL路径
 */
async function processImage(image, originalName, outputDir) {
    try {
        console.log('开始处理图片:', { originalName, outputDir });
        console.log('图片对象信息:', { path: image.path, name: image.originalname, mimetype: image.mimetype });

        // 确保输出目录存在
        if (!fs.existsSync(outputDir)) {
            console.log('创建输出目录:', outputDir);
            fs.mkdirSync(outputDir, { recursive: true });
        }

        // 清理文件名
        const cleanBaseName = sanitizeFilename(originalName);
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(2, 8);
        const fileName = `${cleanBaseName}_${timestamp}_${randomStr}.${imageConfig.format}`;
        const outputPath = path.join(outputDir, fileName);
        console.log('输出文件路径:', outputPath);

        // 检查输入文件是否存在
        if (!fs.existsSync(image.path)) {
            throw new Error(`输入文件不存在: ${image.path}`);
        }

        // 检查文件大小
        const stats = fs.statSync(image.path);
        if (stats.size === 0) {
            throw new Error('上传的文件为空');
        }

        // 检查文件类型是否为图片
        if (!image.mimetype || !image.mimetype.startsWith('image/')) {
            throw new Error(`文件类型不是图片: ${image.mimetype}`);
        }

        // 处理图片
        console.log('开始使用sharp处理图片');
        try {
            await sharp(image.path)
                .rotate() // 自动根据EXIF信息旋转
                .resize(imageConfig.width, imageConfig.height, {
                    fit: sharp.fit.cover,
                    withoutEnlargement: true
                })
                .toFormat(imageConfig.format)
                .jpeg({ quality: imageConfig.quality })
                .toFile(outputPath);
        } catch (sharpError) {
            console.error('Sharp处理图片失败:', sharpError);
            // 如果Sharp处理失败，尝试直接复制原文件（如果是图片格式）
            const ext = path.extname(originalName).toLowerCase();
            if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'].includes(ext)) {
                console.log('尝试直接复制原文件');
                const fallbackFileName = `${cleanBaseName}_${timestamp}_${randomStr}${ext}`;
                const fallbackPath = path.join(outputDir, fallbackFileName);
                fs.copyFileSync(image.path, fallbackPath);
                console.log('已复制原文件到:', fallbackPath);
                return generateUrlPath(fallbackPath);
            }
            throw new Error(`图片格式不支持: ${sharpError.message}`);
        }

        // 检查输出文件是否生成
        if (!fs.existsSync(outputPath)) {
            throw new Error(`输出文件未生成: ${outputPath}`);
        }

        // 生成URL路径
        const urlPath = generateUrlPath(outputPath);
        console.log('处理完成，返回URL路径:', urlPath);
        return urlPath;
    } catch (error) {
        console.error('图片处理失败:', error);
        throw error;
    }
}

/**
 * 生成URL路径
 * @param {string} outputPath - 文件系统路径
 * @returns {string} - URL路径
 */
function generateUrlPath(outputPath) {
    const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
    let relativePath;

    if (outputPath.startsWith(uploadsDir)) {
        // 如果输出目录在uploads下，直接提取相对路径
        // 注意：要确保路径包含uploads前缀
        relativePath = outputPath.substring(uploadsDir.length);
        // 修正：明确添加uploads前缀
        const urlParts = ['uploads', ...relativePath.split(path.sep).filter(Boolean)];
        const urlPath = '/' + urlParts.join('/');
        return urlPath;
    } else {
        // 否则计算相对于public目录的路径
        const publicDir = path.join(__dirname, '..', 'public');
        relativePath = path.relative(publicDir, outputPath);
        // 转换为URL格式，确保使用正斜杠
        const urlPath = '/' + relativePath.split(path.sep).filter(Boolean).join('/');
        return urlPath;
    }
}

/**
 * 处理多个图片
 * @param {Array<Object>} images - multer上传的文件对象数组
 * @param {string} outputDir - 输出目录
 * @returns {Promise<Array<string>>} - 处理后的图片URL路径数组
 */
async function processImages(images, outputDir) {
    try {
        const processedImages = [];

        for (const image of images) {
            try {
                const processedPath = await processImage(image, image.originalname, outputDir);
                processedImages.push(processedPath);
            } catch (imgError) {
                console.error('单个图片处理失败，继续处理下一张:', imgError);
                // 单个失败不影响其他图片
            }
        }

        return processedImages;
    } catch (error) {
        console.error('批量图片处理失败:', error);
        throw new Error('批量图片处理失败');
    }
}

module.exports = {
    processImage,
    processImages,
    imageConfig,
    sanitizeFilename
};
