import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const initializeApp = () => {
  console.log('评论分析器初始化...');
  console.log('版本: 1.0.0');
  console.log('Ollama模型: qwen3-vl:8b');
  console.log('开发服务器: http://localhost:5173');
  
  // 检查环境
  if (import.meta.env.DEV) {
    console.log('开发模式: 已启用热重载和代理');
  }
};

initializeApp();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
