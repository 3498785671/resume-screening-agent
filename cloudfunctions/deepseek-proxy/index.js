'use strict'

// DeepSeek 代理云函数（HTTP 形态）：持有 API Key（环境变量），前端只调用本函数
const http = require('http')

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS, GET')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'method not allowed' }))
    return
  }

  let raw = ''
  req.on('data', (chunk) => (raw += chunk))
  req.on('end', async () => {
    try {
      const { system, user } = JSON.parse(raw || '{}')
      const apiKey = process.env.DEEPSEEK_API_KEY
      if (!apiKey) {
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: '服务端未配置 DEEPSEEK_API_KEY' }))
        return
      }

      const upstream = await fetch(DEEPSEEK_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash',
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature: 0.1,
          response_format: { type: 'json_object' },
          stream: false,
        }),
      })

      const text = await upstream.text()
      res.writeHead(upstream.ok ? 200 : upstream.status, {
        'Content-Type': 'application/json',
      })
      res.end(text)
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: e && e.message ? e.message : 'proxy error' }))
    }
  })
})

const port = process.env.PORT || 9000
server.listen(port, () => console.log(`deepseek-proxy listening on ${port}`))
