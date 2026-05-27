# 🚀 银发时光 - 部署指南

本指南将帮助您在Cloudflare上完全免费部署银发时光博客平台。

## 📋 部署前准备

### 1. 账号准备
- [ ] GitHub账号：https://github.com
- [ ] Cloudflare账号：https://www.cloudflare.com
- [ ] 微信公众号（可选，用于微信登录和分享）

### 2. 工具准备
- [ ] 安装Node.js（v16或更高版本）：https://nodejs.org
- [ ] 安装Git：https://git-scm.com

## 🎯 一键部署（推荐）

### 步骤1：Fork仓库
1. 访问本项目GitHub页面
2. 点击右上角"Fork"按钮
3. 选择您的GitHub账号

### 步骤2：连接Cloudflare Pages
1. 登录Cloudflare控制台：https://dash.cloudflare.com
2. 在左侧菜单选择"Workers & Pages"
3. 点击"Create Application"
4. 选择"Pages"选项卡
5. 点击"Connect to Git"
6. 选择您Fork的仓库
7. 配置构建设置：
   - **项目名称**：`senior-blog`
   - **生产分支**：`main`
   - **构建命令**：留空（不需要构建）
   - **构建输出目录**：`frontend`
8. 点击"Save and Deploy"

### 步骤3：配置环境变量
1. 在Pages项目设置中，选择"Environment variables"
2. 添加以下变量：
   ```
   WECHAT_APPID=your_wechat_appid
   WECHAT_APPSECRET=your_wechat_appsecret
   JWT_SECRET=your_jwt_secret_key_at_least_32_characters_long
   ```
3. 点击"Save"

### 步骤4：创建D1数据库
1. 在Cloudflare控制台，选择"Storage & Databases" → "D1 SQL Database"
2. 点击"Create Database"
3. 数据库名称：`senior-blog-db`
4. 选择位置：自动（推荐）
5. 点击"Create"
6. 记录数据库ID（在数据库详情页面）

### 步骤5：创建R2存储桶
1. 在Cloudflare控制台，选择"Storage & Databases" → "R2 Object Storage"
2. 点击"Create bucket"
3. 存储桶名称：`senior-blog-images`
4. 位置：自动（推荐）
5. 点击"Create bucket"

### 步骤6：配置Workers
1. 在Cloudflare控制台，选择"Workers & Pages"
2. 点击"Create Application"
3. 选择"Workers"选项卡
4. 点击"Create Worker"
5. 名称：`senior-blog-api`
6. 点击"Deploy"
7. 进入Worker设置，点击"Edit code"
8. 将`workers/index.js`的内容粘贴进去
9. 点击"Save and Deploy"

### 步骤7：绑定数据库和存储
1. 在Worker设置中，选择"Settings" → "Variables"
2. 添加D1数据库绑定：
   - 变量名：`DB`
   - D1数据库：选择您创建的数据库
3. 添加R2存储桶绑定：
   - 变量名：`R2_BUCKET`
   - R2存储桶：选择您创建的存储桶
4. 添加环境变量：
   ```
   WECHAT_APPID=your_wechat_appid
   WECHAT_APPSECRET=your_wechat_appsecret
   JWT_SECRET=your_jwt_secret_key_at_least_32_characters_long
   ```
5. 点击"Save and Deploy"

### 步骤8：初始化数据库
1. 安装Wrangler CLI：
   ```bash
   npm install -g wrangler
   ```
2. 登录Cloudflare：
   ```bash
   wrangler login
   ```
3. 初始化数据库：
   ```bash
   wrangler d1 execute senior-blog-db --remote --file schema/init.sql
   ```

### 步骤9：配置自定义域名（可选）
1. 在Pages项目设置中，选择"Custom domains"
2. 点击"Set up a custom domain"
3. 输入您的域名
4. 按照提示配置DNS记录
5. 等待证书颁发（通常几分钟）

## 🔧 手动部署

### 步骤1：克隆仓库
```bash
git clone https://github.com/your-username/senior-blog-cloudflare.git
cd senior-blog-cloudflare
```

### 步骤2：安装依赖
```bash
npm install
```

### 步骤3：配置环境变量
```bash
cp .env.example .env
# 编辑.env文件，填入您的配置
```

### 步骤4：创建D1数据库
```bash
wrangler d1 create senior-blog-db
# 记录输出的数据库ID，更新wrangler.toml中的database_id
```

### 步骤5：创建R2存储桶
```bash
wrangler r2 bucket create senior-blog-images
```

