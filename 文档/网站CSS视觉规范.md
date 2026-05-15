# 三一集团官网CSS视觉规范

## 1. 色彩系统

### 1.1 主色
| 颜色名称 | 色值 | 用途 |
|---------|------|------|
| 主色-红色 | #c6000b | 品牌标识、按钮、活动状态、重点链接 |
| 主色-红色变体 | #cc0000 | 悬停状态、强调元素 |
| 主色-红色暗版 | #e60012 | 表单按钮 |

### 1.2 辅助色
| 颜色名称 | 色值 | 用途 |
|---------|------|------|
| 白色 | #ffffff | 背景、文字、图标 |
| 黑色 | #000000 | 背景、文字、边框 |

### 1.3 中性色
| 颜色名称 | 色值 | 用途 |
|---------|------|------|
| 中性黑 | #333333 | 页脚背景、深色文本 |
| 中性灰-深 | #666666 | 次要文本、边框 |
| 中性灰-中 | #999999 | 辅助文字、占位符 |
| 中性灰-浅 | #f6f6f6 | 背景、分隔线 |
| 中性灰-透明 | rgba(255, 255, 255, 0.7) | 半透明背景 |

### 1.4 禁用色
| 颜色名称 | 色值 | 用途 |
|---------|------|------|
| 禁用灰 | #b3b3b3 | 禁用状态边框 |

## 2. 字体层级

### 2.1 标题
| 层级 | 字体大小 | 字体权重 | 行高 | 用途 |
|------|---------|---------|------|------|
| H1 | 0.49rem | 400 | - | 主标题 |
| H2 | 0.48rem | 400 | - | 页面标题 |
| H3 | 0.44rem | 400 | - | section标题 |
| H4 | 0.38rem | 400 | - | 模块标题 |
| H5 | 0.36rem | bold | - | 产品分类标题 |
| H6 | 0.18rem | 520 | - | 新闻标题 |

### 2.2 正文
| 类型 | 字体大小 | 字体权重 | 行高 | 用途 |
|------|---------|---------|------|------|
| 正文-大 | 0.16rem | 400 | 0.36rem | 正文内容 |
| 正文-标准 | 0.14rem | 400 | - | 普通文本 |

### 2.3 辅助文字
| 类型 | 字体大小 | 字体权重 | 行高 | 用途 |
|------|---------|---------|------|------|
| 辅助文字 | 0.12rem | 400 | - | 版权信息、小标签 |
| 极小文字 | 0.1rem | 400 | - | 辅助说明 |

### 2.4 字体家族
```css
font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
```

## 3. 间距与布局规范

### 3.1 间距单位
- 基础单位：0.01rem
- 常用间距：0.08rem, 0.16rem, 0.24rem, 0.32rem, 0.4rem, 0.48rem

### 3.2 布局结构
- 采用Flexbox布局
- 响应式设计，基于rem单位
- 容器宽度：100%
- 内边距：根据不同模块调整

### 3.3 模块间距
| 模块 | 间距 |
|------|------|
| 导航菜单 | 0.16rem (左右间距) |
| 产品分类 | 0.19rem (上下间距) |
| 新闻列表 | 0.41rem (行高) |
| 页脚链接 | 0.36rem (行高) |

## 4. 通用组件CSS样式

### 4.1 按钮
```css
/* 主要按钮 */
.button {
  display: inline-block;
  padding: 10px 20px;
  background: #c6000b;
  color: #fff;
  cursor: pointer;
  font-size: 0.14rem;
  border: none;
  transition: All 0.3s ease-in-out;
}

.button:hover {
  background: #ce120b;
}

/* 搜索按钮 */
.search-box-panel button {
  height: 0.44rem;
  background-color: #c6000b;
  border-radius: 0px 0.22rem 0.22rem 0px;
  color: #ffffff;
  width: 1rem;
  font-size: 0.16rem;
  border: none;
}

/* 在线商城按钮 */
.store-link {
  width: 1.14rem;
  height: 0.4rem;
  background-color: #c6000b;
  border-radius: 0.27rem;
  color: #ffffff;
  font-size: 0.14rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

### 4.2 输入框
```css
/* 搜索输入框 */
.search-box input {
  width: 100%;
  height: 0.4rem;
  background-color: #66666630;
  border-radius: 0.4rem;
  padding-left: 0.3rem;
  color: #ffffff;
  font-size: 0.14rem;
  border: 0;
  outline: none;
  padding-right: 0.3rem;
}

/* 表单输入框 */
.formItem input {
  width: 80%;
  height: 40px;
  border: 1px solid #b3b3b3;
  padding: 10px 20px;
  font-size: 0.14rem;
}

.formItem textarea {
  width: 80%;
  border: 1px solid #b3b3b3;
  padding: 10px 20px;
  line-height: 20px;
  font-size: 0.14rem;
}
```

### 4.3 卡片
```css
/* 新闻卡片 */
.home-toutiao-activity a {
  height: 100%;
  overflow: hidden;
  margin-left: 0.3rem;
  position: relative;
  background-size: cover;
  background-position: center;
  transition: All 0.3s ease-in-out;
}

