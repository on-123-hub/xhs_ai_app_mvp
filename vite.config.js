import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],

  server: {
    port: 5173,
    host: true,
    // 注意：由于浏览器的CORS限制，我们使用直接连接可能会遇到跨域问题
    // 如果遇到CORS问题，取消下面的代理配置注释
    
    proxy: {
      '/api': {
        target: 'http://localhost:11434',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/api'),
      },
    },
  },
  // 优化依赖
  optimizeDeps: {
    exclude: ['ollama'],
  },
})
