export const APP_NAME = '简历筛选 Agent'
export const APP_SUBTITLE = '智能简历解析 · 岗位匹配 · 自动评分'

// DeepSeek 代理云函数（密钥保存在云函数服务端环境变量，前端不再暴露 Key）
export const DEEPSEEK_PROXY_URL =
  'https://projectname-prod-d1e273j1c8ca559-1457424634.ap-shanghai.app.tcloudbase.com/deepseek-proxy'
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
