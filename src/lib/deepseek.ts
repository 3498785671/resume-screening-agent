import { DEEPSEEK_PROXY_URL } from '../config'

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
  let res: Response
  try {
    res = await fetch(DEEPSEEK_PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ system, user }),
      signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new DeepSeekError('网络请求失败，请检查网络连接', 0)
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new DeepSeekError(
      `AI 服务错误 (${res.status})：${errText.slice(0, 200)}`,
      res.status,
    )
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = data.choices?.[0]?.message?.content ?? ''
  if (!content) throw new DeepSeekError('AI 返回为空', 0)

  return extractJSON(content) as Record<string, unknown>
}
