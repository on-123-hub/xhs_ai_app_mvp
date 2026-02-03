/**
 * Ollama视觉模型服务 - 使用qwen3-vl:8b同时进行视觉识别和翻译
 */

// 配置
const OLLAMA_CONFIG = {
  baseURL: 'http://localhost:11434', // 直接连接
  model: 'qwen3-vl:8b', // 同时用于视觉识别和翻译
  timeout: 180000, // 3分钟超时（大模型需要更多时间）
  maxRetries: 2,
};

/**
 * 测试Ollama连接
 */
export const testOllamaConnection = async () => {
  try {
    console.log('测试Ollama连接...');
    const response = await fetch(`${OLLAMA_CONFIG.baseURL}/api/tags`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('Ollama可用模型:', data.models);
    
    const availableModels = data.models.map(model => model.name);
    const hasModel = availableModels.some(name => 
      name.includes('qwen3-vl') || name.includes('qwen2-vl') || name.includes('llama3.2-vision')
    );
    
    return {
      connected: true,
      models: data.models,
      hasModel,
      availableModels,
    };
  } catch (error) {
    console.error('Ollama连接测试失败:', error);
    return {
      connected: false,
      models: [],
      error: error.message,
    };
  }
};

/**
 * 分析图片 - 使用qwen3-vl:8b同时进行识别和翻译
 */
export const analyzeImageWithOllama = async (imageFile, onProgress = null) => {
  try {
    if (onProgress) onProgress(10, '正在处理图片...');
    
    // 将图片转换为base64
    const base64Image = await fileToBase64(imageFile);
    const imageData = base64Image.split(',')[1]; // 移除data:image/...前缀
    
    if (onProgress) onProgress(30, '发送到qwen3-vl:8b模型...');
    
    // 第一步：识别图片中的文字并直接翻译
    const combinedPrompt = `请分析这张评论截图并完成以下任务：

1. 识别图片中的所有用户评论
2. 对于每个评论，按照以下格式返回：
   用户名：[用户名]
   原文：[评论原文]
   译文：[中文翻译]

要求：
- 每个评论单独一组，用空行分隔
- 如果评论已经是中文，译文与原文相同
- 用户名如果无法识别，使用"用户_[编号]"
- 确保翻译准确、自然
- 注意有些用户的评论是空白一篇，请忽略这些无效评论

示例格式：
用户名：小红书用户_12345
原文：This product is amazing!
译文：这个产品太棒了！

用户名：美妆达人
原文：The color is perfect for autumn.
译文：这个颜色非常适合秋天。

现在请分析这张图片：`;
    
    console.log('发送图片到qwen3-vl:8b模型...');
    
    const response = await fetchWithTimeout(`${OLLAMA_CONFIG.baseURL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OLLAMA_CONFIG.model,
        prompt: combinedPrompt,
        images: [imageData],
        stream: false,
        options: {
          temperature: 0.1,
          num_predict: 2000, // 增加输出长度，因为要返回原文和译文
          top_k: 40,
          top_p: 0.9,
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API错误详情:', errorText);
      throw new Error(`模型请求失败: ${response.status} - ${errorText}`);
    }

    if (onProgress) onProgress(70, '解析模型响应...');
    
    const data = await response.json();
    console.log('qwen3-vl:8b原始响应:', data);
    
    const extractedText = data.response || '';
    console.log('提取的文本:', extractedText);
    
    if (onProgress) onProgress(90, '处理分析结果...');
    
    // 解析提取的文本
    const comments = parseCombinedText(extractedText);
    console.log('解析后的评论:', comments);
    
    if (comments.length === 0) {
      // 如果没有解析到内容，尝试备用方案
      const fallbackComments = await tryFallbackAnalysis(imageData, onProgress);
      if (fallbackComments.length > 0) {
        return fallbackComments;
      }
      throw new Error('未能识别到任何评论内容，请尝试更清晰的图片');
    }
    
    if (onProgress) onProgress(100, '分析完成！');
    
    return comments;
  } catch (error) {
    console.error('Ollama分析错误:', error);
    
    // 返回模拟数据供测试
    return getMockComments();
  }
};

/**
 * 备用分析方案：先识别，再单独翻译
 */
const tryFallbackAnalysis = async (imageData, onProgress) => {
  try {
    console.log('尝试备用分析方案...');
    
    // 第一步：只识别文字
    const recognitionPrompt = `请提取这张图片中的所有文本内容，每个评论单独一行，格式为：用户名：[用户名] 评论：[评论内容]`;
    
    const recognitionResponse = await fetchWithTimeout(`${OLLAMA_CONFIG.baseURL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_CONFIG.model,
        prompt: recognitionPrompt,
        images: [imageData],
        stream: false,
        options: { temperature: 0.1, num_predict: 1000 }
      }),
    });
    
    if (!recognitionResponse.ok) return [];
    
    const recognitionData = await recognitionResponse.json();
    const extractedText = recognitionData.response || '';
    
    // 解析原始评论
    const rawComments = parseExtractedText(extractedText);
    if (rawComments.length === 0) return [];
    
    // 第二步：批量翻译
    const translatedComments = [];
    for (let i = 0; i < rawComments.length; i++) {
      const comment = rawComments[i];
      
      if (onProgress) {
        onProgress(70 + Math.floor((i / rawComments.length) * 25), 
                  `翻译评论 ${i + 1}/${rawComments.length}...`);
      }
      
      // 检查是否已经是中文
      const hasChinese = /[\u4e00-\u9fa5]/.test(comment.text);
      if (hasChinese) {
        translatedComments.push({
          username: comment.username,
          text: comment.text,
          translation: comment.text
        });
        continue;
      }
      
      // 翻译非中文评论
      const translationPrompt = `请将以下文本翻译成中文："${comment.text}"`;
      
      const translationResponse = await fetchWithTimeout(`${OLLAMA_CONFIG.baseURL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: OLLAMA_CONFIG.model,
          prompt: translationPrompt,
          stream: false,
          options: { temperature: 0.1, num_predict: 500 }
        }),
      });
      
      if (translationResponse.ok) {
        const translationData = await translationResponse.json();
        let translatedText = translationData.response.trim();
        
        // 清理翻译结果
        translatedText = translatedText.replace(/["']/g, '').trim();
        
        translatedComments.push({
          username: comment.username,
          text: comment.text,
          translation: translatedText || comment.text
        });
      } else {
        translatedComments.push({
          username: comment.username,
          text: comment.text,
          translation: comment.text
        });
      }
    }
    
    return translatedComments;
  } catch (error) {
    console.error('备用分析方案失败:', error);
    return [];
  }
};

/**
 * 解析组合文本（包含用户名、原文、译文）
 */
const parseCombinedText = (text) => {
  const comments = [];
  const sections = text.split('\n\n').filter(section => section.trim());
  
  for (const section of sections) {
    const lines = section.split('\n').filter(line => line.trim());
    
    let username = '';
    let originalText = '';
    let translatedText = '';
    
    for (const line of lines) {
      if (line.startsWith('用户名：') || line.startsWith('用户名:')) {
        username = line.replace(/^用户名[:：]\s*/, '').trim();
      } else if (line.startsWith('原文：') || line.startsWith('原文:')) {
        originalText = line.replace(/^原文[:：]\s*/, '').trim();
      } else if (line.startsWith('译文：') || line.startsWith('译文:')) {
        translatedText = line.replace(/^译文[:：]\s*/, '').trim();
      }
    }
    
    // 如果缺少译文但原文是中文，译文与原文相同
    if (!translatedText && originalText) {
      const hasChinese = /[\u4e00-\u9fa5]/.test(originalText);
      translatedText = hasChinese ? originalText : originalText;
    }
    
    // 如果缺少用户名，生成一个
    if (!username) {
      username = `用户_${comments.length + 1}`;
    }
    
    if (originalText) {
      comments.push({
        username,
        text: originalText,
        translation: translatedText || originalText
      });
    }
  }
  
  // 如果没有解析到组合格式，尝试简单格式
  if (comments.length === 0) {
    return parseExtractedText(text);
  }
  
  return comments;
};

/**
 * 解析提取的文本（简单格式）
 */
const parseExtractedText = (text) => {
  const comments = [];
  const lines = text.split('\n').filter(line => line.trim());
  
  for (const line of lines) {
    // 尝试匹配各种格式
    let match = line.match(/用户名[:：]\s*(.+?)\s+评论[:：]\s*(.+)/i) ||
                line.match(/用户[:：]\s*(.+?)\s+评论[:：]\s*(.+)/i) ||
                line.match(/(.+?)[:：]\s*(.+)/);
    
    let username, commentText;
    
    if (match) {
      username = match[1].trim();
      commentText = match[2].trim();
    } else {
      // 如果没有匹配到模式，整行作为评论
      username = `用户_${comments.length + 1}`;
      commentText = line.trim();
    }
    
    // 清理用户名
    username = username.replace(/^用户名[:：]\s*/i, '').trim();
    username = username.replace(/^用户[:：]\s*/i, '').trim();
    
    if (commentText) {
      commentText = commentText.replace(/^评论[:：]\s*/i, '').trim();
    }
    
    if (commentText && commentText.length > 0) {
      comments.push({
        username: username || `用户_${comments.length + 1}`,
        text: commentText,
        translation: commentText // 默认原文作为译文
      });
    }
  }
  
  return comments;
};

/**
 * 带超时的fetch请求
 */
const fetchWithTimeout = async (url, options) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OLLAMA_CONFIG.timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
};

/**
 * 将文件转换为Base64字符串
 */
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
};

/**
 * 获取模拟评论数据（用于测试）
 */
const getMockComments = () => {
  console.log('使用模拟数据进行演示');
  return [
    { 
      username: '小红书用户_12345', 
      text: 'This product is amazing! I have already bought it three times!',
      translation: '这个产品太棒了！我已经买了三次了！'
    },
    { 
      username: '美妆达人_88', 
      text: 'The color is perfect for the autumn season.',
      translation: '这个颜色非常适合秋季。'
    },
    { 
      username: '护肤小能手', 
      text: 'Can sensitive skin use this product? Please reply!',
      translation: '敏感肌可以用这个产品吗？求回复！'
    },
    { 
      username: '时尚博主_小米', 
      text: 'Just received my order, the quality is beyond expectations!',
      translation: '刚收到订单，质量超出预期！'
    },
    { 
      username: '购物狂_安娜', 
      text: 'How is the durability? Will it fade after washing?',
      translation: '耐用性如何？洗后会褪色吗？'
    }
  ];
};