/**
 * 图片处理工具函数
 */
const ImageUtils = {
    /**
     * 修正图片URL（与avatar.html保持一致的简单可靠逻辑
     * @param {string} url - 原始URL
     * @returns {string} - 修正后的URL
     */
    fixUrl: function(url) {
        if (!url) return '';
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }
        if (url.startsWith('/')) {
            return url;
        }
        if (url.startsWith('public/')) {
            return '/' + url.substring(7);
        }
        if (url.startsWith('uploads/')) {
            return '/' + url;
        }
        return '/' + url;
    },

    /**
     * 检查图片是否存在（通过预加载）
     * @param {string} url - 图片URL
     * @returns {Promise<boolean>} - 是否存在
     */
    checkImageExists: function(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = url;
        });
    },

    /**
     * 创建带错误处理的图片元素
     * @param {string} url - 图片URL
     * @param {object} options - 选项
     * @param {string} options.alt - 替代文本
     * @param {string} options.placeholder - 占位符图片
     * @param {string} options.className - CSS类名
     * @returns {HTMLImageElement} - 图片元素
     */
    createImageElement: function(url, options = {}) {
        const img = document.createElement('img');
        const fixedUrl = this.fixUrl(url);
        
        img.alt = options.alt || '';
        if (options.className) {
            img.className = options.className;
        }
        
        // 设置占位符
        const placeholder = options.placeholder || this.getDefaultPlaceholder();
        
        // 加载成功
        img.onload = function() {
            console.log('图片加载成功:', fixedUrl);
        };
        
        // 加载失败
        img.onerror = function() {
            console.warn('图片加载失败:', fixedUrl);
            img.src = placeholder;
            img.onerror = null; // 防止无限循环
        };
        
        img.src = fixedUrl;
        return img;
    },

    /**
     * 获取默认占位符图片
     * @returns {string} - SVG占位符
     */
    getDefaultPlaceholder: function() {
        return 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
                <rect fill="#f0f0f0" width="400" height="300"/>
                <text fill="#999" font-family="Arial" font-size="20" text-anchor="middle" x="200" y="160">
                    图片无法显示
                </text>
            </svg>
        `);
    },

    /**
     * 渲染图片到容器
     * @param {string} url - 图片URL
     * @param {HTMLElement} container - 容器元素
     * @param {object} options - 选项
     */
    renderImage: function(url, container, options = {}) {
        if (!container) return;
        
        const img = this.createImageElement(url, options);
        container.innerHTML = '';
        container.appendChild(img);
    },

    /**
     * 获取用户头像URL
     * @param {object} user - 用户对象
     * @param {string} user.avatar - 头像URL
     * @param {string} user.name - 用户名
     * @param {string} user.role - 角色
     * @param {string} user.id - 用户ID
     * @returns {string} - 头像URL
     */
    getAvatarUrl: function(user) {
        if (user && user.avatar) {
            return this.fixUrl(user.avatar);
        }
        // 生成默认头像
        return '';
    },

    /**
     * 生成默认头像SVG
     * @param {string} name - 用户名
     * @param {string} role - 角色
     * @param {number} size - 尺寸
     * @returns {string} - SVG data URL
     */
    getDefaultAvatar: function(name, role = 'student', size = 100) {
        const initial = name ? name.charAt(0) : '?';
        const colors = {
            student: { bg: '#4CAF50', text: '#ffffff' },
            teacher: { bg: '#2196F3', text: '#ffffff' },
            admin: { bg: '#FF9800', text: '#ffffff' }
        };
        const color = colors[role] || colors.student;
        
        return 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
                <rect fill="${color.bg}" width="${size}" height="${size}" rx="${size/2}"/>
                <text fill="${color.text}" font-family="Arial, sans-serif" font-size="${size/2}" text-anchor="middle" x="${size/2}" y="${size/2 + size/6}" font-weight="bold">
                    ${initial}
                </text>
            </svg>
        `);
    },

    /**
     * 获取用户头像元素
     * @param {object} user - 用户对象
     * @param {string} user.avatar - 头像URL
     * @param {string} user.name - 用户名
     * @param {string} user.role - 角色
     * @param {string} user.type - 用户类型
     * @param {object} options - 选项
     * @returns {HTMLImageElement} - 头像图片元素
     */
    getAvatarElement: function(user, options = {}) {
        const img = document.createElement('img');
        
        // 获取角色类型
        let role = 'student';
        if (user) {
            if (user.role) role = user.role;
            else if (user.type) role = user.type;
        }
        
        // 获取用户名
        const name = user && user.name ? user.name : '?';
        
        // 设置默认头像
        const defaultAvatar = this.getDefaultAvatar(name, role, 100);
        
        // 设置alt
        img.alt = options.alt || name + '的头像';
        if (options.className) {
            img.className = options.className;
        }
        
        // 设置头像样式
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '50%';
        
        // 加载成功
        img.onload = function() {
            console.log('头像加载成功');
        };
        
        // 加载失败，使用默认头像
        img.onerror = function() {
            console.warn('头像加载失败，使用默认头像');
            img.src = defaultAvatar;
            img.onerror = null;
        };
        
        // 设置头像URL
        const avatarUrl = this.getAvatarUrl(user);
        if (avatarUrl) {
            img.src = avatarUrl;
        } else {
            img.src = defaultAvatar;
        }
        
        return img;
    },

    /**
     * 获取用户头像HTML
     * @param {object} user - 用户对象
     * @param {string} user.avatar - 头像URL
     * @param {string} user.name - 用户名
     * @param {string} user.role - 角色
     * @param {string} user.type - 用户类型
     * @returns {string} - 头像HTML字符串
     */
    getAvatarHtml: function(user) {
        // 获取角色类型
        let role = 'student';
        if (user) {
            if (user.role) role = user.role;
            else if (user.type) role = user.type;
        }
        
        // 获取用户名
        const name = user && user.name ? user.name : '?';
        
        // 获取头像URL
        const avatarUrl = this.getAvatarUrl(user);
        
        // 获取默认头像
        const defaultAvatar = this.getDefaultAvatar(name, role, 100);
        
        // 返回带错误处理的img标签
        const escapedName = this.escapeHtml(name);
        const finalSrc = avatarUrl || defaultAvatar;
        
        return `<img src="${this.escapeHtml(finalSrc)}" alt="${escapedName}的头像" 
                onerror="this.onerror=null; this.src='${this.escapeHtml(defaultAvatar)}';" 
                style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
    },

    /**
     * HTML转义
     * @param {string} text - 要转义的文本
     * @returns {string} - 转义后的文本
     */
    escapeHtml: function(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// 兼容旧代码的全局函数
function fixImageUrl(url) {
    return ImageUtils.fixUrl(url);
}
