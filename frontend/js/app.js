/**
 * 银发时光 - 老年人专属博客应用
 * 主应用程序逻辑
 */

// 全局配置
const APP_CONFIG = {
    API_BASE_URL: '/api',
    WECHAT_APPID: 'your_appid', // 替换为你的微信公众号AppID
    WECHAT_REDIRECT_URI: encodeURIComponent(window.location.origin + '/callback'),
    DEFAULT_PAGE_SIZE: 10,
    UPLOAD_MAX_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
};

// 应用状态
const AppState = {
    currentPage: 'home',
    currentUser: null,
    articles: [],
    albums: [],
    isLoggedIn: false,
    fontSize: 'medium',
    themeColor: 'blue'
};

// 页面切换
function showPage(pageName) {
    // 隐藏所有页面
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // 显示目标页面
    const targetPage = document.getElementById(pageName + 'Page');
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // 更新导航状态
    document.querySelectorAll('.nav a').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === pageName) {
            link.classList.add('active');
        }
    });
    
    // 更新当前页面状态
    AppState.currentPage = pageName;
    
    // 页面特定初始化
    switch (pageName) {
        case 'home':
            loadArticles();
            break;
        case 'write':
            initEditor();
            break;
        case 'albums':
            loadAlbums();
            break;
        case 'profile':
            loadProfile();
            break;
    }
    
    // 滚动到页面顶部
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 初始化应用
function initApp() {
    // 检查登录状态
    checkLoginStatus();
    
    // 初始化页面导航
    initNavigation();
    
    // 初始化事件监听器
    initEventListeners();
    
    // 加载用户设置
    loadUserSettings();
    
    // 初始化微信分享
    initWechatShare();
    
    console.log('银发时光应用初始化完成');
}

// 检查登录状态
function checkLoginStatus() {
    const userData = localStorage.getItem('userData');
    if (userData) {
        try {
            AppState.currentUser = JSON.parse(userData);
            AppState.isLoggedIn = true;
            updateUIForLoggedInUser();
        } catch (e) {
            console.error('解析用户数据失败:', e);
            localStorage.removeItem('userData');
        }
    }
}

// 更新UI显示已登录用户
function updateUIForLoggedInUser() {
    const loginBtn = document.getElementById('loginBtn');
    const userAvatar = document.getElementById('userAvatar');
    
    if (loginBtn && userAvatar) {
        loginBtn.classList.add('hidden');
        userAvatar.classList.remove('hidden');
        
        // 更新用户信息
        const username = userAvatar.querySelector('.username');
        const avatarImg = userAvatar.querySelector('img');
        
        if (username && AppState.currentUser.nickname) {
            username.textContent = AppState.currentUser.nickname;
        }
        
        if (avatarImg && AppState.currentUser.avatar) {
            avatarImg.src = AppState.currentUser.avatar;
        }
    }
}

// 初始化导航
function initNavigation() {
    // 主导航链接
    document.querySelectorAll('.nav a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const pageName = this.getAttribute('data-page');
            showPage(pageName);
        });
    });
    
    // 移动端菜单切换
    const menuToggle = document.getElementById('menuToggle');
    const nav = document.querySelector('.nav');
    
    if (menuToggle && nav) {
        menuToggle.addEventListener('click', function() {
            nav.classList.toggle('active');
        });
    }
    
    // 分类标签点击
    document.querySelectorAll('.category-tags .tag').forEach(tag => {
        tag.addEventListener('click', function() {
            // 更新活动状态
            document.querySelectorAll('.category-tags .tag').forEach(t => {
                t.classList.remove('active');
            });
            this.classList.add('active');
            
            // 筛选文章
            const category = this.getAttribute('data-category');
            filterArticles(category);
        });
    });
    
    // 个人中心标签页
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            // 更新标签状态
            document.querySelectorAll('.tab-btn').forEach(t => {
                t.classList.remove('active');
            });
            this.classList.add('active');
            
            // 更新内容显示
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(tabId).classList.add('active');
        });
    });
}

// 初始化事件监听器
function initEventListeners() {
    // 登录按钮
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        loginBtn.addEventListener('click', showLoginModal);
    }
    
    // 写文章页面按钮
    const saveDraftBtn = document.getElementById('saveDraftBtn');
    const publishBtn = document.getElementById('publishBtn');
    
    if (saveDraftBtn) {
        saveDraftBtn.addEventListener('click', saveDraft);
    }
    
    if (publishBtn) {
        publishBtn.addEventListener('click', publishArticle);
    }
    
    // 图片上传
    const coverUpload = document.getElementById('coverUpload');
    if (coverUpload) {
        coverUpload.addEventListener('click', function() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.onchange = handleImageUpload;
            input.click();
        });
    }
    
    // 付费内容开关
    const isPaidCheckbox = document.getElementById('isPaid');
    if (isPaidCheckbox) {
        isPaidCheckbox.addEventListener('change', function() {
            const priceSetting = document.getElementById('priceSetting');
            if (priceSetting) {
                priceSetting.style.display = this.checked ? 'block' : 'none';
            }
        });
    }
    
    // 分享按钮
    document.querySelectorAll('.btn-share').forEach(btn => {
        btn.addEventListener('click', function() {
            showShareModal();
        });
    });
    
    // 点赞按钮
    document.querySelectorAll('.btn-like').forEach(btn => {
        btn.addEventListener('click', function() {
            handleLike(this);
        });
    });
    
    // 加载更多按钮
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', loadMoreArticles);
    }
    
    // 字体大小控制
    document.querySelectorAll('.btn-font-size').forEach(btn => {
        btn.addEventListener('click', function() {
            const size = this.getAttribute('data-size');
            changeFontSize(size);
        });
    });
    
    // 主题颜色选择
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const color = this.getAttribute('data-color');
            changeThemeColor(color);
        });
    });
    
    // 模态框关闭
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            this.closest('.modal').classList.remove('active');
        });
    });
    
    // 点击模态框外部关闭
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
            }
        });
    });
    
    // 分享选项点击
    document.querySelectorAll('.share-option').forEach(option => {
        option.addEventListener('click', function() {
            const shareType = this.getAttribute('data-type');
            handleShare(shareType);
        });
    });
    
    // 创建相册按钮
    const createAlbumBtn = document.getElementById('createAlbumBtn');
    if (createAlbumBtn) {
        createAlbumBtn.addEventListener('click', createNewAlbum);
    }
    
    // 上传照片按钮
    const uploadPhotosBtn = document.getElementById('uploadPhotosBtn');
    if (uploadPhotosBtn) {
        uploadPhotosBtn.addEventListener('click', uploadPhotos);
    }
}

// 加载文章列表
async function loadArticles(page = 1, category = 'all') {
    try {
        // 显示加载状态
        const articlesGrid = document.querySelector('.articles-grid');
        if (articlesGrid && page === 1) {
            articlesGrid.innerHTML = '<div class="loading">加载中...</div>';
        }
        
        // 模拟API调用
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/articles?page=${page}&category=${category}`);
        const data = await response.json();
        
        if (data.success) {
            if (page === 1) {
                AppState.articles = data.articles;
                renderArticles(data.articles);
            } else {
                AppState.articles = [...AppState.articles, ...data.articles];
                appendArticles(data.articles);
            }
            
            // 更新加载更多按钮状态
            const loadMoreBtn = document.getElementById('loadMoreBtn');
            if (loadMoreBtn) {
                loadMoreBtn.style.display = data.hasMore ? 'block' : 'none';
            }
        }
    } catch (error) {
        console.error('加载文章失败:', error);
        showError('加载文章失败，请稍后重试');
    }
}

// 渲染文章列表
function renderArticles(articles) {
    const articlesGrid = document.querySelector('.articles-grid');
    if (!articlesGrid) return;
    
    if (articles.length === 0) {
        articlesGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-newspaper"></i>
                <h3>暂无文章</h3>
                <p>快来写第一篇文章吧！</p>
                <button class="btn btn-primary" onclick="showPage('write')">
                    <i class="fas fa-pen"></i> 开始写作
                </button>
            </div>
        `;
        return;
    }
    
    articlesGrid.innerHTML = articles.map(article => createArticleCard(article)).join('');
    
    // 重新绑定事件
    bindArticleEvents();
}

// 追加文章列表
function appendArticles(articles) {
    const articlesGrid = document.querySelector('.articles-grid');
    if (!articlesGrid) return;
    
    const newArticlesHtml = articles.map(article => createArticleCard(article)).join('');
    articlesGrid.insertAdjacentHTML('beforeend', newArticlesHtml);
    
    // 重新绑定事件
    bindArticleEvents();
}

