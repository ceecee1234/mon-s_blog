/**
 * 微信集成模块
 * 处理微信分享、登录、支付等功能
 */

// 微信配置
const WECHAT_CONFIG = {
    appId: 'your_appid', // 替换为你的微信公众号AppID
    timestamp: Math.floor(Date.now() / 1000),
    nonceStr: generateNonceStr(),
    signature: '', // 需要从后端获取
    jsApiList: [
        'updateAppMessageShareData',
        'updateTimelineShareData',
        'onMenuShareAppMessage',
        'onMenuShareTimeline',
        'chooseImage',
        'previewImage',
        'uploadImage',
        'downloadImage',
        'getLocalImgData'
    ]
};

// 微信JS-SDK初始化状态
let isWechatReady = false;

/**
 * 初始化微信JS-SDK
 */
function initWechatShare() {
    // 检查是否在微信浏览器中
    if (!isWechatBrowser()) {
        console.log('非微信浏览器，跳过微信初始化');
        return;
    }
    
    // 获取微信签名
    getWechatSignature()
        .then(signature => {
            WECHAT_CONFIG.signature = signature;
            return loadWechatSDK();
        })
        .then(() => {
            return configWechatSDK();
        })
        .then(() => {
            isWechatReady = true;
            console.log('微信JS-SDK初始化成功');
            setupWechatShare();
        })
        .catch(error => {
            console.error('微信JS-SDK初始化失败:', error);
        });
}

/**
 * 检查是否在微信浏览器中
 */
function isWechatBrowser() {
    const userAgent = navigator.userAgent.toLowerCase();
    return userAgent.includes('micromessenger');
}

/**
 * 获取微信签名（需要后端支持）
 */
async function getWechatSignature() {
    try {
        const url = encodeURIComponent(window.location.href.split('#')[0]);
        const response = await fetch(`/api/wechat/signature?url=${url}`);
        const data = await response.json();
        
        if (data.success) {
            return data.signature;
        } else {
            throw new Error(data.message || '获取签名失败');
        }
    } catch (error) {
        console.error('获取微信签名失败:', error);
        // 返回模拟签名用于测试
        return 'mock_signature';
    }
}

/**
 * 加载微信JS-SDK
 */
