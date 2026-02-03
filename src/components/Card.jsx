import React from 'react';

const Card = ({ title, children, className = '', icon, gradient = false }) => {
  const gradientClass = gradient 
    ? 'bg-gradient-to-br from-white to-blue-50' 
    : 'bg-white';

  return (
    <div className={`${gradientClass} rounded-2xl shadow-card p-6 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] ${className}`}>
      {title && (
        <div className="flex items-center mb-4 pb-3 border-b border-gray-100">
          {icon && (
            <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center mr-3">
              <span className="text-primary-600 text-lg">{icon}</span>
            </div>
          )}
          <h3 className="text-xl font-semibold text-gray-800">{title}</h3>
        </div>
      )}
      <div className="text-gray-600">
        {children || (
          <div className="text-center py-8">
            <div className="text-5xl mb-4 text-gray-300">📊</div>
            <p className="text-gray-500 font-medium">数据分析卡片</p>
            <p className="text-sm text-gray-400 mt-2">这里将显示评论的分析统计数据</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Card;