// 创建文章卡片HTML
function createArticleCard(article) {
    const categoryNames = {
        'life': '生活记录',
        'food': '美食分享',
        'travel': '旅行见闻',
        'health': '健康养生',
        'memory': '回忆录',
        'hobby': '兴趣爱好'
    };
    
    const categoryName = categoryNames[article.category] || '未分类';
    const excerpt = article.content.replace(/<[^>]*>/g, '').substring(0, 100) + '...';
    
    return `
        <div class="article-card" data-category="${article.category}" data-id="${article.id}">
            <div class="article-image">
                <img src="${article.coverImage || 'assets/images/default-cover.jpg'}" alt="${article.title}" loading="lazy">
                <span class="category">${categoryName}</span>
            </div>
            <div class="article-content">
                <h3><a href="#" onclick="viewArticle('${article.id}')">${article.title}</a></h3>
                <p class="excerpt">${excerpt}</p>
                <div class="article-meta">
                    <span class="author"><i class="fas fa-user"></i> ${article.author}</span>
                    <span class="date"><i class="fas fa-calendar"></i> ${formatDate(article.createdAt)}</span>
                    <span class="views"><i class="fas fa-eye"></i> ${formatNumber(article.views)}</span>
                </div>
                <div class="article-actions">
                    <button class="btn-like" data-id="${article.id}"><i class="fas fa-heart"></i> ${formatNumber(article.likes)}</button>
                    <button class="btn-comment" data-id="${article.id}"><i class="fas fa-comment"></i> ${formatNumber(article.comments)}</button>
                    <button class="btn-share" data-id="${article.id}"><i class="fas fa-share"></i> 分享</button>
                </div>
            </div>
        </div>
    `;
}

// 绑定文章事件
function bindArticleEvents() {
    // 点赞按钮
    document.querySelectorAll('.btn-like').forEach(btn => {
        btn.addEventListener('click', function() {
            handleLike(this);
        });
    });
    
    // 分享按钮
    document.querySelectorAll('.btn-share').forEach(btn => {
        btn.addEventListener('click', function() {
            showShareModal();
        });
    });
}

// 筛选文章
function filterArticles(category) {
    const articles = document.querySelectorAll('.article-card');
    
    articles.forEach(article => {
        if (category === 'all' || article.getAttribute('data-category') === category) {
            article.style.display = 'block';
        } else {
            article.style.display = 'none';
        }
    });
}

// 加载更多文章
function loadMoreArticles() {
    const currentPage = Math.ceil(AppState.articles.length / APP_CONFIG.DEFAULT_PAGE_SIZE) + 1;
    const activeCategory = document.querySelector('.category-tags .tag.active');
    const category = activeCategory ? activeCategory.getAttribute('data-category') : 'all';
    
    loadArticles(currentPage, category);
}

// 查看文章详情
function viewArticle(articleId) {
    // 这里可以跳转到文章详情页面
    console.log('查看文章:', articleId);
    // window.location.href = `/article/${articleId}`;
}

// 处理点赞
function handleLike(button) {
    if (!AppState.isLoggedIn) {
        showLoginModal();
        return;
    }
    
    const articleId = button.getAttribute('data-id');
    const likeCount = button.querySelector('i').nextSibling;
    
    // 模拟点赞
    button.classList.add('liked');
    const currentCount = parseInt(likeCount.textContent.replace(/,/g, ''));
    likeCount.textContent = formatNumber(currentCount + 1);
    
    // 发送点赞请求
    fetch(`${APP_CONFIG.API_BASE_URL}/articles/${articleId}/like`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        }
    }).catch(error => {
        console.error('点赞失败:', error);
        // 恢复原状态
        button.classList.remove('liked');
        likeCount.textContent = formatNumber(currentCount);
    });
}

// 显示登录模态框
function showLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.classList.add('active');
        generateWechatQRCode();
    }
}

// 生成微信登录二维码
function generateWechatQRCode() {
    // 这里应该调用微信接口生成二维码
    // 示例：使用微信网页授权
    const authUrl = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${APP_CONFIG.WECHAT_APPID}&redirect_uri=${APP_CONFIG.WECHAT_REDIRECT_URI}&response_type=code&scope=snsapi_userinfo&state=STATE#wechat_redirect`;
    
    // 实际项目中，这里应该显示二维码图片
    console.log('微信授权URL:', authUrl);
}

