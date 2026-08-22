import { DEEPSEEK_API_KEY, DEEPSEEK_API_URL, DEEPSEEK_MODEL } from '../config'

interface ChatMessage {
  role: 'system' | 'user'
  content: string
}

function extractJSON(content: string): unknown {
  let text = content.trim()
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fence) text = fence[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(text.slice(start, end + 1))
    } catch {
      /* fall through */
    }
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('AI 返回内容无法解析为 JSON')
  }
}

export class DeepSeekError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'DeepSeekError'
    this.status = status
  }
}

export async function chatJSON(
  system: string,
  user: string,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  if (!DEEPSEEK_API_KEY) {
    throw new DeepSeekError('未配置 DeepSeek API Key，请在 .env 中设置 VITE_DEEPSEEK_API_KEY', 0)
  }

  let res: Response
  try {
    res = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ] satisfies ChatMessage[],
        temperature: 0.1,
        response_format: { type: 'json_object' },
        stream: false,
      }),
      signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new DeepSeekError('网络请求失败，请检查网络连接', 0)
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new DeepSeekError(
      `DeepSeek API 错误 (${res.status})：${errText.slice(0, 200)}`,
      res.status,
    )
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = data.choices?.[0]?.message?.content ?? ''
  if (!content) throw new DeepSeekError('DeepSeek 返回为空', 0)

  return extractJSON(content) as Record<string, unknown>
}