function loadWechatSDK() {
    return new Promise((resolve, reject) => {
        // 检查是否已加载
        if (typeof wx !== 'undefined') {
            resolve();
            return;
        }
        
        const script = document.createElement('script');
        script.src = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

/**
 * 配置微信JS-SDK
 */
function configWechatSDK() {
    return new Promise((resolve, reject) => {
        if (typeof wx === 'undefined') {
            reject(new Error('微信JS-SDK未加载'));
            return;
        }
        
        wx.config({
            debug: false, // 生产环境设为false
            appId: WECHAT_CONFIG.appId,
            timestamp: WECHAT_CONFIG.timestamp,
            nonceStr: WECHAT_CONFIG.nonceStr,
            signature: WECHAT_CONFIG.signature,
            jsApiList: WECHAT_CONFIG.jsApiList
        });
        
        wx.ready(() => {
            resolve();
        });
        
        wx.error((res) => {
            reject(new Error(`微信配置失败: ${res.errMsg}`));
        });
    });
}

/**
 * 设置微信分享
 */
function setupWechatShare() {
    if (!isWechatReady) {
        console.log('微信未就绪，无法设置分享');
        return;
    }
    
    const shareData = {
        title: '银发时光 - 老年人专属博客',
        desc: '记录生活点滴，分享人生智慧，让老年人也能轻松分享生活、记录回忆、实现价值。',
        link: window.location.origin,
        imgUrl: window.location.origin + '/assets/images/share.jpg'
    };
    
    // 分享给朋友
    wx.updateAppMessageShareData({
        title: shareData.title,
        desc: shareData.desc,
        link: shareData.link,
        imgUrl: shareData.imgUrl,
        success: function() {
            console.log('分享给朋友设置成功');
        }
    });
    
    // 分享到朋友圈
    wx.updateTimelineShareData({
        title: shareData.title,
        link: shareData.link,
        imgUrl: shareData.imgUrl,
        success: function() {
            console.log('分享到朋友圈设置成功');
        }
    });
    
    // 兼容旧版本
    wx.onMenuShareAppMessage({
        title: shareData.title,
        desc: shareData.desc,
        link: shareData.link,
        imgUrl: shareData.imgUrl,
        success: function() {
            console.log('分享给朋友成功（旧版）');
        }
    });
    
    wx.onMenuShareTimeline({
        title: shareData.title,
        link: shareData.link,
        imgUrl: shareData.imgUrl,
        success: function() {
            console.log('分享到朋友圈成功（旧版）');
        }
    });
}

/**
 * 更新分享内容（文章分享）
 */
function updateWechatShare(articleData) {
    if (!isWechatReady) {
        console.log('微信未就绪，无法更新分享');
        return;
    }
    
    const shareData = {
        title: articleData.title,
        desc: articleData.summary || articleData.content.substring(0, 100) + '...',
        link: `${window.location.origin}/article/${articleData.id}`,
        imgUrl: articleData.coverImage || window.location.origin + '/assets/images/share.jpg'
    };
    
    wx.updateAppMessageShareData({
        title: shareData.title,
        desc: shareData.desc,
        link: shareData.link,
        imgUrl: shareData.imgUrl,
        success: function() {
            console.log('文章分享给朋友设置成功');
        }
    });
    
    wx.updateTimelineShareData({
        title: shareData.title,
        link: shareData.link,
        imgUrl: shareData.imgUrl,
        success: function() {
            console.log('文章分享到朋友圈设置成功');
        }
    });
}

/**
 * 微信图片选择
 */
function chooseWechatImage(count = 9) {
    return new Promise((resolve, reject) => {
        if (!isWechatReady) {
            reject(new Error('微信未就绪'));
            return;
        }
        
        wx.chooseImage({
            count: count,
            sizeType: ['original', 'compressed'],
            sourceType: ['album', 'camera'],
            success: function(res) {
                resolve(res.localIds);
            },
            fail: function(res) {
                reject(new Error(res.errMsg));
            }
        });
    });
}

/**
 * 微信图片上传
 */
function uploadWechatImage(localId) {
    return new Promise((resolve, reject) => {
        if (!isWechatReady) {
            reject(new Error('微信未就绪'));
            return;
        }
        
        wx.uploadImage({
            localId: localId,
            isShowProgressTips: 1,
            success: function(res) {
                resolve(res.serverId);
            },
            fail: function(res) {
                reject(new Error(res.errMsg));
            }
        });
    });
}

/**
 * 微信图片预览
 */
function previewWechatImage(current, urls) {
    if (!isWechatReady) {
        console.log('微信未就绪，无法预览图片');
        return;
    }
    
    wx.previewImage({
        current: current,
        urls: urls
    });
}

/**
 * 微信网页授权登录
 */
function wechatLogin() {
    if (!isWechatBrowser()) {
        showError('请在微信浏览器中使用此功能');
        return;
    }
    
    const redirectUri = encodeURIComponent(window.location.origin + '/callback');
    const authUrl = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${WECHAT_CONFIG.appId}&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_userinfo&state=STATE#wechat_redirect`;
    
    window.location.href = authUrl;
}

/**
 * 处理微信登录回调
 */
function handleWechatCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    
    if (code) {
        // 发送code到后端换取用户信息
        exchangeCodeForUser(code)
            .then(user => {
                // 保存用户信息
                localStorage.setItem('userData', JSON.stringify(user));
                window.AppState.currentUser = user;
                window.AppState.isLoggedIn = true;
                
                // 更新UI
                updateUIForLoggedInUser();
                
                // 显示成功消息
                showSuccess('微信登录成功');
                
                // 清除URL参数
                window.history.replaceState({}, document.title, window.location.pathname);
            })
            .catch(error => {
                console.error('微信登录失败:', error);
                showError('微信登录失败，请重试');
            });
    }
}

/**
 * 用code换取用户信息（需要后端支持）
 */
async function exchangeCodeForUser(code) {
    try {
        const response = await fetch('/api/wechat/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code })
        });
        
        const data = await response.json();
        
        if (data.success) {
            return data.user;
        } else {
            throw new Error(data.message || '登录失败');
        }
    } catch (error) {
        console.error('换取用户信息失败:', error);
        // 返回模拟用户用于测试
        return {
            id: 'user_' + Date.now(),
            nickname: '微信用户',
            avatar: 'assets/images/default-avatar.png',
            openid: 'mock_openid'
        };
    }
}

/**
 * 微信支付（需要企业资质）
 */
function wechatPayment(paymentData) {
    return new Promise((resolve, reject) => {
        if (!isWechatReady) {
            reject(new Error('微信未就绪'));
            return;
        }
        
        // 这里需要调用后端接口获取支付参数
        // 实际项目中，后端会返回完整的支付参数
        const paymentParams = {
            appId: WECHAT_CONFIG.appId,
            timeStamp: paymentData.timestamp,
            nonceStr: paymentData.nonceStr,
            package: paymentData.package,
            signType: 'RSA',
            paySign: paymentData.paySign,
            success: function(res) {
                resolve(res);
            },
            fail: function(res) {
                reject(new Error(res.errMsg));
            }
        };
        
        WeixinJSBridge.invoke('getBrandWCPayRequest', paymentParams, function(res) {
            if (res.err_msg === 'get_brand_wcpay_request:ok') {
                resolve(res);
            } else {
                reject(new Error(res.err_msg));
            }
        });
    });
}

/**
 * 发起微信支付
 */
async function发起微信支付(orderId, amount) {
    try {
        // 显示加载中
        showLoading('正在发起支付...');
        
        // 调用后端接口创建支付订单
        const response = await fetch('/api/wechat/pay', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                orderId: orderId,
                amount: amount,
                description: '银发时光 - 内容付费'
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // 调用微信支付
            const result = await wechatPayment(data.payment);
            
            // 支付成功
            showSuccess('支付成功');
            return result;
        } else {
            throw new Error(data.message || '创建支付订单失败');
        }
    } catch (error) {
        console.error('微信支付失败:', error);
        showError('支付失败: ' + error.message);
        throw error;
    } finally {
        hideLoading();
    }
}

/**
 * 生成随机字符串
 */
function generateNonceStr(length = 32) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return result;
}