// 显示分享模态框
function showShareModal() {
    const modal = document.getElementById('shareModal');
    if (modal) {
        modal.classList.add('active');
    }
}

// 处理分享
function handleShare(shareType) {
    const shareData = {
        title: '银发时光 - 老年人专属博客',
        desc: '记录生活点滴，分享人生智慧',
        link: window.location.href,
        imgUrl: window.location.origin + '/assets/images/share.jpg'
    };
    
    switch (shareType) {
        case 'wechat':
            shareToWechat(shareData);
            break;
        case 'moments':
            shareToMoments(shareData);
            break;
        case 'qq':
            shareToQQ(shareData);
            break;
        case 'weibo':
            shareToWeibo(shareData);
            break;
        case 'link':
            copyToClipboard(shareData.link);
            break;
    }
    
    // 关闭模态框
    document.getElementById('shareModal').classList.remove('active');
}

// 分享到微信好友
function shareToWechat(data) {
    if (typeof wx !== 'undefined') {
        wx.ready(function() {
            wx.updateAppMessageShareData({
                title: data.title,
                desc: data.desc,
                link: data.link,
                imgUrl: data.imgUrl,
                success: function() {
                    showSuccess('已分享给微信好友');
                }
            });
        });
    } else {
        showError('微信分享功能需要在微信浏览器中使用');
    }
}

// 分享到朋友圈
function shareToMoments(data) {
    if (typeof wx !== 'undefined') {
        wx.ready(function() {
            wx.updateTimelineShareData({
                title: data.title,
                link: data.link,
                imgUrl: data.imgUrl,
                success: function() {
                    showSuccess('已分享到朋友圈');
                }
            });
        });
    } else {
        showError('朋友圈分享功能需要在微信浏览器中使用');
    }
}

// 分享到QQ
function shareToQQ(data) {
    // QQ分享实现
    const qqShareUrl = `https://connect.qq.com/widget/shareqq/index.html?url=${encodeURIComponent(data.link)}&title=${encodeURIComponent(data.title)}&desc=${encodeURIComponent(data.desc)}&pics=${encodeURIComponent(data.imgUrl)}`;
    window.open(qqShareUrl, '_blank');
}

// 分享到微博
function shareToWeibo(data) {
    const weiboShareUrl = `https://service.weibo.com/share/share.php?url=${encodeURIComponent(data.link)}&title=${encodeURIComponent(data.title)}&pic=${encodeURIComponent(data.imgUrl)}`;
    window.open(weiboShareUrl, '_blank');
}

// 复制到剪贴板
function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            showSuccess('链接已复制到剪贴板');
        }).catch(() => {
            fallbackCopyToClipboard(text);
        });
    } else {
        fallbackCopyToClipboard(text);
    }
}

// 备用复制方法
function fallbackCopyToClipboard(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        document.execCommand('copy');
        showSuccess('链接已复制到剪贴板');
    } catch (err) {
        showError('复制失败，请手动复制链接');
    }
    
    document.body.removeChild(textArea);
}

// 初始化编辑器
function initEditor() {
    // 这里可以初始化富文本编辑器
    // 简单实现：使用textarea
    const contentTextarea = document.getElementById('articleContent');
    if (contentTextarea) {
        contentTextarea.addEventListener('input', function() {
            updateSharePreview();
        });
    }
    
    const titleInput = document.getElementById('articleTitle');
    if (titleInput) {
        titleInput.addEventListener('input', function() {
            updateSharePreview();
        });
    }
}

// 更新分享预览
function updateSharePreview() {
    const title = document.getElementById('articleTitle').value || '文章标题将显示在这里';
    const content = document.getElementById('articleContent').value || '文章摘要将显示在这里...';
    
    const shareTitle = document.getElementById('shareTitle');
    const shareDesc = document.getElementById('shareDesc');
    
    if (shareTitle) {
        shareTitle.textContent = title;
    }
    
    if (shareDesc) {
        shareDesc.textContent = content.substring(0, 50) + '...';
    }
}

// 保存草稿
function saveDraft() {
    const title = document.getElementById('articleTitle').value;
    const content = document.getElementById('articleContent').value;
    const category = document.getElementById('articleCategory').value;
    
    if (!title.trim()) {
        showError('请输入文章标题');
        return;
    }
    
    const draft = {
        id: 'draft_' + Date.now(),
        title: title,
        content: content,
        category: category,
        createdAt: new Date().toISOString(),
        status: 'draft'
    };
    
    // 保存到本地存储
    let drafts = JSON.parse(localStorage.getItem('drafts') || '[]');
    drafts.push(draft);
    localStorage.setItem('drafts', JSON.stringify(drafts));
    
    showSuccess('草稿已保存');
}

