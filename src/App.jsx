import React, { useState, useEffect } from 'react';
import ImageUploader from './components/ImageUploader';
import TextDisplay from './components/TextDisplay';
import Card from './components/Card';
import './App.css';

function App() {
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    totalComments: 0,
    avgLength: 0,
    hasTranslation: false,
  });

  // 从localStorage加载历史数据
  useEffect(() => {
    const savedComments = localStorage.getItem('xiaohongshu_comments');
    if (savedComments) {
      const parsedComments = JSON.parse(savedComments);
      setComments(parsedComments);
      updateStats(parsedComments);
    }
  }, []);

  // 监听评论更新事件
  useEffect(() => {
    const handleCommentUpdated = (event) => {
      const { index, updatedComment } = event.detail;
      const updatedComments = [...comments];
      updatedComments[index] = updatedComment;
      
      setComments(updatedComments);
      updateStats(updatedComments);
      
      // 保存到localStorage
      localStorage.setItem('xiaohongshu_comments', JSON.stringify(updatedComments));
    };

    window.addEventListener('commentUpdated', handleCommentUpdated);
    
    return () => {
      window.removeEventListener('commentUpdated', handleCommentUpdated);
    };
  }, [comments]);

  // 更新统计信息
  const updateStats = (commentList) => {
    const total = commentList.length;
    const avgLength = total > 0 
      ? Math.round(commentList.reduce((sum, c) => sum + (c.text?.length || 0), 0) / total)
      : 0;
    const hasTranslation = commentList.some(c => c.translation && c.translation !== c.text);
    
    setStats({
      totalComments: total,
      avgLength,
      hasTranslation,
    });
  };

  // 处理图片分析完成
  const handleImageAnalyzed = (analyzedComments) => {
    setComments(analyzedComments);
    updateStats(analyzedComments);
    
    // 保存到localStorage
    localStorage.setItem('xiaohongshu_comments', JSON.stringify(analyzedComments));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-red-500 rounded-xl flex items-center justify-center text-white font-bold text-xl mr-3">
                红
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">评论分析器</h1>
                <p className="text-gray-600 text-sm">AI视觉模型驱动的评论提取与翻译工具 • 支持编辑和下载</p>
              </div>
            </div>
            <div className="text-sm text-gray-500">
              当前为演示模式
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* 图片上传和分析区域 */}
        <div className="mb-10">
          <ImageUploader 
            onImageAnalyzed={handleImageAnalyzed}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
          />
        </div>

        {/* 编辑提示 */}
        {comments.length > 0 && (
          <div className="mb-6 p-4 bg-green-50 rounded-xl border border-green-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                <span className="text-green-600 text-xl">✏️</span>
              </div>
              <div>
                <p className="text-green-800 font-medium">编辑和下载功能已启用</p>
                <p className="text-green-700 text-sm">
                  点击评论上的"编辑"按钮可修正AI识别错误 • 点击"下载图片"可将评论保存为图片
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 主内容区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧卡片区域 */}
          <div className="lg:col-span-1 space-y-8">
            <Card title="分析统计">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-700">评论总数</span>
                  <span className="text-2xl font-bold text-primary-600">{stats.totalComments}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-700">平均长度</span>
                  <span className="text-2xl font-bold text-blue-600">{stats.avgLength} 字</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-700">翻译状态</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    stats.hasTranslation 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {stats.hasTranslation ? '已翻译' : '未翻译'}
                  </span>
                </div>
              </div>
            </Card>

            <Card title="AI工作流">
              <div className="space-y-4">
                <div className="flex items-center p-3 bg-blue-50 rounded-lg">
                  <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mr-3">1</div>
                  <div>
                    <p className="font-medium text-gray-800">图片识别</p>
                    <p className="text-sm text-gray-600">使用视觉模型提取文字</p>
                  </div>
                </div>
                <div className="flex items-center p-3 bg-green-50 rounded-lg">
                  <div className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center mr-3">2</div>
                  <div>
                    <p className="font-medium text-gray-800">文本解析</p>
                    <p className="text-sm text-gray-600">分离用户名和评论</p>
                  </div>
                </div>
                <div className="flex items-center p-3 bg-purple-50 rounded-lg">
                  <div className="w-8 h-8 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mr-3">3</div>
                  <div>
                    <p className="font-medium text-gray-800">翻译处理</p>
                    <p className="text-sm text-gray-600">将评论翻译为中文</p>
                  </div>
                </div>
                <div className="flex items-center p-3 bg-yellow-50 rounded-lg">
                  <div className="w-8 h-8 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mr-3">4</div>
                  <div>
                    <p className="font-medium text-gray-800">编辑与下载</p>
                    <p className="text-sm text-gray-600">支持编辑和下载为图片</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card title="使用提示">
              <ul className="space-y-3 text-sm">
                <li className="flex items-start">
                  <span className="text-primary-600 mr-2">•</span>
                  <span>确保截图清晰，文字可辨认</span>
                </li>
                <li className="flex items-start">
                  <span className="text-primary-600 mr-2">•</span>
                  <span>可同时识别多个用户评论</span>
                </li>
                <li className="flex items-start">
                  <span className="text-primary-600 mr-2">•</span>
                  <span>点击"编辑"可修正AI识别错误</span>
                </li>
                <li className="flex items-start">
                  <span className="text-primary-600 mr-2">•</span>
                  <span>支持修改用户名、原文和译文</span>
                </li>
                <li className="flex items-start">
                  <span className="text-primary-600 mr-2">•</span>
                  <span>点击"下载图片"可将评论保存为图片</span>
                </li>
              </ul>
            </Card>
          </div>

          {/* 右侧评论展示区域 */}
          <div className="lg:col-span-2">
            <TextDisplay comments={comments} />
          </div>
        </div>
      </main>

      <footer className="mt-12 py-6 border-t border-gray-200 bg-white">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-600">
            评论分析器 • 支持编辑和图片下载 • {new Date().getFullYear()}
          </p>
          <p className="text-sm text-gray-500 mt-2">
            本工具仅供学习研究使用，请勿用于商业用途
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;