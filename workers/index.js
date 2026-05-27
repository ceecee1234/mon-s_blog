/**
 * 银发时光 - Cloudflare Workers API
 * 主入口文件
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { jwt } from 'hono/jwt';

// 创建Hono应用
const app = new Hono();

// 中间件
app.use('*', cors({
  origin: ['https://your-domain.pages.dev', 'http://localhost:3000'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// JWT中间件（用于需要认证的路由）
const jwtMiddleware = jwt({
  secret: 'your-jwt-secret' // 替换为你的JWT密钥
});

// API路由
app.get('/', (c) => {
  return c.json({
    name: '银发时光 API',
    version: '1.0.0',
    description: '老年人专属博客平台API',
    endpoints: {
      articles: '/api/articles',
      users: '/api/users',
      albums: '/api/albums',
      upload: '/api/upload',
      wechat: '/api/wechat',
      income: '/api/income'
    }
  });
});

// 文章相关API
app.get('/api/articles', async (c) => {
  try {
    const { page = 1, category = 'all', limit = 10 } = c.req.query();
    const offset = (page - 1) * limit;
    
    // 从D1数据库获取文章
    const db = c.env.DB;
    
    let query = 'SELECT * FROM articles WHERE status = "published"';
    let countQuery = 'SELECT COUNT(*) as total FROM articles WHERE status = "published"';
    const params = [];
    
    if (category && category !== 'all') {
      query += ' AND category = ?';
      countQuery += ' AND category = ?';
      params.push(category);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    
    const [articles, countResult] = await Promise.all([
      db.prepare(query).bind(...params, parseInt(limit), offset).all(),
      db.prepare(countQuery).bind(...params).first()
    ]);
    
    const total = countResult.total;
    const hasMore = offset + parseInt(limit) < total;
    
    return c.json({
      success: true,
      articles: articles.results || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        hasMore
      }
    });
  } catch (error) {
    console.error('获取文章失败:', error);
    return c.json({
      success: false,
      message: '获取文章失败',
      error: error.message
    }, 500);
  }
});

app.get('/api/articles/:id', async (c) => {
  try {
    const { id } = c.req.param();
    const db = c.env.DB;
    
    const article = await db.prepare(
      'SELECT * FROM articles WHERE id = ? AND status = "published"'
    ).bind(id).first();
    
    if (!article) {
      return c.json({
        success: false,
        message: '文章不存在'
      }, 404);
    }
    
    // 增加阅读数
    await db.prepare(
      'UPDATE articles SET views = views + 1 WHERE id = ?'
    ).bind(id).run();
    
    return c.json({
      success: true,
      article: {
        ...article,
        views: article.views + 1
      }
    });
  } catch (error) {
    console.error('获取文章详情失败:', error);
    return c.json({
      success: false,
      message: '获取文章详情失败',
      error: error.message
    }, 500);
  }
});

app.post('/api/articles', jwtMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { title, content, category, isPublic, isPaid, price } = body;
    
    // 验证必填字段
    if (!title || !content || !category) {
      return c.json({
        success: false,
        message: '标题、内容和分类为必填项'
      }, 400);
    }
    
    const db = c.env.DB;
    const user = c.get('jwtPayload');
    
    // 生成ID
    const id = 'article_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    // 插入文章
    await db.prepare(`
      INSERT INTO articles (id, title, content, category, author_id, author_name, is_public, is_paid, price, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', datetime('now'), datetime('now'))
    `).bind(
      id,
      title,
      content,
      category,
      user.id,
      user.nickname,
      isPublic ? 1 : 0,
      isPaid ? 1 : 0,
      isPaid ? price : 0
    ).run();
    
    return c.json({
      success: true,
      message: '文章发布成功',
      article: { id, title, category }
    });
  } catch (error) {
    console.error('发布文章失败:', error);
    return c.json({
      success: false,
      message: '发布文章失败',
      error: error.message
    }, 500);
  }
});

app.put('/api/articles/:id', jwtMiddleware, async (c) => {
  try {
    const { id } = c.req.param();
    const body = await c.req.json();
    const { title, content, category, isPublic, isPaid, price } = body;
    
    const db = c.env.DB;
    const user = c.get('jwtPayload');
    
    // 检查文章是否存在且属于当前用户
    const article = await db.prepare(
      'SELECT * FROM articles WHERE id = ? AND author_id = ?'
    ).bind(id, user.id).first();
    
    if (!article) {
      return c.json({
        success: false,
        message: '文章不存在或无权编辑'
      }, 404);
    }
    
    // 更新文章
    await db.prepare(`
      UPDATE articles 
      SET title = ?, content = ?, category = ?, is_public = ?, is_paid = ?, price = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(
      title || article.title,
      content || article.content,
      category || article.category,
      isPublic !== undefined ? (isPublic ? 1 : 0) : article.is_public,
      isPaid !== undefined ? (isPaid ? 1 : 0) : article.is_paid,
      isPaid ? (price || article.price) : 0,
      id
    ).run();
    
    return c.json({
      success: true,
      message: '文章更新成功'
    });
  } catch (error) {
    console.error('更新文章失败:', error);
    return c.json({
      success: false,
      message: '更新文章失败',
      error: error.message
    }, 500);
  }
});

app.delete('/api/articles/:id', jwtMiddleware, async (c) => {
  try {
    const { id } = c.req.param();
    const db = c.env.DB;
    const user = c.get('jwtPayload');
    
    // 检查文章是否存在且属于当前用户
    const article = await db.prepare(
      'SELECT * FROM articles WHERE id = ? AND author_id = ?'
    ).bind(id, user.id).first();
    
    if (!article) {
      return c.json({
        success: false,
        message: '文章不存在或无权删除'
      }, 404);
    }
    
    // 软删除文章
    await db.prepare(
      'UPDATE articles SET status = "deleted", updated_at = datetime(\'now\') WHERE id = ?'
    ).bind(id).run();
    
    return c.json({
      success: true,
      message: '文章删除成功'
    });
  } catch (error) {
    console.error('删除文章失败:', error);
    return c.json({
      success: false,
      message: '删除文章失败',
      error: error.message
    }, 500);
  }
});

app.post('/api/articles/:id/like', async (c) => {
  try {
    const { id } = c.req.param();
    const db = c.env.DB;
    
    // 增加点赞数
    await db.prepare(
      'UPDATE articles SET likes = likes + 1 WHERE id = ?'
    ).bind(id).run();
    
    return c.json({
      success: true,
      message: '点赞成功'
    });
  } catch (error) {
    console.error('点赞失败:', error);
    return c.json({
      success: false,
      message: '点赞失败',
      error: error.message
    }, 500);
  }
});

// 用户相关API
app.post('/api/users/register', async (c) => {
  try {
    const body = await c.req.json();
    const { email, password, nickname } = body;
    
    if (!email || !password || !nickname) {
      return c.json({
        success: false,
        message: '邮箱、密码和昵称为必填项'
      }, 400);
    }
    
    const db = c.env.DB;
    
    // 检查邮箱是否已注册
    const existingUser = await db.prepare(
      'SELECT id FROM users WHERE email = ?'
    ).bind(email).first();
    
    if (existingUser) {
      return c.json({
        success: false,
        message: '邮箱已注册'
      }, 400);
    }
    
    // 创建用户
    const id = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const passwordHash = await hashPassword(password);
    
    await db.prepare(`
      INSERT INTO users (id, email, password_hash, nickname, created_at, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(id, email, passwordHash, nickname).run();
    
    return c.json({
      success: true,
      message: '注册成功',
      user: { id, email, nickname }
    });
  } catch (error) {
    console.error('注册失败:', error);
    return c.json({
      success: false,
      message: '注册失败',
      error: error.message
    }, 500);
  }
});

app.post('/api/users/login', async (c) => {
  try {
    const body = await c.req.json();
    const { email, password } = body;
    
    if (!email || !password) {
      return c.json({
        success: false,
        message: '邮箱和密码为必填项'
      }, 400);
    }
    
    const db = c.env.DB;
    
    // 查找用户
    const user = await db.prepare(
      'SELECT * FROM users WHERE email = ?'
    ).bind(email).first();
    
    if (!user) {
      return c.json({
        success: false,
        message: '用户不存在'
      }, 404);
    }
    
    // 验证密码
    const passwordHash = await hashPassword(password);
    if (user.password_hash !== passwordHash) {
      return c.json({
        success: false,
        message: '密码错误'
      }, 401);
    }
    
    // 生成JWT
    const token = await generateJWT({
      id: user.id,
      email: user.email,
      nickname: user.nickname
    });
    
    return c.json({
      success: true,
      message: '登录成功',
      token,
      user: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatar: user.avatar,
        bio: user.bio
      }
    });
  } catch (error) {
    console.error('登录失败:', error);
    return c.json({
      success: false,
      message: '登录失败',
      error: error.message
    }, 500);
  }
});

// 微信登录
app.post('/api/wechat/login', async (c) => {
  try {
    const body = await c.req.json();
    const { code } = body;
    
    if (!code) {
      return c.json({
        success: false,
        message: '授权码为必填项'
      }, 400);
    }
    
    // 调用微信接口获取access_token和openid
    const appId = c.env.WECHAT_APPID;
    const appSecret = c.env.WECHAT_APPSECRET;
    
    const tokenUrl = `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${appId}&secret=${appSecret}&code=${code}&grant_type=authorization_code`;
    
    const tokenResponse = await fetch(tokenUrl);
    const tokenData = await tokenResponse.json();
    
    if (tokenData.errcode) {
      return c.json({
        success: false,
        message: `微信登录失败: ${tokenData.errmsg}`
      }, 400);
    }
    
    // 获取用户信息
    const userInfoUrl = `https://api.weixin.qq.com/sns/userinfo?access_token=${tokenData.access_token}&openid=${tokenData.openid}&lang=zh_CN`;
    
    const userInfoResponse = await fetch(userInfoUrl);
    const userInfo = await userInfoResponse.json();
    
    if (userInfo.errcode) {
      return c.json({
        success: false,
        message: `获取用户信息失败: ${userInfo.errmsg}`
      }, 400);
    }
    
    const db = c.env.DB;
    
    // 检查用户是否存在
    let user = await db.prepare(
      'SELECT * FROM users WHERE openid = ?'
    ).bind(userInfo.openid).first();
    
    if (!user) {
      // 创建新用户
      const id = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      
      await db.prepare(`
        INSERT INTO users (id, openid, nickname, avatar, created_at, updated_at)
        VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
      `).bind(id, userInfo.openid, userInfo.nickname, userInfo.headimgurl).run();
      
      user = {
        id,
        openid: userInfo.openid,
        nickname: userInfo.nickname,
        avatar: userInfo.headimgurl
      };
    }
    
    // 生成JWT
    const token = await generateJWT({
      id: user.id,
      openid: user.openid,
      nickname: user.nickname
    });
    
    return c.json({
      success: true,
      message: '微信登录成功',
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        openid: user.openid
      }
    });
  } catch (error) {
    console.error('微信登录失败:', error);
    return c.json({
      success: false,
      message: '微信登录失败',
      error: error.message
    }, 500);
  }
});

// 微信签名
app.get('/api/wechat/signature', async (c) => {
  try {
    const { url } = c.req.query();
    
    if (!url) {
      return c.json({
        success: false,
        message: 'URL参数为必填项'
      }, 400);
    }
    
    const appId = c.env.WECHAT_APPID;
    const jsapiTicket = await getJsapiTicket(c.env);
    
    // 生成签名
    const timestamp = Math.floor(Date.now() / 1000);
    const nonceStr = generateNonceStr();
    
    const signature = await generateSignature(jsapiTicket, nonceStr, timestamp, url);
    
    return c.json({
      success: true,
      appId,
      timestamp,
      nonceStr,
      signature
    });
  } catch (error) {
    console.error('获取微信签名失败:', error);
    return c.json({
      success: false,
      message: '获取微信签名失败',
      error: error.message
    }, 500);
  }
});

// 文件上传
app.post('/api/upload', async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('image');
    
    if (!file) {
      return c.json({
        success: false,
        message: '请选择要上传的文件'
      }, 400);
    }
    
    // 检查文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return c.json({
        success: false,
        message: '请上传 JPG、PNG、GIF 或 WebP 格式的图片'
      }, 400);
    }
    
    // 检查文件大小 (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return c.json({
        success: false,
        message: '图片大小不能超过 5MB'
      }, 400);
    }
    
    // 上传到R2
    const bucket = c.env.R2_BUCKET;
    const fileName = `images/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${file.name.split('.').pop()}`;
    
    await bucket.put(fileName, file.stream(), {
      httpMetadata: {
        contentType: file.type
      }
    });
    
    // 返回文件URL
    const fileUrl = `https://${c.env.R2_DOMAIN}/${fileName}`;
    
    return c.json({
      success: true,
      message: '上传成功',
      url: fileUrl,
      fileName
    });
  } catch (error) {
    console.error('文件上传失败:', error);
    return c.json({
      success: false,
      message: '文件上传失败',
      error: error.message
    }, 500);
  }
});

// 相册相关API
app.get('/api/albums', jwtMiddleware, async (c) => {
  try {
    const db = c.env.DB;
    const user = c.get('jwtPayload');
    
    const albums = await db.prepare(
      'SELECT * FROM albums WHERE user_id = ? ORDER BY created_at DESC'
    ).bind(user.id).all();
    
    return c.json({
      success: true,
      albums: albums.results || []
    });
  } catch (error) {
    console.error('获取相册失败:', error);
    return c.json({
      success: false,
      message: '获取相册失败',
      error: error.message
    }, 500);
  }
});

app.post('/api/albums', jwtMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { name, description } = body;
    
    if (!name) {
      return c.json({
        success: false,
        message: '相册名称为必填项'
      }, 400);
    }
    
    const db = c.env.DB;
    const user = c.get('jwtPayload');
    
    const id = 'album_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    await db.prepare(`
      INSERT INTO albums (id, user_id, name, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(id, user.id, name, description || '').run();
    
    return c.json({
      success: true,
      message: '相册创建成功',
      album: { id, name, description }
    });
  } catch (error) {
    console.error('创建相册失败:', error);
    return c.json({
      success: false,
      message: '创建相册失败',
      error: error.message
    }, 500);
  }
});

// 收入相关API
app.get('/api/income', jwtMiddleware, async (c) => {
  try {
    const db = c.env.DB;
    const user = c.get('jwtPayload');
    
    // 获取本月收入
    const monthlyIncome = await db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM income 
      WHERE user_id = ? AND type = 'earned' 
      AND created_at >= date('now', 'start of month')
    `).bind(user.id).first();
    
    // 获取总收入
    const totalIncome = await db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM income 
      WHERE user_id = ? AND type = 'earned'
    `).bind(user.id).first();
    
    // 获取可提现金额
    const withdrawable = await db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM income 
      WHERE user_id = ? AND type = 'earned' AND status = 'completed'
    `).bind(user.id).first();
    
    // 获取收入历史（最近6个月）
    const history = await db.prepare(`
      SELECT 
        strftime('%Y-%m', created_at) as month,
        SUM(amount) as amount
      FROM income 
      WHERE user_id = ? AND type = 'earned'
      GROUP BY strftime('%Y-%m', created_at)
      ORDER BY month DESC
      LIMIT 6
    `).bind(user.id).all();
    
    return c.json({
      success: true,
      income: {
        monthly: monthlyIncome.total,
        total: totalIncome.total,
        withdrawable: withdrawable.total,
        history: history.results || []
      }
    });
  } catch (error) {
    console.error('获取收入数据失败:', error);
    return c.json({
      success: false,
      message: '获取收入数据失败',
      error: error.message
    }, 500);
  }
});

// 微信支付
app.post('/api/wechat/pay', jwtMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { orderId, amount, description } = body;
    
    if (!orderId || !amount || !description) {
      return c.json({
        success: false,
        message: '订单ID、金额和描述为必填项'
      }, 400);
    }
    
    const user = c.get('jwtPayload');
    
    // 这里应该调用微信支付统一下单接口
    // 由于需要企业资质，这里返回模拟数据
    const paymentParams = {
      appId: c.env.WECHAT_APPID,
      timestamp: Math.floor(Date.now() / 1000).toString(),
      nonceStr: generateNonceStr(),
      package: `prepay_id=${Date.now()}`,
      signType: 'RSA',
      paySign: 'mock_pay_sign'
    };
    
    return c.json({
      success: true,
      payment: paymentParams
    });
  } catch (error) {
    console.error('创建支付订单失败:', error);
    return c.json({
      success: false,
      message: '创建支付订单失败',
      error: error.message
    }, 500);
  }
});

// 分享统计
app.post('/api/analytics/share', async (c) => {
  try {
    const body = await c.req.json();
    const { type, articleId, timestamp } = body;
    
    const db = c.env.DB;
    
    // 记录分享统计
    await db.prepare(`
      INSERT INTO share_analytics (type, article_id, timestamp, created_at)
      VALUES (?, ?, ?, datetime('now'))
    `).bind(type, articleId, timestamp).run();
    
    return c.json({
      success: true,
      message: '分享统计记录成功'
    });
  } catch (error) {
    console.error('分享统计失败:', error);
    return c.json({
      success: false,
      message: '分享统计失败',
      error: error.message
    }, 500);
  }
});

// 健康检查
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: '银发时光 API'
  });
});

// 404处理
app.notFound((c) => {
  return c.json({
    success: false,
    message: '接口不存在'
  }, 404);
});

// 错误处理
app.onError((err, c) => {
  console.error('服务器错误:', err);
  return c.json({
    success: false,
    message: '服务器内部错误',
    error: err.message
  }, 500);
});

// 辅助函数
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function generateJWT(payload) {
  // 简化的JWT生成，实际项目中应使用hono/jwt
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const tokenPayload = {
    ...payload,
    iat: now,
    exp: now + 7 * 24 * 60 * 60 // 7天过期
  };
  
  const headerBase64 = btoa(JSON.stringify(header));
  const payloadBase64 = btoa(JSON.stringify(tokenPayload));
  const signature = await generateSignature(headerBase64 + '.' + payloadBase64, 'your-jwt-secret');
  
  return `${headerBase64}.${payloadBase64}.${signature}`;
}

function generateNonceStr(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

async function getJsapiTicket(env) {
  // 这里应该从缓存或数据库获取jsapi_ticket
  // 实际项目中需要实现ticket的获取和缓存逻辑
  return 'mock_jsapi_ticket';
}

async function generateSignature(jsapiTicket, nonceStr, timestamp, url) {
  const string1 = `jsapi_ticket=${jsapiTicket}&noncestr=${nonceStr}×tamp=${timestamp}&url=${url}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(string1);
  const hash = await crypto.subtle.digest('SHA-1', data);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// 导出
export default app;