// 发布文章
async function publishArticle() {
    if (!AppState.isLoggedIn) {
        showLoginModal();
        return;
    }
    
    const title = document.getElementById('articleTitle').value;
    const content = document.getElementById('articleContent').value;
    const category = document.getElementById('articleCategory').value;
    const isPublic = document.getElementById('isPublic').checked;
    const isPaid = document.getElementById('isPaid').checked;
    const price = document.getElementById('articlePrice').value;
    
    // 验证
    if (!title.trim()) {
        showError('请输入文章标题');
        return;
    }
    
    if (!content.trim()) {
        showError('请输入文章内容');
        return;
    }
    
    if (!category) {
        showError('请选择文章分类');
        return;
    }
    
    // 准备文章数据
    const articleData = {
        title: title,
        content: content,
        category: category,
        isPublic: isPublic,
        isPaid: isPaid,
        price: isPaid ? parseFloat(price) : 0,
        authorId: AppState.currentUser.id,
        author: AppState.currentUser.nickname,
        createdAt: new Date().toISOString(),
        status: 'published'
    };
    
    try {
        // 显示发布中状态
        const publishBtn = document.getElementById('publishBtn');
        publishBtn.disabled = true;
        publishBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 发布中...';
        
        // 发送到服务器
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/articles`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(articleData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccess('文章发布成功！');
            
            // 清空表单
            document.getElementById('articleTitle').value = '';
            document.getElementById('articleContent').value = '';
            document.getElementById('articleCategory').value = '';
            
            // 跳转到首页
            setTimeout(() => {
                showPage('home');
            }, 1500);
        } else {
            showError(result.message || '发布失败，请稍后重试');
        }
    } catch (error) {
        console.error('发布文章失败:', error);
        showError('发布失败，请检查网络连接');
    } finally {
        // 恢复按钮状态
        const publishBtn = document.getElementById('publishBtn');
        publishBtn.disabled = false;
        publishBtn.innerHTML = '<i class="fas fa-paper-plane"></i> 发布文章';
    }
}

// 处理图片上传
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // 检查文件类型
    if (!APP_CONFIG.ALLOWED_IMAGE_TYPES.includes(file.type)) {
        showError('请上传 JPG、PNG、GIF 或 WebP 格式的图片');
        return;
    }
    
    // 检查文件大小
    if (file.size > APP_CONFIG.UPLOAD_MAX_SIZE) {
        showError('图片大小不能超过 5MB');
        return;
    }
    
    // 预览图片
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('coverPreview');
        const uploadArea = document.getElementById('coverUpload');
        
        if (preview && uploadArea) {
            preview.querySelector('img').src = e.target.result;
            preview.style.display = 'block';
            uploadArea.style.display = 'none';
        }
    };
    reader.readAsDataURL(file);
    
    // 上传图片
    uploadImage(file);
}

// 上传图片到服务器
async function uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    
    try {
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            // 保存图片URL
            window.articleCoverImage = result.url;
            showSuccess('图片上传成功');
        } else {
            showError(result.message || '图片上传失败');
        }
    } catch (error) {
        console.error('图片上传失败:', error);
        showError('图片上传失败，请检查网络连接');
    }
}

// 加载相册
async function loadAlbums() {
    try {
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/albums`);
        const data = await response.json();
        
        if (data.success) {
            AppState.albums = data.albums;
            renderAlbums(data.albums);
        }
    } catch (error) {
        console.error('加载相册失败:', error);
    }
}