### 步骤6：初始化数据库
```bash
wrangler d1 execute senior-blog-db --remote --file schema/init.sql
```

### 步骤7：设置密钥
```bash
wrangler secret put WECHAT_APPID
wrangler secret put WECHAT_APPSECRET
wrangler secret put JWT_SECRET
```

### 步骤8：部署前端
```bash
wrangler pages deploy frontend --project-name=senior-blog
```

### 步骤9：部署Workers
```bash
wrangler deploy
```

## 📱 微信配置（可选）

### 1. 注册微信公众号
1. 访问 https://mp.weixin.qq.com
2. 注册微信公众号（服务号）
3. 完成认证（需要企业资质）

### 2. 获取AppID和AppSecret
1. 登录微信公众平台
2. 进入"开发" → "基本配置"
3. 记录AppID和AppSecret

### 3. 配置网页授权
1. 进入"设置" → "公众号设置" → "功能设置"
2. 设置"网页授权域名"：`your-domain.pages.dev`

### 4. 配置JS接口安全域名
1. 进入"设置" → "公众号设置" → "功能设置"
2. 设置"JS接口安全域名"：`your-domain.pages.dev`

### 5. 配置业务域名
1. 进入"设置" → "公众号设置" → "功能设置"
2. 设置"业务域名"：`your-domain.pages.dev`

## 🔍 验证部署

### 1. 访问前端页面
- 访问：`https://senior-blog.pages.dev` 或您的自定义域名
- 检查页面是否正常显示
- 测试文章加载、分类筛选等功能

### 2. 测试API接口
- 访问：`https://senior-blog-api.your-subdomain.workers.dev/health`
- 应该返回：`{"status":"ok","timestamp":"...","service":"银发时光 API"}`

### 3. 测试微信分享
- 在微信中打开您的网站
- 测试分享到朋友圈和好友功能

### 4. 测试文件上传
- 尝试上传图片
- 检查R2存储桶中是否有文件

## 🛠️ 常见问题

### Q1: 部署失败怎么办？
A: 
1. 检查Cloudflare账号权限
2. 确认数据库ID和存储桶名称正确
3. 查看Cloudflare Workers日志
4. 检查环境变量是否设置正确

### Q2: 微信分享不生效？
A:
1. 确认在微信浏览器中测试
2. 检查微信公众号配置
3. 确认AppID和AppSecret正确
4. 检查域名是否添加到微信白名单

### Q3: 图片上传失败？
A:
1. 检查R2存储桶权限
2. 确认文件大小不超过5MB
3. 检查文件格式是否支持
4. 查看Workers日志

### Q4: 数据库连接失败？
A:
1. 检查D1数据库绑定
2. 确认数据库ID正确
3. 检查数据库是否已初始化
4. 查看Workers日志

### Q5: 如何更新代码？
A:
1. 在GitHub仓库中更新代码
2. Cloudflare Pages会自动重新部署
3. 如果更新了Workers代码，需要手动部署：
   ```bash
   wrangler deploy
   ```

## 📊 监控与维护

### 1. 查看访问统计
1. 在Cloudflare控制台，选择"Analytics & Logs"
2. 查看Pages和Workers的访问统计

### 2. 查看错误日志
1. 在Workers设置中，选择"Logs"
2. 查看实时日志和错误信息

### 3. 性能优化
1. 启用Cloudflare缓存
2. 配置页面规则
3. 优化图片大小

### 4. 安全维护
1. 定期更新依赖包
2. 监控安全公告
3. 备份数据库

## 💰 成本说明

### 免费额度
| 服务 | 免费额度 | 超出费用 |
|------|----------|----------|
| Cloudflare Pages | 无限站点、无限请求、无限带宽 | 无 |
| Cloudflare Workers | 10万次请求/天 | $0.30/百万次 |
| Cloudflare D1 | 5GB存储、500万行读取/天 | $0.75/百万行 |
| Cloudflare R2 | 10GB存储、免费出口流量 | $0.015/GB |

### 预估成本
- **月访问量1万**：完全免费
- **月访问量10万**：可能产生少量费用（$1-5）
- **月访问量100万**：需要升级套餐（$20-50）

## 🎉 部署完成

恭喜！您已成功部署银发时光博客平台。

### 下一步
1. 开始撰写第一篇文章
2. 分享给亲朋好友
3. 优化内容，吸引更多读者
4. 探索盈利模式

### 获取帮助
- 查看文档：`README.md`
- 提交Issue：GitHub仓库Issues页面
- 社区交流：GitHub Discussions

---

**祝您博客之旅愉快！** 🌟