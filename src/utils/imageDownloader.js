/**
 * 将评论下载为图片的工具函数
 * 使用更稳定的iframe方法
 */

/**
 * 下载单个评论为图片
 * @param {Object} comment - 评论对象
 * @param {number} index - 评论索引
 */
export const downloadCommentAsImage = async (comment, index) => {
  return new Promise((resolve, reject) => {
    try {
      // 创建评论卡片的HTML
      const htmlContent = createCommentHTML(comment, index);
      
      // 创建iframe
      const iframe = document.createElement('iframe');
      iframe.style.cssText = `
        position: fixed;
        top: -9999px;
        left: -9999px;
        width: 640px;
        height: 800px;
        border: none;
        visibility: hidden;
      `;
      document.body.appendChild(iframe);
      
      // 加载iframe内容
      iframe.onload = async () => {
        try {
          const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
          iframeDoc.open();
          iframeDoc.write(htmlContent);
          iframeDoc.close();
          
          // 等待内容渲染
          setTimeout(async () => {
            try {
              const { default: html2canvas } = await import('html2canvas');
              const commentCard = iframeDoc.querySelector('.comment-card');
              
              if (commentCard) {
                const canvas = await html2canvas(commentCard, {
                  backgroundColor: '#ffffff',
                  scale: 2,
                  useCORS: true,
                  logging: false,
                  width: commentCard.offsetWidth,
                  height: commentCard.offsetHeight,
                });
                
                const dataUrl = canvas.toDataURL('image/png');
                const link = document.createElement('a');
                link.download = getFilename(comment, index);
                link.href = dataUrl;
                link.click();
                
                resolve(true);
              } else {
                reject(new Error('无法找到评论卡片元素'));
              }
            } catch (canvasError) {
              reject(canvasError);
            } finally {
              // 清理iframe
              document.body.removeChild(iframe);
            }
          }, 500);
          
        } catch (error) {
          document.body.removeChild(iframe);
          reject(error);
        }
      };
      
      // 设置iframe的src以确保加载
      iframe.src = 'about:blank';
      
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * 批量下载评论为图片
 * @param {Array} comments - 评论数组
 */
export const downloadCommentsAsImages = async (comments) => {
  const results = [];
  
  for (let i = 0; i < comments.length; i++) {
    try {
      await downloadCommentAsImage(comments[i], i);
      results.push({ index: i, success: true });
      
      // 添加延迟避免浏览器阻塞
      if (i < comments.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    } catch (error) {
      results.push({ index: i, success: false, error: error.message });
      console.error(`下载第 ${i + 1} 条评论失败:`, error);
    }
  }
  
  return results;
};

/**
 * 创建评论卡片的HTML
 */
const createCommentHTML = (comment, index) => {
  const username = comment.username || `用户_${index + 1}`;
  const text = comment.text || '暂无内容';
  const translation = comment.translation || comment.text || '暂无译文';
  const hasTranslation = comment.translation && comment.translation !== comment.text;
  
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            padding: 20px;
            background: white;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
          }
          .comment-card {
            width: 600px;
            background: white;
            border-radius: 16px;
            border: 1px solid #e5e7eb;
            padding: 24px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          }
          .user-header {
            display: flex;
            align-items: center;
            margin-bottom: 20px;
            padding-bottom: 16px;
            border-bottom: 1px solid #f3f4f6;
          }
          .user-avatar {
            width: 56px;
            height: 56px;
            background: linear-gradient(135deg, #ff2442, #ff6b6b);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 22px;
            margin-right: 16px;
            box-shadow: 0 4px 12px rgba(255, 36, 66, 0.2);
          }
          .user-info h3 {
            font-size: 20px;
            font-weight: 600;
            color: #1f2937;
            margin: 0 0 4px 0;
          }
          .badge-container {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .badge {
            font-size: 13px;
            background: #f3f4f6;
            color: #4b5563;
            padding: 4px 10px;
            border-radius: 9999px;
            font-weight: 500;
          }
          .badge-translated {
            background: #d1fae5;
            color: #065f46;
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .dot {
            width: 8px;
            height: 8px;
            background: #10b981;
            border-radius: 50%;
          }
          .content-section {
            margin-bottom: 20px;
          }
          .section-header {
            display: flex;
            align-items: center;
            margin-bottom: 10px;
          }
          .section-dot {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            margin-right: 10px;
          }
          .dot-blue { background: #3b82f6; }
          .dot-green { background: #10b981; }
          .section-title {
            font-size: 15px;
            font-weight: 600;
            color: #4b5563;
            margin: 0;
          }
          .word-count {
            font-size: 13px;
            color: #9ca3af;
            margin-left: 12px;
          }
          .content-box {
            border-radius: 10px;
            padding: 16px;
            line-height: 1.6;
          }
          .box-original {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
          }
          .box-translation {
            background: #f0fdf4;
            border: 1px solid #bbf7d0;
          }
          .content-text {
            margin: 0;
            color: #1f2937;
            font-size: 15px;
            word-wrap: break-word;
            white-space: pre-wrap;
          }
          .footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-top: 16px;
            border-top: 1px solid #f3f4f6;
            font-size: 13px;
            color: #6b7280;
          }
        </style>
      </head>
      <body>
        <div class="comment-card">
          <div class="user-header">
            <div class="user-avatar">
              ${username.charAt(0).toUpperCase()}
            </div>
            <div class="user-info">
              <h3>${escapeHTML(username)}</h3>
              <div class="badge-container">
                <span class="badge">评论 #${index + 1}</span>
                ${hasTranslation ? 
                  `<span class="badge badge-translated">
                    <span class="dot"></span>
                    已翻译
                  </span>` : ''}
              </div>
            </div>
          </div>
          
          <div class="content-section">
            <div class="section-header">
              <div class="section-dot dot-blue"></div>
              <h4 class="section-title">原文</h4>
              <span class="word-count">${text.length} 字</span>
            </div>
            <div class="content-box box-original">
              <p class="content-text">${escapeHTML(text)}</p>
            </div>
          </div>
          
          <div class="content-section">
            <div class="section-header">
              <div class="section-dot dot-green"></div>
              <h4 class="section-title">译文</h4>
              <span class="word-count">${translation.length} 字</span>
            </div>
            <div class="content-box box-translation">
              <p class="content-text">${escapeHTML(translation)}</p>
            </div>
          </div>
          
          <div class="footer">
            <span>分析时间: ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
            <span>评论分析器 • qwen3-vl:8b</span>
          </div>
        </div>
      </body>
    </html>
  `;
};

/**
 * HTML转义
 */
const escapeHTML = (str) => {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

/**
 * 生成文件名
 */
const getFilename = (comment, index) => {
  const username = comment.username || `用户${index + 1}`;
  const date = new Date().toISOString().split('T')[0];
  const time = new Date().getTime();
  // 清理文件名中的特殊字符
  const cleanUsername = username.replace(/[<>:"/\\|?*]/g, '_');
  return `评论_${cleanUsername}_${date}_${time}.png`;
};