/* 在线客服卡片 */
.online-server {
  position: fixed;
  right: 0.18rem;
  bottom: 10%;
  width: 0.48rem;
  background-color: #ffffff;
  border-radius: 0.24rem;
  padding-bottom: 0.05rem;
  z-index: 999;
  box-shadow: 0px 0px 16px rgba(0, 0, 0, 0.13);
  overflow: hidden;
}
```

### 4.4 导航菜单
```css
.header .menu a {
  padding-left: 0.16rem;
  color: #ffffff;
  font-size: 0.14rem;
  padding-right: 0.16rem;
  position: relative;
  transition: All 0.3s ease-in-out;
}

.header .menu a:hover {
  color: #c6000b;
  font-weight: bold;
}

.header .menu a.active::after {
  position: absolute;
  content: " ";
  bottom: 0rem;
  width: calc(100% - 0.32rem);
  left: 0.16rem;
  height: 0.02rem;
  background-color: #c6000b;
}
```

## 5. 响应式断点与布局规则

### 5.1 断点设置
| 屏幕宽度 | 字体大小 | 布局调整 |
|---------|---------|---------|
| 1280px+ | 88.8889px | 标准桌面布局 |
| 1440px+ | 100px | 标准桌面布局 |
| 1680px+ | 116.667px | 大屏幕布局 |
| 1920px+ | 133.333px | 超大屏幕布局 |
| 2560px+ | 177.778px | 超宽屏幕布局 |
| 3200px+ | 222.222px | 巨型屏幕布局 |
| 3840px+ | 266.667px | 超巨型屏幕布局 |
| 1020px- | 移动端布局 | 导航改为汉堡菜单，调整元素大小 |
| 768px- | 移动端小屏幕 | 进一步调整元素大小和布局 |

### 5.2 布局规则
- 桌面端：水平布局，多列显示
- 移动端：垂直布局，单列显示
- 导航：桌面端水平菜单，移动端汉堡菜单
- 字体大小：随屏幕宽度自动调整
- 间距：移动端增大触摸区域

## 6. 圆角、阴影、过渡动画统一规则

### 6.1 圆角
| 元素 | 圆角大小 |
|------|---------|
| 搜索输入框 | 0.4rem |
| 按钮 | 0.22rem |
| 在线商城按钮 | 0.27rem |
| 在线客服 | 0.24rem |
| 弹窗 | 5px |

### 6.2 阴影
| 元素 | 阴影效果 |
|------|---------|
| 在线客服 | box-shadow: 0px 0px 16px rgba(0, 0, 0, 0.13) |
| 头部 | box-shadow: 0rem -0.02rem 0.02rem rgba(255, 255, 255, 0.1) inset |
| 菜单 | box-shadow: 0rem 0.21rem 0.22rem rgba(0, 0, 0, 0.08), 0rem -0.03rem 0.03rem rgba(255, 255, 255, 0.1) inset |

### 6.3 过渡动画
```css
/* 通用过渡 */
.transition {
  transition: All 0.3s ease-in-out;
  -webkit-transition: All 0.3s ease-in-out;
  -moz-transition: All 0.3s ease-in-out;
  -o-transition: All 0.3s ease-in-out;
}

/* 头部过渡 */
.header {
  transition: All 0.3s ease-in-out;
  -webkit-transition: All 0.3s ease-in-out;
  -moz-transition: All 0.3s ease-in-out;
  -o-transition: All 0.3s ease-in-out;
}

/* 链接过渡 */
.footer-menu-item a {
  transition: All 0.3s ease-in-out;
  -webkit-transition: All 0.3s ease-in-out;
  -moz-transition: All 0.3s ease-in-out;
  -o-transition: All 0.3s ease-in-out;
}

/* 按钮过渡 */
.home-join-content-btn a {
  transition: All 0.3s ease-in-out;
  -webkit-transition: All 0.3s ease-in-out;
  -moz-transition: All 0.3s ease-in-out;
  -o-transition: All 0.3s ease-in-out;
}
```

## 7. 代码规范

### 7.1 命名规范
- 采用BEM命名法
- 类名使用小写字母，单词间用连字符连接
- 语义化命名，清晰表达元素用途

### 7.2 代码结构
- 按功能模块组织CSS
- 使用注释划分不同功能区域
- 遵循从上到下的布局顺序

### 7.3 性能优化
- 使用CSS变量管理颜色和尺寸
- 避免过度使用嵌套
- 合理使用继承和复用

## 8. 应用示例

### 8.1 完整页面布局
```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>三一集团</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <!-- 头部导航 -->
  <header class="header">
    <!-- 导航内容 -->
  </header>
  
  <!-- 主内容区 -->
  <main>
    <!-- 各section内容 -->
  </main>
  
  <!-- 页脚 -->
  <footer class="footer">
    <!-- 页脚内容 -->
  </footer>
</body>
</html>
```

### 8.2 组件使用示例
```html
<!-- 按钮使用 -->
<button class="button">提交</button>

<!-- 输入框使用 -->
<div class="formItem">
  <input type="text" placeholder="请输入内容">
</div>

<!-- 卡片使用 -->
<div class="card">
  <img src="image.jpg" alt="图片">
  <h3>标题</h3>
  <p>内容</p>
</div>
```

## 9. 维护与更新

- 定期审查视觉规范的执行情况
- 根据业务需求和设计趋势更新规范
- 确保所有新开发的页面和组件遵循此规范
- 建立规范更新的版本管理机制

---

本规范基于三一集团官网现有设计，旨在提供统一的视觉标准，确保网站在不同设备和场景下的一致性和专业感。