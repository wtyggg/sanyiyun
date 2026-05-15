/**
 * 会话管理模块 - 解决多标签页数据隔离问题
 */

const SessionManager = {
  // 角色常量
  ROLE_STUDENT: 'student',
  ROLE_TEACHER: 'teacher',
  ROLE_ADMIN: 'admin',
  ROLE_COMPANY: 'company',

  // 获取存储键名前缀
  getStoragePrefix: function(role) {
    return `sanyiyun_${role}_`;
  },

  // 获取当前页面的目标角色
  getPageRole: function() {
    const path = window.location.pathname;
    if (path.includes('teacher.html')) return this.ROLE_TEACHER;
    if (path.includes('teacher-messages.html')) return this.ROLE_TEACHER;
    if (path.includes('student.html')) return this.ROLE_STUDENT;
    if (path.includes('student-info.html')) return this.ROLE_STUDENT;
    if (path.includes('student-internship.html')) return this.ROLE_STUDENT;
    if (path.includes('student-upload.html')) return this.ROLE_STUDENT;
    if (path.includes('checkin.html')) return this.ROLE_STUDENT;
    if (path.includes('messages.html')) return this.ROLE_STUDENT;
    if (path.includes('admin.html')) return this.ROLE_ADMIN;
    if (path.includes('company.html')) return this.ROLE_COMPANY;
    return null;
  },

  // 存储用户会话数据
  setSession: function(role, token, userInfo) {
    const prefix = this.getStoragePrefix(role);
    sessionStorage.setItem(`${prefix}token`, token);
    sessionStorage.setItem(`${prefix}userInfo`, JSON.stringify(userInfo));
    sessionStorage.setItem(`${prefix}timestamp`, Date.now().toString());
    this.rememberUserAvatar(userInfo);
  },

  // 获取用户会话数据
  getSession: function(role) {
    const prefix = this.getStoragePrefix(role);
    const token = sessionStorage.getItem(`${prefix}token`);
    const userInfoStr = sessionStorage.getItem(`${prefix}userInfo`);
    
    if (!token || !userInfoStr) return null;
    
    return {
      token: token,
      userInfo: JSON.parse(userInfoStr)
    };
  },

  // 清除用户会话
  clearSession: function(role) {
    const prefix = this.getStoragePrefix(role);
    sessionStorage.removeItem(`${prefix}token`);
    sessionStorage.removeItem(`${prefix}userInfo`);
    sessionStorage.removeItem(`${prefix}timestamp`);
  },

  // 验证当前页面会话
  validatePageSession: function() {
    const pageRole = this.getPageRole();
    if (!pageRole) return false;

    const session = this.getSession(pageRole);
    if (!session) {
      // 没有会话，跳转到登录页
      window.location.href = 'login.html';
      return false;
    }

    // 验证用户角色是否匹配
    if (session.userInfo.role !== pageRole) {
      console.warn(`角色不匹配: 需要${pageRole}, 实际${session.userInfo.role}`);
      this.clearSession(pageRole);
      window.location.href = 'login.html';
      return false;
    }

    return true;
  },

  // 获取当前页面的 token
  getToken: function() {
    const pageRole = this.getPageRole();
    if (!pageRole) return null;
    const session = this.getSession(pageRole);
    return session ? session.token : null;
  },

  // 获取当前页面的用户信息
  getUserInfo: function() {
    const pageRole = this.getPageRole();
    if (!pageRole) return null;
    const session = this.getSession(pageRole);
    return session ? session.userInfo : null;
  },

  // 登出当前用户
  logout: function() {
    const pageRole = this.getPageRole();
    if (pageRole) {
      this.clearSession(pageRole);
    }
    window.location.href = 'login.html';
  },

  // 初始化 storage 事件监听 - 禁用强制刷新，避免多账号冲突
  initStorageListener: function() {
    // 暂时禁用storage事件监听，避免多账号登录时互相干扰
    // const pageRole = this.getPageRole();
    // if (!pageRole) return;

    // window.addEventListener('storage', (e) => {
    //   // 只处理相关角色的存储变化
    //   const prefix = this.getStoragePrefix(pageRole);
    //   
    //   if (e.key && e.key.startsWith(prefix)) {
    //     if (!e.newValue) {
    //       // 数据被清除，跳转到登录页
    //       window.location.href = 'login.html';
    //     } else if (e.key === `${prefix}token` || e.key === `${prefix}userInfo`) {
    //       // 数据变化，刷新页面
    //       window.location.reload();
    //     }
    //   }
    // });
  },

  // 初始化会话管理
  init: function() {
    // 初始化 storage 监听
    this.initStorageListener();
    
    // 验证会话
    return this.validatePageSession();
  },
  
  // 获取任意角色的token（用于头像页面等通用页面）
  getAnyToken: function() {
    const roles = [this.ROLE_STUDENT, this.ROLE_TEACHER, this.ROLE_ADMIN, this.ROLE_COMPANY];
    for (const role of roles) {
      const prefix = this.getStoragePrefix(role);
      const token = sessionStorage.getItem(`${prefix}token`);
      if (token) {
        return token;
      }
    }
    return null;
  },
  
  // 获取任意角色的userInfo（用于头像页面等通用页面）
  getAnyUserInfo: function() {
    const roles = [this.ROLE_STUDENT, this.ROLE_TEACHER, this.ROLE_ADMIN, this.ROLE_COMPANY];
    for (const role of roles) {
      const prefix = this.getStoragePrefix(role);
      const userInfoStr = sessionStorage.getItem(`${prefix}userInfo`);
      if (userInfoStr) {
        try {
          return JSON.parse(userInfoStr);
        } catch {
          continue;
        }
      }
    }
    return null;
  },
  
  // 更新任意角色的头像
  updateAvatar: function(newAvatar) {
    const userInfo = this.getAnyUserInfo();
    console.log('更新用户头像，用户信息:', userInfo);
    console.log('新头像:', newAvatar);
    
    if (userInfo) {
      userInfo.avatar = newAvatar;
      const prefix = this.getStoragePrefix(userInfo.role);
      sessionStorage.setItem(`${prefix}userInfo`, JSON.stringify(userInfo));
      
      // 同时更新旧的存储格式以兼容
      localStorage.setItem('user', JSON.stringify(userInfo));
      
      console.log('用户信息已更新到sessionStorage');
      this.rememberUserAvatar(userInfo, newAvatar);
    }
  },

  getAvatarRegistry: function() {
    try {
      const raw = localStorage.getItem('sanyiyun_avatar_registry');
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  },

  saveAvatarRegistry: function(registry) {
    try {
      localStorage.setItem('sanyiyun_avatar_registry', JSON.stringify(registry));
    } catch (e) {
      console.warn('保存头像索引失败:', e);
    }
  },

  getUserAvatarKeys: function(userInfo) {
    if (!userInfo) return [];
    const keys = [];
    const add = (prefix, value) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        keys.push(`${prefix}:${String(value)}`);
      }
    };

    add('userId', userInfo.userId);
    add('id', userInfo.id);
    add('phone', userInfo.phone);
    add('studentId', userInfo.studentId);
    add('teacherId', userInfo.teacherId);
    add('adminId', userInfo.adminId);
    add('rolePhone', userInfo.role && userInfo.phone ? `${userInfo.role}:${userInfo.phone}` : null);
    return [...new Set(keys)];
  },

  rememberUserAvatar: function(userInfo, avatar) {
    const finalAvatar = avatar !== undefined ? avatar : userInfo && userInfo.avatar;
    if (!userInfo || !finalAvatar) return;

    const registry = this.getAvatarRegistry();
    const record = {
      avatar: finalAvatar,
      name: userInfo.name || '',
      role: userInfo.role || '',
      updatedAt: Date.now()
    };

    this.getUserAvatarKeys(userInfo).forEach(key => {
      registry[key] = record;
    });

    this.saveAvatarRegistry(registry);
  },

  resolveUserAvatar: function(userInfo) {
    if (!userInfo) return '';

    const registry = this.getAvatarRegistry();
    const keys = this.getUserAvatarKeys(userInfo);
    for (const key of keys) {
      if (registry[key] && registry[key].avatar) {
        return registry[key].avatar;
      }
    }

    return userInfo.avatar || '';
  }
};

// 导出供其他模块使用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SessionManager;
}
