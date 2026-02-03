import React, { useState } from 'react';
import CommentGroup from './CommentGroup';

const TextDisplay = ({ comments }) => {
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  if (!comments || comments.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-card p-8 h-full">
        <div className="text-center py-12">
          <div className="text-5xl mb-6 text-gray-300">💬</div>
          <h3 className="text-xl font-medium text-gray-500 mb-3">暂无评论数据</h3>
          <p className="text-gray-400 max-w-md mx-auto">
            上传评论截图后，AI分析的结果将显示在这里
          </p>
        </div>
      </div>
    );
  }

  // 过滤和搜索
  const filteredComments = comments.filter(comment => {
    const matchesSearch = searchTerm === '' || 
      comment.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comment.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (comment.translation && comment.translation.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (filter === 'translated') {
      return matchesSearch && comment.translation && comment.translation !== comment.text;
    } else if (filter === 'original') {
      return matchesSearch && (!comment.translation || comment.translation === comment.text);
    }
    
    return matchesSearch;
  });

  // 统计信息
  const totalComments = comments.length;
  const translatedCount = comments.filter(c => c.translation && c.translation !== c.text).length;

  // 批量下载所有评论为图片
  const handleBatchDownload = async () => {
    try {
      const { downloadCommentsAsImages } = await import('../utils/imageDownloader');
      
      if (window.confirm(`确定要下载全部 ${totalComments} 条评论为图片吗？`)) {
        const results = await downloadCommentsAsImages(comments);
        const successCount = results.filter(r => r.success).length;
        
        if (successCount === totalComments) {
          alert(`成功下载 ${successCount} 张评论图片！`);
        } else {
          alert(`下载完成，成功 ${successCount} 张，失败 ${totalComments - successCount} 张。`);
        }
      }
    } catch (error) {
      console.error('批量下载失败:', error);
      alert('批量下载失败，请检查控制台错误信息');
    }
  };

  // 下载选中的评论为图片
  const handleDownloadSelected = async () => {
    if (filteredComments.length === 0) {
      alert('没有可下载的评论');
      return;
    }
    
    try {
      const { downloadCommentsAsImages } = await import('../utils/imageDownloader');
      
      if (window.confirm(`确定要下载筛选出的 ${filteredComments.length} 条评论为图片吗？`)) {
        const results = await downloadCommentsAsImages(filteredComments);
        const successCount = results.filter(r => r.success).length;
        
        if (successCount === filteredComments.length) {
          alert(`成功下载 ${successCount} 张评论图片！`);
        } else {
          alert(`下载完成，成功 ${successCount} 张，失败 ${filteredComments.length - successCount} 张。`);
        }
      }
    } catch (error) {
      console.error('下载失败:', error);
      alert('下载失败，请检查控制台错误信息');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-card p-6 h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">评论分析结果</h2>
          <p className="text-gray-600">共识别到 {comments.length} 条评论，{translatedCount} 条已翻译</p>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={handleDownloadSelected}
            className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl font-medium hover:bg-blue-100 transition-colors flex items-center"
          >
            <span className="mr-2">🖼️</span> 下载筛选
          </button>
          <button 
            onClick={handleBatchDownload}
            className="bg-primary-50 text-primary-600 px-4 py-2 rounded-xl font-medium hover:bg-primary-100 transition-colors flex items-center"
          >
            <span className="mr-2">📥</span> 全部下载
          </button>
        </div>
      </div>
      
      <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
        <div className="flex items-center">
          <div className="text-blue-500 mr-3">ℹ️</div>
          <div>
            <p className="text-blue-800 font-medium">编辑和下载功能已启用！</p>
            <p className="text-blue-700 text-sm">
              点击评论上的"编辑"按钮可修正AI识别错误，点击"下载图片"可将单个评论保存为高清图片
            </p>
          </div>
        </div>
      </div>
      
      {/* 搜索和过滤区域 */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* 搜索框 */}
          <div className="flex-1">
            <div className="relative">
              <input
                type="text"
                placeholder="搜索评论内容..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <div className="absolute left-3 top-3 text-gray-400">
                🔍
              </div>
            </div>
          </div>
          
          {/* 过滤器 */}
          <div className="flex bg-gray-100 p-1 rounded-xl">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'all' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              全部 ({totalComments})
            </button>
            <button
              onClick={() => setFilter('translated')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'translated' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              已翻译 ({translatedCount})
            </button>
            <button
              onClick={() => setFilter('original')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'original' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              原文 ({totalComments - translatedCount})
            </button>
          </div>
        </div>
        
        {/* 搜索结果提示 */}
        {searchTerm && (
          <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-100">
            <p className="text-yellow-800 text-sm">
              搜索 "<span className="font-medium">{searchTerm}</span>"，找到 {filteredComments.length} 条结果
              <button 
                onClick={() => setSearchTerm('')}
                className="ml-2 text-yellow-600 hover:text-yellow-800 underline"
              >
                清除搜索
              </button>
            </p>
          </div>
        )}
      </div>
      
      <div className="overflow-y-auto pr-2" style={{ maxHeight: 'calc(100vh - 300px)' }}>
        {filteredComments.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4 text-gray-300">🔍</div>
            <p className="text-gray-500">没有找到匹配的评论</p>
            <p className="text-gray-400 text-sm mt-2">尝试修改搜索词或筛选条件</p>
          </div>
        ) : (
          <div>
            {filteredComments.map((comment, index) => (
              <CommentGroup key={index} comment={comment} index={index} />
            ))}
          </div>
        )}
      </div>
      
      <div className="mt-6 pt-4 border-t border-gray-200 text-center">
        <p className="text-sm text-gray-500">
          显示 {filteredComments.length} 条评论，共 {totalComments} 条 • 支持编辑和图片下载
        </p>
      </div>
    </div>
  );
};

export default TextDisplay;