-- 银发时光数据库初始化脚本
-- 适用于Cloudflare D1数据库

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    password_hash TEXT,
    openid TEXT UNIQUE,
    nickname TEXT NOT NULL,
    avatar TEXT DEFAULT 'assets/images/default-avatar.png',
    bio TEXT DEFAULT '',
    font_size TEXT DEFAULT 'medium',
    theme_color TEXT DEFAULT 'blue',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 文章表
CREATE TABLE IF NOT EXISTS articles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    summary TEXT,
    category TEXT NOT NULL,
    cover_image TEXT,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    is_public INTEGER DEFAULT 1,
    is_paid INTEGER DEFAULT 0,
    price REAL DEFAULT 0,
    status TEXT DEFAULT 'published',
    views INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id)
);

-- 相册表
CREATE TABLE IF NOT EXISTS albums (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    cover_image TEXT,
    photo_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 照片表
CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY,
    album_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    url TEXT NOT NULL,
    filename TEXT,
    size INTEGER,
    width INTEGER,
    height INTEGER,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (album_id) REFERENCES albums(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 评论表
CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    article_id TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT NOT NULL,
    user_avatar TEXT,
    content TEXT NOT NULL,
    parent_id TEXT,
    status TEXT DEFAULT 'approved',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (article_id) REFERENCES articles(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (parent_id) REFERENCES comments(id)
);

-- 收入表
CREATE TABLE IF NOT EXISTS income (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL, -- 'earned', 'withdrawn', 'refunded'
    amount REAL NOT NULL,
    source TEXT, -- 'ad', 'donation', 'paid_content', 'affiliate'
    description TEXT,
    status TEXT DEFAULT 'completed', -- 'pending', 'completed', 'failed'
    reference_id TEXT, -- 关联ID（文章ID、订单ID等）
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 提现记录表
CREATE TABLE IF NOT EXISTS withdrawals (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    amount REAL NOT NULL,
    method TEXT NOT NULL, -- 'wechat', 'alipay', 'bank'
    account_info TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    transaction_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 分享统计表
CREATE TABLE IF NOT EXISTS share_analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- 'wechat', 'moments', 'qq', 'weibo', 'link'
    article_id TEXT,
    user_id TEXT,
    timestamp INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 广告展示统计表
CREATE TABLE IF NOT EXISTS ad_impressions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad_id TEXT NOT NULL,
    user_id TEXT,
    page_url TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 广告点击统计表
CREATE TABLE IF NOT EXISTS ad_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad_id TEXT NOT NULL,
    user_id TEXT,
    page_url TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 付费内容购买记录表
CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    article_id TEXT NOT NULL,
    amount REAL NOT NULL,
    payment_method TEXT, -- 'wechat', 'alipay'
    payment_id TEXT,
    status TEXT DEFAULT 'completed', -- 'pending', 'completed', 'refunded'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (article_id) REFERENCES articles(id)
);

-- 用户关注表
CREATE TABLE IF NOT EXISTS follows (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    follower_id TEXT NOT NULL,
    following_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (follower_id) REFERENCES users(id),
    FOREIGN KEY (following_id) REFERENCES users(id),
    UNIQUE(follower_id, following_id)
);

-- 消息通知表
CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL, -- 'comment', 'like', 'follow', 'system'
    title TEXT NOT NULL,
    content TEXT,
    reference_id TEXT,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_articles_author ON articles(author_id);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);
CREATE INDEX IF NOT EXISTS idx_articles_created ON articles(created_at);
CREATE INDEX IF NOT EXISTS idx_albums_user ON albums(user_id);
CREATE INDEX IF NOT EXISTS idx_photos_album ON photos(album_id);
CREATE INDEX IF NOT EXISTS idx_comments_article ON comments(article_id);
CREATE INDEX IF NOT EXISTS idx_income_user ON income(user_id);
CREATE INDEX IF NOT EXISTS idx_income_type ON income(type);
CREATE INDEX IF NOT EXISTS idx_income_created ON income(created_at);
CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_article ON purchases(article_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- 插入示例数据（可选）
-- 注意：实际部署时可能需要根据需要插入示例数据

-- 示例用户
INSERT OR IGNORE INTO users (id, email, nickname, bio) VALUES 
('user_demo', 'demo@example.com', '演示用户', '这是一个演示账号');

-- 示例文章
INSERT OR IGNORE INTO articles (id, title, content, category, author_id, author_name, summary) VALUES 
('article_demo1', '欢迎来到银发时光', '这是您的第一篇文章，开始记录生活点滴吧！', 'life', 'user_demo', '演示用户', '开始您的博客之旅'),
('article_demo2', '我的退休生活', '退休后的生活可以如此丰富多彩...', 'life', 'user_demo', '演示用户', '分享退休生活经验'),
('article_demo3', '传统美食制作', '分享几道家传的美食做法...', 'food', 'user_demo', '演示用户', '家传美食秘方');

-- 示例相册
INSERT OR IGNORE INTO albums (id, user_id, name, description) VALUES 
('album_demo', 'user_demo', '生活照片', '记录美好时光');

-- 示例收入数据
INSERT OR IGNORE INTO income (id, user_id, type, amount, source, description) VALUES 
('income_demo1', 'user_demo', 'earned', 100.50, 'ad', '广告收入'),
('income_demo2', 'user_demo', 'earned', 50.00, 'donation', '赞赏收入'),
('income_demo3', 'user_demo', 'earned', 200.00, 'paid_content', '付费内容收入');