// 渲染相册列表
function renderAlbums(albums) {
    const albumsGrid = document.querySelector('.albums-grid');
    if (!albumsGrid) return;
    
    if (albums.length === 0) {
        albumsGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-images"></i>
                <h3>暂无相册</h3>
                <p>创建您的第一个相册吧！</p>
                <button class="btn btn-primary" onclick="createNewAlbum()">
                    <i class="fas fa-plus"></i> 创建相册
                </button>
            </div>
        `;
        return;
    }
    
    albumsGrid.innerHTML = albums.map(album => `
        <div class="album-card" data-id="${album.id}">
            <div class="album-cover">
                <img src="${album.coverImage || 'assets/images/default-album.jpg'}" alt="${album.name}" loading="lazy">
                <span class="photo-count">${album.photoCount}张</span>
            </div>
            <div class="album-info">
                <h3>${album.name}</h3>
                <p>${album.description || '暂无描述'}</p>
                <span class="album-date">${formatDate(album.createdAt)}</span>
            </div>
        </div>
    `).join('');
}

// 创建新相册
function createNewAlbum() {
    const albumName = prompt('请输入相册名称：');
    if (!albumName) return;
    
    const albumDescription = prompt('请输入相册描述（可选）：');
    
    // 创建相册
    fetch(`${APP_CONFIG.API_BASE_URL}/albums`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            name: albumName,
            description: albumDescription
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showSuccess('相册创建成功');
            loadAlbums(); // 重新加载相册列表
        } else {
            showError(data.message || '创建相册失败');
        }
    })
    .catch(error => {
        console.error('创建相册失败:', error);
        showError('创建相册失败，请检查网络连接');
    });
}

// 上传照片
function uploadPhotos() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = function(e) {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        
        // 检查文件数量
        if (files.length > 20) {
            showError('一次最多上传20张照片');
            return;
        }
        
        // 逐个上传
        files.forEach(file => {
            if (file.size > APP_CONFIG.UPLOAD_MAX_SIZE) {
                showError(`文件 ${file.name} 太大，不能超过 5MB`);
                return;
            }
            
            uploadImage(file);
        });
    };
    input.click();
}

// 加载个人资料
function loadProfile() {
    if (!AppState.isLoggedIn) {
        showLoginModal();
        return;
    }
    
    // 更新个人资料显示
    const profileName = document.getElementById('profileName');
    const profileBio = document.getElementById('profileBio');
    
    if (profileName && AppState.currentUser.nickname) {
        profileName.textContent = AppState.currentUser.nickname;
    }
    
    if (profileBio && AppState.currentUser.bio) {
        profileBio.textContent = AppState.currentUser.bio;
    }
    
    // 加载收入数据
    loadIncomeData();
}

// 加载收入数据
async function loadIncomeData() {
    try {
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/income`);
        const data = await response.json();
        
        if (data.success) {
            renderIncomeData(data.income);
        }
    } catch (error) {
        console.error('加载收入数据失败:', error);
    }
}

// 渲染收入数据
function renderIncomeData(income) {
    // 更新收入卡片
    const incomeCards = document.querySelectorAll('.income-card');
    if (incomeCards.length >= 3) {
        incomeCards[0].querySelector('.income-amount').textContent = `¥ ${income.monthly.toFixed(2)}`;
        incomeCards[1].querySelector('.income-amount').textContent = `¥ ${income.total.toFixed(2)}`;
        incomeCards[2].querySelector('.income-amount').textContent = `¥ ${income.withdrawable.toFixed(2)}`;
    }
    
    // 渲染收入图表
    renderIncomeChart(income.history);
}

