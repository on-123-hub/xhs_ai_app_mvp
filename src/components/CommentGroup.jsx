import React, { useState, useRef, useEffect } from 'react';

const CommentGroup = ({ comment, index }) => {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    username: comment.username || '',
    text: comment.text || '',
    translation: comment.translation || '',
  });
  
  const textareaRef = useRef(null);
  const translationRef = useRef(null);
  
  // 当进入编辑模式时自动聚焦到原文输入框
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isEditing]);

  // 复制文本到剪贴板
  const handleCopy = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // 开始编辑
  const handleEditStart = () => {
    setIsEditing(true);
    setEditData({
      username: comment.username || '',
      text: comment.text || '',
      translation: comment.translation || '',
    });
  };

  // 保存编辑 - 更新状态并保存到localStorage
  const handleEditSave = () => {
    // 更新当前组件的显示状态
    const updatedComment = {
      ...comment,
      username: editData.username.trim() || comment.username,
      text: editData.text.trim() || comment.text,
      translation: editData.translation.trim() || comment.translation,
    };
    
    // 更新localStorage中的所有评论
    updateLocalStorage(index, updatedComment);
    
    // 触发自定义事件通知其他组件
    window.dispatchEvent(new CustomEvent('commentUpdated', {
      detail: { index, updatedComment }
    }));
    
    setIsEditing(false);
    alert('编辑已保存！');
  };

  // 更新localStorage中的数据
  const updateLocalStorage = (index, updatedComment) => {
    const savedComments = localStorage.getItem('xiaohongshu_comments');
    if (savedComments) {
      try {
        const comments = JSON.parse(savedComments);
        if (comments[index]) {
          comments[index] = updatedComment;
          localStorage.setItem('xiaohongshu_comments', JSON.stringify(comments));
        }
      } catch (error) {
        console.error('保存到localStorage失败:', error);
      }
    }
  };

  // 取消编辑
  const handleEditCancel = () => {
    setIsEditing(false);
    setEditData({
      username: comment.username || '',
      text: comment.text || '',
      translation: comment.translation || '',
    });
  };

  // 处理表单变化
  const handleFormChange = (field, value) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // 下载评论为图片 - 使用新的方法
  const handleDownloadAsImage = async () => {
    try {
      // 创建评论卡片的HTML内容
      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
              body {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                margin: 0;
                padding: 20px;
                background: white;
              }
              .comment-card {
                width: 600px;
                background: white;
                border-radius: 16px;
                border: 1px solid #e5e7eb;
                padding: 24px;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
                margin: 0 auto;
              }
              .user-header {
                display: flex;
                align-items: center;
                margin-bottom: 16px;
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
                margin-right: 16px;
                margin-top: 16px;
                box-shadow: 0 4px 12px rgba(255, 36, 66, 0.2);
              }
              .user-char {
                display: flex;
                width: 32px;
                height: 32px;
                color: white;
                margin-left: 16px;
                margin-bottom: 16px;
                font-weight: bold;
                font-size: 22px;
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
                justify-content: center; 
                text-align: center;
                vertical-align: middle;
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
                  <div class="user-char">${(comment.username?.charAt(0) || '用').toUpperCase()}</div>
                </div>
                <div class="user-info">
                  <h3>${comment.username || `用户_${index + 1}`}</h3>

                </div>
              </div>
              
              <div class="content-section">
                <div class="section-header">
                  <div class="section-dot dot-blue"></div>
                  <h4 class="section-title">原文</h4>
                  <span class="word-count">${comment.text.length} 字</span>
                </div>
                <div class="content-box box-original">
                  <p class="content-text">${comment.text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
                </div>
              </div>
              
              <div class="content-section">
                <div class="section-header">
                  <div class="section-dot dot-green"></div>
                  <h4 class="section-title">译文</h4>
                  <span class="word-count">${comment.translation ? comment.translation.length : 0} 字</span>
                </div>
                <div class="content-box box-translation">
                  <p class="content-text">${(comment.translation || '暂无译文').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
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
      
      // 创建一个iframe来渲染HTML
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
      
      // 等待iframe加载完成
      iframe.onload = () => {
        try {
          // 写入HTML内容
          const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
          iframeDoc.open();
          iframeDoc.write(htmlContent);
          iframeDoc.close();
          
          // 延迟确保内容渲染完成
          setTimeout(async () => {
            try {
              // 导入html2canvas
              const { default: html2canvas } = await import('html2canvas');
              
              // 获取iframe中的评论卡片元素
              const commentCard = iframeDoc.querySelector('.comment-card');
              
              if (commentCard) {
                // 生成canvas
                const canvas = await html2canvas(commentCard, {
                  backgroundColor: '#ffffff',
                  scale: 2,
                  useCORS: true,
                  logging: false,
                  width: commentCard.offsetWidth,
                  height: commentCard.offsetHeight
                });
                
                // 创建下载链接
                const dataUrl = canvas.toDataURL('image/png');
                const link = document.createElement('a');
                link.download = `评论_${comment.username || `用户${index + 1}`}_${Date.now()}.png`;
                link.href = dataUrl;
                link.click();
                
                console.log('图片下载成功');
              } else {
                throw new Error('无法找到评论卡片元素');
              }
            } catch (canvasError) {
              console.error('Canvas生成失败:', canvasError);
              // alert('图片生成失败，请重试');
            } finally {
              // 清理iframe
              document.body.removeChild(iframe);
            }
          }, 500); // 增加延迟确保内容完全渲染
          
        } catch (error) {
          console.error('iframe内容写入失败:', error);
          document.body.removeChild(iframe);
          alert('图片生成失败，请重试');
        }
      };
      
      // 设置iframe的src（如果onload不触发）
      setTimeout(() => {
        if (iframe.contentDocument) {
          iframe.onload(new Event('load'));
        }
      }, 1000);
      
    } catch (error) {
      console.error('下载图片失败:', error);
      // 尝试备用方法
      tryBackupDownload(comment, index);
    }
  };

  // 备用下载方法
  const tryBackupDownload = (comment, index) => {
    try {
      // 创建简单的canvas下载
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 800;
      const ctx = canvas.getContext('2d');
      
      // 设置背景
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // 绘制标题
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 32px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('评论分析', canvas.width / 2, 60);
      
      // 绘制用户信息
      ctx.fillStyle = '#4b5563';
      ctx.font = '24px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`用户: ${comment.username || `用户_${index + 1}`}`, 100, 140);
      ctx.fillText(`时间: ${new Date().toLocaleString()}`, 100, 180);
      
      // 绘制原文
      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText('原文:', 100, 240);
      ctx.fillStyle = '#1f2937';
      ctx.font = '18px Inter, sans-serif';
      wrapText(ctx, comment.text, 100, 280, canvas.width - 200, 24);
      
      // 绘制译文
      const translationY = 240 + getTextHeight(ctx, comment.text, canvas.width - 200, 24) + 80;
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText('译文:', 100, translationY);
      ctx.fillStyle = '#1f2937';
      ctx.font = '18px Inter, sans-serif';
      wrapText(ctx, comment.translation || '暂无译文', 100, translationY + 40, canvas.width - 200, 24);
      
      // 绘制页脚
      ctx.fillStyle = '#6b7280';
      ctx.font = '16px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('评论分析器', canvas.width - 100, canvas.height - 40);
      
      // 下载
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `评论_${comment.username || `用户${index + 1}`}_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      
    } catch (error) {
      console.error('备用下载方法失败:', error);
      alert('下载失败: ' + error.message);
    }
  };

  // 文本换行辅助函数
  const wrapText = (context, text, x, y, maxWidth, lineHeight) => {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      const metrics = context.measureText(testLine);
      const testWidth = metrics.width;

      if (testWidth > maxWidth && i > 0) {
        context.fillText(line, x, currentY);
        line = words[i] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    context.fillText(line, x, currentY);
    return currentY + lineHeight;
  };

  // 获取文本高度
  const getTextHeight = (context, text, maxWidth, lineHeight) => {
    const words = text.split(' ');
    let line = '';
    let lines = 1;

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      const metrics = context.measureText(testLine);
      const testWidth = metrics.width;

      if (testWidth > maxWidth && i > 0) {
        line = words[i] + ' ';
        lines++;
      } else {
        line = testLine;
      }
    }
    return lines * lineHeight;
  };

  // 判断是否需要显示"展开更多"
  const textNeedsTruncate = comment.text.length > 150;
  const translationNeedsTruncate = comment.translation && comment.translation.length > 150;

  // 检查是否有修改
  const hasChanges = 
    editData.username !== comment.username ||
    editData.text !== comment.text ||
    editData.translation !== comment.translation;

  return (
    <div className={`bg-white rounded-xl border p-5 mb-4 transition-all duration-300 hover:shadow-sm ${
      isEditing ? 'border-primary-400 border-2' : 'border-gray-200 hover:border-primary-300'
    }`}>
      {/* 编辑模式指示器 */}
      {isEditing && (
        <div className="mb-4 p-3 bg-primary-50 rounded-lg border border-primary-200">
          <div className="flex items-center">
            <div className="w-6 h-6 bg-primary-500 text-white rounded-full flex items-center justify-center mr-3 flex-shrink-0">
              ✏️
            </div>
            <div>
              <p className="text-primary-800 font-medium">编辑模式</p>
              <p className="text-primary-700 text-sm">修改后点击保存，或取消放弃修改</p>
            </div>
          </div>
        </div>
      )}
      
      <div className="flex items-start mb-4">
        {/* 用户头像/用户名输入 */}
        <div className="flex-shrink-0">
          {isEditing ? (
            <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md mb-2">
              {editData.username?.charAt(0) || '用'}
            </div>
          ) : (
            <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md">
              {comment.username?.charAt(0) || '用'}
            </div>
          )}
          
          {isEditing && (
            <input
              type="text"
              value={editData.username}
              onChange={(e) => handleFormChange('username', e.target.value)}
              className="w-full text-sm px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
              placeholder="用户名"
            />
          )}
        </div>
        
        <div className="flex-1 ml-4">
          {/* 用户信息和操作栏 */}
          <div className="flex flex-wrap items-center justify-between mb-3">
            <div>
              {isEditing ? (
                <div className="flex items-center">
                  <h4 className="font-semibold text-gray-800 text-lg mr-2">正在编辑</h4>
                  <span className="text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded-full">
                    评论 #{index + 1}
                  </span>
                </div>
              ) : (
                <>
                  <h4 className="font-semibold text-gray-800 text-lg">{comment.username || `用户_${index + 1}`}</h4>
                  <div className="flex items-center mt-1">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full mr-2">
                      #{index + 1}
                    </span>
                    {comment.translation && comment.translation !== comment.text && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full flex items-center">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                        已翻译
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
            
            <div className="flex space-x-2 mt-2 sm:mt-0">
              {isEditing ? (
                <>
                  <button 
                    onClick={handleEditSave}
                    disabled={!hasChanges}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center ${
                      hasChanges 
                        ? 'bg-green-500 text-white hover:bg-green-600' 
                        : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="mr-1">💾</span> 保存
                  </button>
                  <button 
                    onClick={handleEditCancel}
                    className="text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center"
                  >
                    <span className="mr-1">↩️</span> 取消
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => handleCopy(comment.text)}
                    className="text-xs text-gray-500 hover:text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors flex items-center"
                    title="复制原文"
                  >
                    {copied ? '✓ 已复制' : '📋 原文'}
                  </button>
                  {comment.translation && comment.translation !== comment.text && (
                    <button 
                      onClick={() => handleCopy(comment.translation)}
                      className="text-xs text-gray-500 hover:text-green-600 px-2 py-1 rounded-lg hover:bg-green-50 transition-colors flex items-center"
                      title="复制译文"
                    >
                      {copied ? '✓ 已复制' : '📋 译文'}
                    </button>
                  )}
                  <button 
                    onClick={handleEditStart}
                    className="text-xs text-gray-500 hover:text-primary-600 px-2 py-1 rounded-lg hover:bg-primary-50 transition-colors flex items-center"
                    title="编辑评论"
                  >
                    <span className="mr-1">✏️</span> 编辑
                  </button>
                  <button 
                    onClick={handleDownloadAsImage}
                    className="text-xs text-gray-500 hover:text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors flex items-center"
                    title="下载为图片"
                  >
                    <span className="mr-1">🖼️</span> 下载
                  </button>
                </>
              )}
            </div>
          </div>
          
          <div className="space-y-4">
            {/* 原文 */}
            <div>
              <div className="flex items-center mb-2">
                <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                <span className="text-sm font-medium text-gray-600">原文</span>
                <span className="text-xs text-gray-400 ml-2">
                  {isEditing ? editData.text.length : comment.text.length} 字
                </span>
              </div>
              
              {isEditing ? (
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                  <textarea
                    ref={textareaRef}
                    value={editData.text}
                    onChange={(e) => handleFormChange('text', e.target.value)}
                    className="w-full h-32 bg-white border border-blue-300 rounded-lg p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    placeholder="输入评论原文..."
                  />
                  <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
                    <div>
                      <button 
                        type="button"
                        onClick={() => handleFormChange('text', '')}
                        className="text-red-500 hover:text-red-700 mr-3"
                      >
                        清空
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleFormChange('text', editData.text + ' ')}
                        className="text-blue-500 hover:text-blue-700"
                      >
                        添加空格
                      </button>
                    </div>
                    <span>{editData.text.length} / 500 字</span>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                  <p className="text-gray-800">
                    {textNeedsTruncate && !expanded ? comment.text.substring(0, 150) + '...' : comment.text}
                  </p>
                  {textNeedsTruncate && (
                    <button
                      onClick={() => setExpanded(!expanded)}
                      className="text-sm text-primary-600 hover:text-primary-700 mt-2"
                    >
                      {expanded ? '收起' : '展开更多'}
                    </button>
                  )}
                </div>
              )}
            </div>
            
            {/* 译文 */}
            <div>
              <div className="flex items-center mb-2">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                <span className="text-sm font-medium text-gray-600">译文</span>
                <span className="text-xs text-gray-400 ml-2">
                  {isEditing && editData.translation ? editData.translation.length : (comment.translation ? comment.translation.length : 0)} 字
                </span>
              </div>
              
              {isEditing ? (
                <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                  <textarea
                    ref={translationRef}
                    value={editData.translation}
                    onChange={(e) => handleFormChange('translation', e.target.value)}
                    className="w-full h-32 bg-white border border-green-300 rounded-lg p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none"
                    placeholder="输入评论译文..."
                  />
                  <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
                    <div>
                      <button 
                        type="button"
                        onClick={() => handleFormChange('translation', '')}
                        className="text-red-500 hover:text-red-700 mr-3"
                      >
                        清空
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleFormChange('translation', editData.translation + ' ')}
                        className="text-green-500 hover:text-green-700"
                      >
                        添加空格
                      </button>
                    </div>
                    <span>{editData.translation ? editData.translation.length : 0} / 500 字</span>
                  </div>
                </div>
              ) : (
                <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                  <p className="text-gray-800">
                    {comment.translation ? (
                      translationNeedsTruncate && !expanded ? comment.translation.substring(0, 150) + '...' : comment.translation
                    ) : (
                      <span className="text-gray-400 italic">暂无译文</span>
                    )}
                  </p>
                  {translationNeedsTruncate && (
                    <button
                      onClick={() => setExpanded(!expanded)}
                      className="text-sm text-green-600 hover:text-green-700 mt-2"
                    >
                      {expanded ? '收起' : '展开更多'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* 底部操作栏 */}
      <div className="flex flex-wrap justify-between items-center pt-4 border-t border-gray-100">
        <div className="text-xs text-gray-500">
          分析时间: {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
          {isEditing && <span className="text-primary-600 ml-2">• 编辑中</span>}
        </div>
        <div className="flex space-x-2 mt-2 sm:mt-0">
          {!isEditing && (
            <>
              <button 
                onClick={handleEditStart}
                className="text-xs text-gray-500 hover:text-primary-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors flex items-center"
              >
                <span className="mr-1">✏️</span> 编辑
              </button>
              <button 
                onClick={handleDownloadAsImage}
                className="text-xs text-gray-500 hover:text-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors flex items-center"
              >
                <span className="mr-1">🖼️</span> 下载图片
              </button>
              <button className="text-xs text-gray-500 hover:text-primary-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors flex items-center">
                <span className="mr-1">👍</span> 有用
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommentGroup;