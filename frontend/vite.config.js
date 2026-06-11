import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.VITE_API_URL || 'http://localhost:8211'

  return {
    plugins: [react()],
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          logLevel: 'error',
          configure: (proxy) => {
            proxy.on('error', (err, req, res) => {
              console.error(`[Proxy Error] ${req.method} ${req.url} -> ${apiTarget}: ${err.message}`)
              if (!res.headersSent) {
                res.writeHead(503, { 'Content-Type': 'application/json' })
                res.end(JSON.stringify({
                  detail: `后端服务不可用：${apiTarget}${req.url}，错误：${err.message}。请检查后端是否已启动，或修改 .env.development 中的 VITE_API_URL。`
                }))
              }
            })
            proxy.on('proxyReq', (proxyReq, req) => {
              console.log(`[Proxy] ${req.method} ${req.url} -> ${apiTarget}${req.url}`)
            })
          },
        },
      },
    },
    preview: {
      port: 3000,
    },
  }
})