// 渲染收入图表
function renderIncomeChart(history) {
    const canvas = document.getElementById('incomeChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // 简单图表实现
    const width = canvas.width = canvas.parentElement.offsetWidth;
    const height = canvas.height = 250;
    
    // 清空画布
    ctx.clearRect(0, 0, width, height);
    
    if (!history || history.length === 0) {
        ctx.fillStyle = '#666';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂无收入数据', width / 2, height / 2);
        return;
    }
    
    // 计算数据范围
    const maxIncome = Math.max(...history.map(h => h.amount));
    const minIncome = Math.min(...history.map(h => h.amount));
    const range = maxIncome - minIncome || 1;
    
    // 绘制图表
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    
    // 绘制网格线
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 1;
    
    for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }
    
    // 绘制数据线
    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    history.forEach((item, index) => {
        const x = padding + (chartWidth / (history.length - 1)) * index;
        const y = padding + chartHeight - ((item.amount - minIncome) / range) * chartHeight;
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
    
    // 绘制数据点
    ctx.fillStyle = '#3498db';
    
    history.forEach((item, index) => {
        const x = padding + (chartWidth / (history.length - 1)) * index;
        const y = padding + chartHeight - ((item.amount - minIncome) / range) * chartHeight;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // 绘制标签
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    
    history.forEach((item, index) => {
        const x = padding + (chartWidth / (history.length - 1)) * index;
        ctx.fillText(item.date, x, height - 10);
    });
}

// 更改字体大小
function changeFontSize(size) {
    const root = document.documentElement;
    
    switch (size) {
        case 'small':
            root.style.setProperty('--font-size-small', '14px');
            root.style.setProperty('--font-size-medium', '16px');
            root.style.setProperty('--font-size-large', '18px');
            root.style.setProperty('--font-size-xlarge', '20px');
            root.style.setProperty('--font-size-xxlarge', '24px');
            break;
        case 'medium':
            root.style.setProperty('--font-size-small', '16px');
            root.style.setProperty('--font-size-medium', '18px');
            root.style.setProperty('--font-size-large', '20px');
            root.style.setProperty('--font-size-xlarge', '24px');
            root.style.setProperty('--font-size-xxlarge', '28px');
            break;
        case 'large':
            root.style.setProperty('--font-size-small', '18px');
            root.style.setProperty('--font-size-medium', '20px');
            root.style.setProperty('--font-size-large', '22px');
            root.style.setProperty('--font-size-xlarge', '26px');
            root.style.setProperty('--font-size-xxlarge', '30px');
            break;
        case 'xlarge':
            root.style.setProperty('--font-size-small', '20px');
            root.style.setProperty('--font-size-medium', '22px');
            root.style.setProperty('--font-size-large', '24px');
            root.style.setProperty('--font-size-xlarge', '28px');
            root.style.setProperty('--font-size-xxlarge', '32px');
            break;
    }
    
    // 更新按钮状态
    document.querySelectorAll('.btn-font-size').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-size') === size) {
            btn.classList.add('active');
        }
    });
    
    // 保存设置
    AppState.fontSize = size;
    localStorage.setItem('fontSize', size);
}

// 更改主题颜色
function changeThemeColor(color) {
    const root = document.documentElement;
    
    const colors = {
        'blue': '#3498db',
        'green': '#2ecc71',
        'red': '#e74c3c',
        'purple': '#9b59b6'
    };
    
    if (colors[color]) {
        root.style.setProperty('--primary-color', colors[color]);
        
        // 更新按钮状态
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-color') === color) {
                btn.classList.add('active');
            }
        });
        
        // 保存设置
        AppState.themeColor = color;
        localStorage.setItem('themeColor', color);
    }
}

// 加载用户设置
function loadUserSettings() {
    // 加载字体大小
    const savedFontSize = localStorage.getItem('fontSize');
    if (savedFontSize) {
        changeFontSize(savedFontSize);
    }
    
    // 加载主题颜色
    const savedThemeColor = localStorage.getItem('themeColor');
    if (savedThemeColor) {
        changeThemeColor(savedThemeColor);
    }
}

// 格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

// 格式化数字
function formatNumber(num) {
    if (num >= 10000) {
        return (num / 10000).toFixed(1) + '万';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
}

// 显示成功消息
function showSuccess(message) {
    showToast(message, 'success');
}

// 显示错误消息
function showError(message) {
    showToast(message, 'error');
}

// 显示提示消息
function showToast(message, type = 'info') {
    // 移除现有提示
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    // 创建新提示
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // 添加样式
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background-color: ${type === 'success' ? '#2ecc71' : type === 'error' ? '#e74c3c' : '#3498db'};
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 3000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    // 自动移除
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

// 添加CSS动画
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    @keyframes slideOut {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
    }
    
    .toast-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .toast-content i {
        font-size: 18px;
    }
    
    .empty-state {
        text-align: center;
        padding: 60px 20px;
        color: #666;
    }
    
    .empty-state i {
        font-size: 64px;
        color: #ddd;
        margin-bottom: 20px;
    }
    
    .empty-state h3 {
        font-size: 24px;
        margin-bottom: 10px;
        color: #333;
    }
    
    .empty-state p {
        font-size: 16px;
        margin-bottom: 20px;
    }
    
    .loading {
        text-align: center;
        padding: 40px;
        color: #666;
        font-size: 18px;
    }
    
    .liked {
        color: #e74c3c !important;
    }
`;
document.head.appendChild(style);

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', initApp);

// 导出全局函数
window.showPage = showPage;
window.viewArticle = viewArticle;
window.createNewAlbum = createNewAlbum;
window.uploadPhotos = uploadPhotos;