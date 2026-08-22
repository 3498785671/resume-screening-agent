export const APP_NAME = '简历筛选 Agent'
export const APP_SUBTITLE = '智能简历解析 · 岗位匹配 · 自动评分'

// DeepSeek API 配置
export const DEEPSEEK_API_KEY: string = import.meta.env.VITE_DEEPSEEK_API_KEY ?? ''
export const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'
export const DEEPSEEK_MODEL = 'deepseek-v4-flash'

// localStorage 持久化键
export const STORAGE_KEYS = {
  jobs: 'rsa.jobs',
  resumes: 'rsa.resumes',
  activeJob: 'rsa.activeJob',
  seeded: 'rsa.seeded',
} as const

// 学历层级（从低到高）
export const EDUCATION_LEVELS = ['不限', '大专', '本科', '硕士', '博士'] as const

// 简历支持的文件类型
export const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
} as const

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