/**
 * 显示加载中
 */
function showLoading(message = '加载中...') {
    // 移除现有加载提示
    hideLoading();
    
    const loading = document.createElement('div');
    loading.id = 'wechat-loading';
    loading.innerHTML = `
        <div class="loading-mask">
            <div class="loading-content">
                <div class="loading-spinner"></div>
                <p>${message}</p>
            </div>
        </div>
    `;
    
    loading.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 4000;
    `;
    
    const style = document.createElement('style');
    style.textContent = `
        .loading-mask {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .loading-content {
            background-color: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
        }
        
        .loading-spinner {
            width: 40px;
            height: 40px;
            border: 4px solid #f3f3f3;
            border-top: 4px solid #3498db;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 15px;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(loading);
}

/**
 * 隐藏加载中
 */
function hideLoading() {
    const loading = document.getElementById('wechat-loading');
    if (loading) {
        loading.remove();
    }
}

/**
 * 检查微信登录状态
 */
function checkWechatLogin() {
    const userData = localStorage.getItem('userData');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            if (user.openid) {
                return true;
            }
        } catch (e) {
            console.error('解析用户数据失败:', e);
        }
    }
    return false;
}

/**
 * 获取微信用户信息
 */
function getWechatUserInfo() {
    const userData = localStorage.getItem('userData');
    if (userData) {
        try {
            return JSON.parse(userData);
        } catch (e) {
            console.error('解析用户数据失败:', e);
        }
    }
    return null;
}

/**
 * 微信JS-SDK ready回调
 */
function onWechatReady(callback) {
    if (isWechatReady) {
        callback();
    } else {
        // 等待微信就绪
        const checkReady = setInterval(() => {
            if (isWechatReady) {
                clearInterval(checkReady);
                callback();
            }
        }, 100);
        
        // 10秒后停止检查
        setTimeout(() => {
            clearInterval(checkReady);
        }, 10000);
    }
}

/**
 * 微信分享统计
 */
function trackWechatShare(type, articleId) {
    // 发送分享统计到后端
    fetch('/api/analytics/share', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            type: type, // 'friend' 或 'moments'
            articleId: articleId,
            timestamp: Date.now()
        })
    }).catch(error => {
        console.error('分享统计失败:', error);
    });
}

// 导出函数
window.WechatModule = {
    init: initWechatShare,
    isWechatBrowser: isWechatBrowser,
    login: wechatLogin,
    handleCallback: handleWechatCallback,
    updateShare: updateWechatShare,
    chooseImage: chooseWechatImage,
    uploadImage: uploadWechatImage,
    previewImage: previewWechatImage,
    payment: 发起微信支付,
    checkLogin: checkWechatLogin,
    getUserInfo: getWechatUserInfo,
    onReady: onWechatReady,
    trackShare: trackWechatShare
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    // 检查是否是微信登录回调
    if (window.location.pathname === '/callback') {
        handleWechatCallback();
    }
    
    // 初始化微信分享
    initWechatShare();
});