import React, { useState, useRef, useEffect } from 'react';
import { analyzeImageWithOllama, testOllamaConnection } from '../utils/ollamaService';

const ImageUploader = ({ onImageAnalyzed, isLoading, setIsLoading }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [connectionStatus, setConnectionStatus] = useState({ connected: false, checking: true });
  const [progress, setProgress] = useState({ percent: 0, message: '' });
  const [logs, setLogs] = useState([]);
  const fileInputRef = useRef(null);

  // 初始化时检查Ollama连接
  useEffect(() => {
    checkOllamaConnection();
  }, []);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = { timestamp, message, type };
    console.log(`[${type}] ${message}`);
    setLogs(prev => [logEntry, ...prev].slice(0, 10));
  };

  // 测试Ollama连接
  const checkOllamaConnection = async () => {
    setConnectionStatus(prev => ({ ...prev, checking: true }));
    addLog('正在检查Ollama连接...', 'info');
    
    try {
      const result = await testOllamaConnection();
      
      if (result.connected) {
        if (result.hasModel) {
          addLog(`✅ Ollama连接成功！找到 qwen3-vl:8b 模型`, 'success');
        } else {
          addLog(`✅ Ollama连接成功，但未找到 qwen3-vl:8b 模型`, 'warning');
          addLog(`请运行: ollama pull qwen3-vl:8b`, 'warning');
        }
        
        if (result.availableModels) {
          addLog(`可用模型: ${result.availableModels.join(', ')}`, 'info');
        }
      } else {
        addLog(`❌ Ollama连接失败: ${result.error}`, 'error');
        
        // 提供具体的错误解决建议
        if (result.error.includes('Failed to fetch') || result.error.includes('NetworkError')) {
          addLog('无法连接到Ollama服务，请确保 ollama serve 正在运行', 'error');
          addLog('在终端运行: ollama serve', 'error');
        }
      }
      
      setConnectionStatus({
        connected: result.connected,
        checking: false,
        hasModel: result.hasModel,
        ...result
      });
      
      return result.connected;
    } catch (error) {
      addLog(`❌ 连接检查异常: ${error.message}`, 'error');
      setConnectionStatus({
        connected: false,
        checking: false,
        error: error.message
      });
      return false;
    }
  };

  // 处理图片选择
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.match('image.*')) {
      alert('请选择图片文件');
      return;
    }

    // 验证文件大小 (限制10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('图片大小不能超过10MB');
      return;
    }

    setSelectedImage(file);
    addLog(`选择图片: ${file.name} (${(file.size / 1024).toFixed(1)}KB)`, 'info');
    
    // 创建预览URL
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target.result);
    };
    reader.readAsDataURL(file);
  };

  // 处理上传按钮点击
  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  // 处理AI分析
  const handleAnalyze = async () => {
    if (!selectedImage) {
      alert('请先选择一张图片');
      return;
    }

    // 清空日志和进度
    setLogs([]);
    setProgress({ percent: 0, message: '开始分析...' });
    
    // 检查Ollama连接
    addLog('检查Ollama连接...', 'info');
    const isConnected = await checkOllamaConnection();
    
    if (!isConnected) {
      addLog('无法连接到Ollama，使用模拟数据进行演示...', 'warning');
      // 即使连接失败，也使用模拟数据继续演示
    }

    setIsLoading(true);
    
    try {
      addLog('开始AI分析流程...', 'info');
      
      // 更新进度回调
      const handleProgress = (percent, message) => {
        setProgress({ percent, message });
        addLog(`${percent}%: ${message}`, 'info');
      };

      // 调用分析函数
      const comments = await analyzeImageWithOllama(selectedImage, handleProgress);
      
      addLog(`✅ 分析完成！识别到 ${comments.length} 条评论`, 'success');
      
      // 更新结果
      onImageAnalyzed(comments);
      
      // 显示成功消息
      setProgress({ percent: 100, message: '分析完成！' });
      
      // 3秒后重置进度
      setTimeout(() => {
        setProgress({ percent: 0, message: '' });
        setIsLoading(false);
      }, 3000);
      
    } catch (error) {
      console.error('分析失败:', error);
      addLog(`❌ 分析失败: ${error.message}`, 'error');
      alert(`分析失败:\n${error.message}\n\n使用模拟数据进行演示。`);
      
      // 显示模拟数据供测试
      addLog('显示模拟数据供参考...', 'warning');
      const mockData = [
        { username: '小红书用户_12345', text: 'This product is amazing!', translation: '这个产品太棒了！' },
        { username: '美妆达人_88', text: 'The color is perfect.', translation: '这个颜色很完美。' },
        { username: '护肤小能手', text: 'Can sensitive skin use this?', translation: '敏感肌可以用这个吗？' },
      ];
      onImageAnalyzed(mockData);
      
      setProgress({ percent: 0, message: '使用模拟数据' });
      setIsLoading(false);
    }
  };

  // 手动测试Ollama连接
  const handleTestConnection = async () => {
    addLog('手动测试Ollama连接...', 'info');
    await checkOllamaConnection();
  };

  // 渲染连接状态
  const renderConnectionStatus = () => {
    if (connectionStatus.checking) {
      return (
        <div className="flex items-center">
          <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2 animate-pulse"></div>
          <span>检测中...</span>
        </div>
      );
    }
    
    if (connectionStatus.connected) {
      const hasModel = connectionStatus.hasModel;
      return (
        <div className="flex items-center">
          <div className={`w-3 h-3 rounded-full mr-2 ${hasModel ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
          <div>
            <span className={`font-medium ${hasModel ? 'text-green-700' : 'text-yellow-700'}`}>
              {hasModel ? '已连接' : '模型未找到'}
            </span>
            <span className="text-gray-500 text-sm ml-2">
              (qwen3-vl:8b{hasModel ? '' : ' 未安装'})
            </span>
          </div>
        </div>
      );
    }
    
    return (
      <div className="flex items-center">
        <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
        <span className="text-red-700 font-medium">未连接</span>
      </div>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">评论截图分析</h2>
        <p className="text-gray-600 mb-4">使用 qwen3-vl:8b 模型识别图片中的评论并自动翻译</p>
        
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div className="flex items-center">
            <span className="text-gray-500 mr-3">Ollama状态:</span>
            {renderConnectionStatus()}
          </div>
          
          <button
            onClick={handleTestConnection}
            disabled={connectionStatus.checking}
            className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-lg transition-colors"
          >
            {connectionStatus.checking ? '检测中...' : '重新检测'}
          </button>
        </div>
        
        {/* 连接帮助信息 */}
        {!connectionStatus.connected && !connectionStatus.checking && (
          <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <h4 className="font-medium text-yellow-800 mb-2 flex items-center">
              <span className="mr-2">🔧</span> 连接问题解决
            </h4>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>1. 确保Ollama服务已启动: <code className="bg-yellow-100 px-1 rounded">ollama serve</code></li>
              <li>2. 下载模型: <code className="bg-yellow-100 px-1 rounded">ollama pull qwen3-vl:8b</code></li>
              <li>3. 检查11434端口是否可用: <code className="bg-yellow-100 px-1 rounded">curl http://localhost:11434/api/tags</code></li>
              <li>4. 如果遇到CORS错误，请允许浏览器跨域访问</li>
            </ul>
          </div>
        )}
        
        {/* 模型信息 */}
        {connectionStatus.connected && connectionStatus.hasModel && (
          <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
            <h4 className="font-medium text-green-800 mb-2 flex items-center">
              <span className="mr-2">✅</span> 准备就绪
            </h4>
            <p className="text-sm text-green-700">
              qwen3-vl:8b 模型已就绪，可以开始分析图片！单次分析约需1-3分钟。
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 上传区域 */}
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-card p-6">
          <div 
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
              previewUrl 
                ? 'border-primary-500 bg-primary-50' 
                : 'border-gray-300 hover:border-primary-500 hover:bg-primary-50'
            }`}
            onClick={handleUploadClick}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageSelect}
              accept="image/*"
              className="hidden"
            />
            
            {previewUrl ? (
              <div className="relative">
                <img 
                  src={previewUrl} 
                  alt="预览" 
                  className="max-h-72 mx-auto rounded-lg shadow-md"
                />
                <div className="mt-4">
                  <p className="text-green-600 font-medium">
                    ✓ 图片已选择: {selectedImage?.name}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    点击重新选择图片
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="text-6xl mb-4">📸</div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">上传评论截图</h3>
                <p className="text-gray-500 mb-4">点击或拖拽图片到此处</p>
                <p className="text-sm text-gray-400">支持 JPG, PNG 格式，最大 10MB</p>
              </>
            )}
          </div>

          {/* 进度条 */}
          {isLoading && progress.percent > 0 && (
            <div className="mt-6">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>{progress.message}</span>
                <span>{progress.percent}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className="bg-gradient-to-r from-primary-500 to-pink-500 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                ></div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 mt-6">
            <button
              onClick={handleUploadClick}
              disabled={isLoading}
              className="flex-1 bg-white border border-gray-300 text-gray-700 py-3 px-6 rounded-xl font-medium hover:bg-gray-50 transition-colors duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="mr-2">📁</span> 选择图片
            </button>
            
            <button
              onClick={handleAnalyze}
              disabled={!selectedImage || isLoading}
              className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all duration-300 flex items-center justify-center ${
                selectedImage && !isLoading
                  ? 'bg-gradient-to-r from-primary-600 to-pink-600 text-white hover:shadow-lg hover:scale-[1.02]'
                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  AI分析中...
                </>
              ) : (
                <>
                  <span className="mr-2">🤖</span> 传给AI分析
                </>
              )}
            </button>
          </div>

          {/* 日志面板 */}
          {logs.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-700">分析日志</h4>
                <button 
                  onClick={() => setLogs([])}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  清空
                </button>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 max-h-48 overflow-y-auto">
                {logs.map((log, index) => (
                  <div 
                    key={index} 
                    className={`text-xs font-mono py-1 border-b border-gray-100 last:border-0 ${
                      log.type === 'error' ? 'text-red-600' :
                      log.type === 'success' ? 'text-green-600' :
                      log.type === 'warning' ? 'text-yellow-600' : 'text-gray-600'
                    }`}
                  >
                    <span className="text-gray-400">[{log.timestamp}]</span> {log.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 说明区域 */}
        <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl shadow-card p-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
            <span className="mr-2">📝</span> 使用说明
          </h3>
          
          <div className="mb-6">
            <div className="flex items-center mb-3 p-3 bg-blue-50 rounded-lg">
              <div className="text-3xl mr-3">🤖</div>
              <div>
                <h4 className="font-medium text-gray-800">AI模型</h4>
                <p className="text-sm text-gray-600">使用 qwen3-vl:8b 进行视觉识别和翻译</p>
              </div>
            </div>
            
            <ul className="space-y-3">
              <li className="flex items-start animate-fade-in" style={{ animationDelay: '0.1s' }}>
                <div className="bg-primary-100 text-primary-600 rounded-full w-6 h-6 flex items-center justify-center mr-3 flex-shrink-0">1</div>
                <div>
                  <span className="text-gray-700 font-medium">上传截图</span>
                  <p className="text-gray-600 text-sm">选择评论区的清晰截图</p>
                </div>
              </li>
              <li className="flex items-start animate-fade-in" style={{ animationDelay: '0.2s' }}>
                <div className="bg-primary-100 text-primary-600 rounded-full w-6 h-6 flex items-center justify-center mr-3 flex-shrink-0">2</div>
                <div>
                  <span className="text-gray-700 font-medium">AI分析</span>
                  <p className="text-gray-600 text-sm">qwen3-vl:8b 识别图片并翻译评论</p>
                </div>
              </li>
              <li className="flex items-start animate-fade-in" style={{ animationDelay: '0.3s' }}>
                <div className="bg-primary-100 text-primary-600 rounded-full w-6 h-6 flex items-center justify-center mr-3 flex-shrink-0">3</div>
                <div>
                  <span className="text-gray-700 font-medium">查看结果</span>
                  <p className="text-gray-600 text-sm">在右侧查看分析结果和翻译</p>
                </div>
              </li>
            </ul>
          </div>
          
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
              <h4 className="font-medium text-blue-800 mb-2 flex items-center">
                <span className="mr-2">⚡</span> 性能提示
              </h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• 使用清晰、文字对比度高的截图</li>
                <li>• qwen3-vl:8b 需要约10GB显存</li>
                <li>• 单次分析约需1-3分钟</li>
                <li>• 确保网络稳定，避免中断</li>
              </ul>
            </div>
            
            <div className="p-4 bg-green-50 rounded-lg border border-green-100">
              <h4 className="font-medium text-green-800 mb-2 flex items-center">
                <span className="mr-2">🛠️</span> 故障排除
              </h4>
              <div className="text-sm text-green-700 space-y-1">
                <p>如果遇到CORS错误，在浏览器地址栏输入：</p>
                <code className="block bg-green-100 p-2 rounded text-xs mt-1">
                  chrome://flags/#block-insecure-private-network-requests
                </code>
                <p className="mt-1">然后将设置改为 "Disabled"</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageUploader;